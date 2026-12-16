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
--   T6 (20261216 quest rewards) approve_quest_submission: student denied
--            (42501); teacher pays XP+coins exactly once; second call raises.
--   T7 (20261216 facilities) one holder per room+date+slot (23505); users
--            cancel only their own bookings.
--   T8 (20261216 redemptions) buyer cannot advance status or self-refund;
--            seller refund restores balance+stock exactly once.
--   T8g (audit M2) a seller cannot set 'refunded' without the RPC.
--   T9 (audit H2) staff cannot approve their own submission.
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
   '{"name":"Mallory","role":"admin"}'),
  ('00000000-0000-0000-0000-000000000000', 'eeeeeeee-5555-4555-8555-555555555555',
   'authenticated', 'authenticated', 'tina@example.test', '{"name":"Tina"}');

insert into public.market_items (id, seller_id, title, price, stock, category, is_active)
values ('dddddddd-4444-4444-8444-444444444444',
        'bbbbbbbb-2222-4222-8222-222222222222', 'Test Soda', 10, 5, 'Snack', true);

-- Staff roles are assigned out of band (dashboard/SQL), never at signup.
insert into public.user_roles (user_id, role)
values ('eeeeeeee-5555-4555-8555-555555555555', 'teacher');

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

-- ---------------------------------------------------------------------------
-- T6 (20261216 quest rewards): only staff approve; rewards pay exactly once.
-- ---------------------------------------------------------------------------
insert into public.quest_submissions (id, student_id, quest_title, xp_reward, coins_reward)
values ('ffffffff-6666-4666-8666-666666666666',
        'aaaaaaaa-1111-4111-8111-111111111111', 'Reward test', 50, 10);

do $$
begin
  begin
    perform * from public.approve_quest_submission('ffffffff-6666-4666-8666-666666666666');
    raise exception 'FAIL T6: student could approve a quest';
  exception when insufficient_privilege then
    null; -- expected: 42501
  end;
end $$;

select set_config('request.jwt.claims',
                  '{"sub":"eeeeeeee-5555-4555-8555-555555555555","role":"authenticated"}', true);

do $$
declare
  r record;
begin
  select * into r from public.approve_quest_submission('ffffffff-6666-4666-8666-666666666666');
  if r.xp_granted <> 50 or r.coins_granted <> 10 then
    raise exception 'FAIL T6a: wrong reward (xp=%, coins=%)', r.xp_granted, r.coins_granted;
  end if;
  if r.new_balance <> 100 then -- Alice had 90 after the T3b purchase
    raise exception 'FAIL T6b: expected balance 100, got %', r.new_balance;
  end if;
  if r.new_xp <> 50 then
    raise exception 'FAIL T6c: expected xp 50, got %', r.new_xp;
  end if;
  if (select count(*) from public.transactions
      where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111' and type = 'Reward') <> 1 then
    raise exception 'FAIL T6d: expected exactly one Reward transaction';
  end if;
  if (select count(*) from public.notifications
      where user_id = 'aaaaaaaa-1111-4111-8111-111111111111'
        and title = 'Quest approved') <> 1 then
    raise exception 'FAIL T6e: expected one approval notification';
  end if;
  begin
    perform * from public.approve_quest_submission('ffffffff-6666-4666-8666-666666666666');
    raise exception 'FAIL T6f: second approval was allowed' using errcode = 'P0004';
  exception when raise_exception then
    if sqlerrm not like 'submission already processed%' then
      raise exception 'FAIL T6f: unexpected error %', sqlerrm;
    end if;
  end;
end $$;

-- ---------------------------------------------------------------------------
-- T9 (audit H2): staff cannot approve their own submission.
-- ---------------------------------------------------------------------------
insert into public.quest_submissions (id, student_id, quest_title, xp_reward, coins_reward)
values ('eeeeeeee-7777-4777-8777-777777777777',
        'eeeeeeee-5555-4555-8555-555555555555', 'Self quest', 10, 5);
do $$
begin
  begin
    perform * from public.approve_quest_submission('eeeeeeee-7777-4777-8777-777777777777');
    raise exception 'FAIL T9: teacher approved their own submission' using errcode = 'P0004';
  exception when insufficient_privilege then
    null; -- expected: 42501
  end;
end $$;

-- ---------------------------------------------------------------------------
-- T7 (20261216 facilities): one holder per slot; cancel only own.
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims',
                  '{"sub":"aaaaaaaa-1111-4111-8111-111111111111","role":"authenticated"}', true);
insert into public.facility_bookings (facility_id, time_slot, user_id)
values ('lab', '08:00', 'aaaaaaaa-1111-4111-8111-111111111111');

