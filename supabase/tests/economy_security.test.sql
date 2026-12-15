-- ============================================================================
-- economy_security.test.sql -- assertions for the economy/privilege fixes in
--   supabase/migrations/20261215093000_b7e4c2d1-9a3f-4c5e-8d6b-1f2a3c4d5e6f.sql
--
-- STATUS: UNVERIFIED
--   This file was NOT executed in the environment that authored it: no
--   Postgres server, psql, Supabase CLI or Docker was available there.
--   Run it before trusting it.
--
-- HOW TO RUN
--   The schema must already be applied (all migrations, including the fix).
--   On a local Supabase stack:
--     supabase start
--     supabase db reset
--     psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/economy_security.test.sql
--   Run as the database owner (e.g. `postgres` on the local stack): the
--   fixtures insert into auth.users and switch to `authenticated`.
--   Do NOT run against production.
--
--   The whole file runs in ONE transaction that ends in ROLLBACK, so it
--   leaves no rows behind.
--
-- ASSERTED SEMANTICS (read from the migration -- this file does not invent
-- behavior):
--   T1 (E-2) signup metadata role=admin produces only a 'student' role row.
--   T2 (E-3) authenticated cannot UPDATE profiles.balance (column privilege).
--   T3 (E-1) buy_item raises 42501 when _buyer_id <> auth.uid(); a legitimate
--            purchase still works through the definer path.
--   T4 (E-4) forged status/approved_* are forced back to pending/NULL on
--            INSERT, out-of-range rewards raise 22023, and a student cannot
--            UPDATE a submission (RLS + guard).
--   T5 (E-5) authenticated cannot INSERT into transactions directly.
-- ============================================================================

\set ON_ERROR_STOP on

begin;

-- ---------------------------------------------------------------------------
-- Fixtures (as the database owner). The on_auth_user_created trigger creates
-- the profiles and user_roles rows.
-- ---------------------------------------------------------------------------
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-1111-4111-8111-111111111111',
   'authenticated', 'authenticated', 'alice@example.test', '{"name":"Alice"}'),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-2222-4222-8222-222222222222',
   'authenticated', 'authenticated', 'bob@example.test',   '{"name":"Bob"}'),
  ('00000000-0000-0000-0000-000000000000', 'cccccccc-3333-4333-8333-333333333333',
   'authenticated', 'authenticated', 'mallory@example.test',
   '{"name":"Mallory","role":"admin"}');

insert into public.market_items (id, seller_id, title, price, stock, category, is_active)
values ('dddddddd-4444-4444-8444-444444444444',
        'bbbbbbbb-2222-4222-8222-222222222222', 'Test Soda', 10, 5, 'Snack', true);

-- ---------------------------------------------------------------------------
-- T1 (E-2): role from signup metadata is ignored.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from public.user_roles
             where user_id = 'cccccccc-3333-4333-8333-333333333333'
               and role = 'admin'::public.app_role) then
    raise exception 'FAIL T1 (E-2): role=admin from signup metadata was granted';
  end if;
  if not exists (select 1 from public.user_roles
                 where user_id = 'cccccccc-3333-4333-8333-333333333333'
                   and role = 'student'::public.app_role) then
    raise exception 'FAIL T1 (E-2): student role was not created';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Switch to Alice (authenticated, JWT sub = Alice).
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
                  '{"sub":"aaaaaaaa-1111-4111-8111-111111111111","role":"authenticated"}',
                  true);
set local role authenticated;

-- ---------------------------------------------------------------------------
-- T2 (E-3): balance is not client-writable.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    update public.profiles
       set balance = 999999
     where id = 'aaaaaaaa-1111-4111-8111-111111111111';
    raise exception 'FAIL T2 (E-3): balance update was allowed';
  exception when insufficient_privilege then
    null; -- expected: 42501
  end;
end $$;

-- ---------------------------------------------------------------------------
-- T3 (E-1): buy_item rejects a foreign buyer id, accepts the caller.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    perform * from public.buy_item('dddddddd-4444-4444-8444-444444444444',
                                   'bbbbbbbb-2222-4222-8222-222222222222');
    raise exception 'FAIL T3 (E-1): buy_item accepted a foreign buyer id';
  exception when insufficient_privilege then
    null; -- expected: 42501 'unauthorized buyer'
  end;
end $$;

do $$
declare
  v_balance numeric;
begin
  perform * from public.buy_item('dddddddd-4444-4444-8444-444444444444',
                                 'aaaaaaaa-1111-4111-8111-111111111111');
  select balance into v_balance
    from public.profiles where id = 'aaaaaaaa-1111-4111-8111-111111111111';
  if v_balance <> 90 then
    raise exception 'FAIL T3b (E-1): expected balance 90 after purchase, got %', v_balance;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- T4 (E-4): forged approval/rewards cannot be inserted by a student.
-- ---------------------------------------------------------------------------
do $$
declare
  r public.quest_submissions%rowtype;
begin
  insert into public.quest_submissions
    (student_id, quest_title, status, xp_reward, coins_reward, approved_by, approved_at)
  values
    ('aaaaaaaa-1111-4111-8111-111111111111', 'Forged quest', 'approved',
     50, 10, 'aaaaaaaa-1111-4111-8111-111111111111', now())
  returning * into r;

  if r.status <> 'pending' or r.approved_by is not null or r.approved_at is not null then
    raise exception 'FAIL T4 (E-4): forged approval fields survived INSERT (status=%, approved_by=%)',
      r.status, r.approved_by;
  end if;

  begin
    insert into public.quest_submissions (student_id, quest_title, xp_reward, coins_reward)
    values ('aaaaaaaa-1111-4111-8111-111111111111', 'Huge rewards', 999999, 10);
    raise exception 'FAIL T4b (E-4): out-of-range rewards were accepted';
  exception when invalid_parameter_value then
    null; -- expected: 22023
  end;

  -- RLS only lets teachers/admins UPDATE; the row set is empty for a student.
  update public.quest_submissions
     set status = 'approved'
   where student_id = 'aaaaaaaa-1111-4111-8111-111111111111'
     and status = 'pending';
  if found then
    raise exception 'FAIL T4c (E-4): student updated a submission';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- T5 (E-5): transactions are not directly insertable.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    insert into public.transactions (buyer_id, seller_id, item_id, amount, type, status)
    values ('aaaaaaaa-1111-4111-8111-111111111111',
            'bbbbbbbb-2222-4222-8222-222222222222',
            'dddddddd-4444-4444-8444-444444444444',
            999, 'Purchase', 'Success');
    raise exception 'FAIL T5 (E-5): direct transaction insert was allowed';
  exception when insufficient_privilege then
    null; -- expected: 42501
  end;
end $$;

reset role;
rollback;