select set_config('request.jwt.claims',
                  '{"sub":"bbbbbbbb-2222-4222-8222-222222222222","role":"authenticated"}', true);
do $$
begin
  begin
    insert into public.facility_bookings (facility_id, time_slot, user_id)
    values ('lab', '08:00', 'bbbbbbbb-2222-4222-8222-222222222222');
    raise exception 'FAIL T7a: double booking was allowed';
  exception when unique_violation then
    null; -- expected: 23505
  end;
end $$;
delete from public.facility_bookings
 where facility_id = 'lab' and time_slot = '08:00'; -- RLS: only Bob's rows
do $$
begin
  if not exists (select 1 from public.facility_bookings
                 where facility_id = 'lab' and time_slot = '08:00'
                   and user_id = 'aaaaaaaa-1111-4111-8111-111111111111') then
    raise exception 'FAIL T7b: Bob deleted Alice''s booking';
  end if;
end $$;
select set_config('request.jwt.claims',
                  '{"sub":"aaaaaaaa-1111-4111-8111-111111111111","role":"authenticated"}', true);
delete from public.facility_bookings
 where facility_id = 'lab' and time_slot = '08:00';
do $$
begin
  if exists (select 1 from public.facility_bookings
             where facility_id = 'lab' and time_slot = '08:00') then
    raise exception 'FAIL T7c: Alice could not cancel her own booking';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- T8 (20261216 redemptions): the redemption is created by buy_item itself;
-- buyer cannot advance status or self-refund; seller refund restores
-- balance + stock exactly once.
-- ---------------------------------------------------------------------------
select * from public.buy_item('dddddddd-4444-4444-8444-444444444444',
                              'aaaaaaaa-1111-4111-8111-111111111111');
do $$
begin
  if (select count(*) from public.redemptions
      where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111') <> 1 then
    raise exception 'FAIL T8: buy_item did not create exactly one redemption';
  end if;
  if (select status from public.redemptions
      where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111') <> 'pending' then
    raise exception 'FAIL T8: redemption did not start pending';
  end if;
end $$;

select set_config('request.jwt.claims',
                  '{"sub":"bbbbbbbb-2222-4222-8222-222222222222","role":"authenticated"}', true);
update public.redemptions set status = 'ready'
 where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111';

do $$
declare
  v_id uuid;
begin
  select id into v_id from public.redemptions
   where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111';
  begin
    update public.redemptions set status = 'refunded' where id = v_id;
    raise exception 'FAIL T8g: seller set refunded without the RPC' using errcode = 'P0004';
  exception when insufficient_privilege then
    null; -- expected: 42501 from redemptions_guard
  end;
end $$;

select set_config('request.jwt.claims',
                  '{"sub":"aaaaaaaa-1111-4111-8111-111111111111","role":"authenticated"}', true);
update public.redemptions set status = 'picked_up'
 where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111';
do $$
declare
  v_id uuid;
begin
  if (select status from public.redemptions
      where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111') <> 'ready' then
    raise exception 'FAIL T8a: buyer changed the redemption status';
  end if;
  select id into v_id from public.redemptions
   where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111';
  begin
    perform * from public.refund_redemption(v_id);
    raise exception 'FAIL T8b: buyer refunded their own purchase';
  exception when insufficient_privilege then
    null; -- expected: 42501
  end;
end $$;

select set_config('request.jwt.claims',
                  '{"sub":"bbbbbbbb-2222-4222-8222-222222222222","role":"authenticated"}', true);
do $$
declare
  v_id uuid;
  r record;
begin
  select id into v_id from public.redemptions
   where buyer_id = 'aaaaaaaa-1111-4111-8111-111111111111';
  select * into r from public.refund_redemption(v_id);
  if r.refunded_amount <> 10 then
    raise exception 'FAIL T8c: refunded % instead of 10', r.refunded_amount;
  end if;
  if r.buyer_balance <> 100 then
    raise exception 'FAIL T8d: expected buyer balance 100, got %', r.buyer_balance;
  end if;
  if (select stock from public.market_items
      where id = 'dddddddd-4444-4444-8444-444444444444') <> 4 then
    raise exception 'FAIL T8e: stock was not restored';
  end if;
  begin
    perform * from public.refund_redemption(v_id);
    raise exception 'FAIL T8f: double refund was allowed' using errcode = 'P0004';
  exception when raise_exception then
    if sqlerrm not like 'redemption already%' then
      raise exception 'FAIL T8f: unexpected error %', sqlerrm;
    end if;
  end;
end $$;

reset role;
rollback;
