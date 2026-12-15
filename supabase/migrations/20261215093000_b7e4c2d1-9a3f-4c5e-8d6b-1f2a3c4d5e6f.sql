-- ============================================================================
-- Fix economy / privilege-escalation findings (E-1 .. E-5) + remote-only
-- debug objects. Owner-authorized remediation (see PR / SECURITY-REVIEW).
--
-- !! NOT APPLIED TO THE REMOTE PROJECT BY THIS FILE ITSELF. The owner must run
--    `supabase db push` (or paste this file in the dashboard SQL editor) and
--    then re-check with scripts/check-remote-objects.sql.
-- !! The SQL in this file was NOT executed in the environment that authored it
--    (no Postgres, psql, Supabase CLI or Docker available). It is reviewed by
--    hand against the existing migrations only.
--
-- Findings and fixes (grep evidence for the privilege decisions):
--   E-1 buy_item (_buyer_id never compared with auth.uid(), executable by PUBLIC)
--   E-2 handle_new_user trusts raw_user_meta_data->>'role'
--   E-3 profiles UPDATE/INSERT uncolumned -> self-service balance edits
--   E-4 quest_submissions INSERT only checks student_id -> forged approval/rewards
--   E-5 transactions INSERT only checks buyer_id -> forged amount/seller/type
--   T2  the 20260217062213 migration flipped email_confirmed_at for a test
--       account; that is historical and cannot be undone here (note only).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- E-1: buy_item must only ever move the caller's own money.
--
-- Body copied verbatim from the latest definition
-- (20260217062519_5ac1ad13-...sql) with two changes:
--   * caller check: _buyer_id must equal auth.uid() (auth.uid() is still the
--     JWT subject inside a SECURITY DEFINER function, so it cannot be spoofed
--     through the arguments);
--   * search_path drops pg_temp -> public, pg_catalog.
-- App call sites (verified): MarketplaceSection.tsx:57 and
-- CafeteriaSection.tsx:42 pass _buyer_id: user.id.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.buy_item(_item_id uuid, _buyer_id uuid, _quantity integer DEFAULT 1)
RETURNS TABLE(transaction_id uuid, new_balance numeric, remaining_stock integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
  v_price numeric;
  v_stock integer;
  v_balance numeric;
  v_total numeric;
  v_seller_id uuid;
  v_txn_id uuid;
BEGIN
  -- E-1: the caller must be the buyer. 42501 = insufficient_privilege.
  IF _buyer_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'unauthorized buyer' USING ERRCODE = '42501';
  END IF;

  IF _quantity IS NULL OR _quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be a positive integer';
  END IF;

  -- Lock item row
  SELECT mi.price, mi.stock, mi.seller_id INTO v_price, v_stock, v_seller_id
  FROM public.market_items mi
  WHERE mi.id = _item_id AND mi.is_active = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found or inactive';
  END IF;

  IF v_stock < _quantity THEN
    RAISE EXCEPTION 'Insufficient stock';
  END IF;

  v_total := v_price * _quantity;

  -- Lock buyer profile
  SELECT p.balance INTO v_balance
  FROM public.profiles p
  WHERE p.id = _buyer_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Buyer profile not found';
  END IF;

  IF v_balance < v_total THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  -- Deduct from buyer
  UPDATE public.profiles SET balance = balance - v_total WHERE id = _buyer_id;

  -- Add to seller
  UPDATE public.profiles SET balance = balance + v_total WHERE id = v_seller_id;

  -- Decrement stock
  UPDATE public.market_items SET stock = stock - _quantity WHERE id = _item_id;

  -- Insert transaction
  INSERT INTO public.transactions (buyer_id, seller_id, item_id, amount, type, status)
  VALUES (_buyer_id, v_seller_id, _item_id, v_total, 'Purchase', 'Success')
  RETURNING id INTO v_txn_id;

  -- Return
  transaction_id := v_txn_id;
  SELECT p.balance INTO new_balance FROM public.profiles p WHERE p.id = _buyer_id;
  SELECT mi.stock INTO remaining_stock FROM public.market_items mi WHERE mi.id = _item_id;
  RETURN NEXT;
END;
$$;

-- Functions get EXECUTE for PUBLIC by default; no GRANT/REVOKE exists in any
-- earlier migration. Only logged-in users may call the RPC.
REVOKE EXECUTE ON FUNCTION public.buy_item(uuid, uuid, integer) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.buy_item(uuid, uuid, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.buy_item(uuid, uuid, integer) TO authenticated;

-- ----------------------------------------------------------------------------
-- E-2: signup metadata must never choose the role.
--
-- Body copied from 20260217061935_e70723c5-...sql (search_path '' kept, all
-- names schema-qualified); only the user_roles value is hardcoded. Staff roles
-- are assigned out-of-band by an admin (dashboard/SQL), never at signup.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
begin
  insert into public.profiles (id, name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'full_name',
      (new.raw_user_meta_data ->> 'first_name') || ' ' || coalesce(new.raw_user_meta_data ->> 'last_name','')
    )
  )
  on conflict (id) do update set name = excluded.name;

  -- E-2: always 'student'. raw_user_meta_data is client-controlled.
  insert into public.user_roles (user_id, role)
  values (new.id, 'student'::public.app_role)
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- E-3: profiles.balance must not be writable by the client.
--
-- Grep evidence (src/, excluding types.ts): there is NO
-- .from("profiles").update(...) and NO .from("profiles").insert(...) anywhere;
-- every profiles use is a SELECT (WalletCard.tsx:31, TeacherDashboard.tsx:57,
-- EconomyOverview.tsx:38, MarketplaceSection.tsx:39). The only writers are
-- SECURITY DEFINER functions owned by the migration runner (handle_new_user,
-- buy_item), which are unaffected by these grants.
--
-- Column-level GRANTs are preferred over a trigger guard: a trigger keyed on
-- auth.jwt()->>'role' would also block buy_item's definer-path balance update
-- (inside a definer function the JWT role is still 'authenticated'). Column
-- privileges are checked against current_user (= function owner) instead, so
-- the definer path keeps working while direct client writes are denied.
--
-- UPDATE is revoked entirely because the app updates no profile column at all.
-- If a profile-edit UI is added later, grant only the edited columns, e.g.:
--   GRANT UPDATE (name, avatar_initials) ON public.profiles TO authenticated;
-- (never balance; teacher_id assignment should stay admin-only).
-- INSERT is revoked too: rows are created by the handle_new_user trigger
-- (definer), and a direct INSERT could otherwise set an arbitrary balance.
-- The RLS policies on profiles stay in place; privileges are the outer gate.
-- ----------------------------------------------------------------------------
REVOKE UPDATE ON public.profiles FROM anon, authenticated;
REVOKE INSERT ON public.profiles FROM anon, authenticated;

-- ----------------------------------------------------------------------------
-- E-4: quest submissions are student-authored but teacher-approved.
--
-- Grep evidence: Quests.tsx:86 and :119 INSERT with student_id, quest_title and
-- the template/custom rewards; TeacherDashboard.tsx:93 UPDATEs
-- status/approved_at/approved_by on approval. The client legitimately supplies
-- xp_reward/coins_reward (they are displayed to student and teacher), so they
-- are range-checked to the client schema bounds (zod: xp 1..500, coins 0..200)
-- instead of being zeroed -- zeroing would silently change every approval.
-- status/approved_by/approved_at are always forced on INSERT, and only
-- teacher/admin may change them (or the rewards) on UPDATE. RLS already
-- restricts UPDATE to teacher/admin; this trigger is defense in depth.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.quest_submissions_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public', 'pg_catalog'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    NEW.approved_by := NULL;
    NEW.approved_at := NULL;
    IF NEW.xp_reward NOT BETWEEN 1 AND 500
       OR NEW.coins_reward NOT BETWEEN 0 AND 200 THEN
      RAISE EXCEPTION 'reward out of allowed range (xp 1..500, coins 0..200)'
        USING ERRCODE = '22023';
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- auth.uid() IS NULL means a backend/service context (no JWT): allow.
    IF auth.uid() IS NOT NULL
       AND NOT (public.has_role('teacher'::public.app_role)
                OR public.has_role('admin'::public.app_role))
       AND (NEW.status       IS DISTINCT FROM OLD.status
            OR NEW.approved_by  IS DISTINCT FROM OLD.approved_by
            OR NEW.approved_at  IS DISTINCT FROM OLD.approved_at
            OR NEW.xp_reward    IS DISTINCT FROM OLD.xp_reward
            OR NEW.coins_reward IS DISTINCT FROM OLD.coins_reward) THEN
      RAISE EXCEPTION 'only teachers/admins may change submission status or rewards'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS quest_submissions_guard ON public.quest_submissions;
CREATE TRIGGER quest_submissions_guard
  BEFORE INSERT OR UPDATE ON public.quest_submissions
  FOR EACH ROW EXECUTE FUNCTION public.quest_submissions_guard();

-- ----------------------------------------------------------------------------
-- E-5: transactions are written only by buy_item (SECURITY DEFINER).
--
-- Grep evidence: the only transactions access in src/ is a SELECT
-- (EconomyOverview.tsx:31). The sole INSERT is inside buy_item. There is no
-- legitimate direct insert, so revoke rather than clamp. (UPDATE/DELETE have
-- no RLS policy at all and stay blocked.)
-- ----------------------------------------------------------------------------
REVOKE INSERT ON public.transactions FROM anon, authenticated;

-- ----------------------------------------------------------------------------
-- Remote-only objects (from docs/SECURITY-REVIEW.md). They exist in the
-- generated types.ts but in no migration. Grep: debug_auth_uid,
-- debug_capture_auth_uid and set_profile_balance appear only in types.ts, never
-- in app code. Signatures taken from types.ts. DROP IF EXISTS is a no-op when
-- they are absent.
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.set_profile_balance(uuid, numeric);
DROP FUNCTION IF EXISTS public.debug_capture_auth_uid(text, text, text);
DROP TABLE IF EXISTS public.debug_auth_uid;

-- ----------------------------------------------------------------------------
-- Enable RLS where tables exist but may have been created without it. Policies
-- for these tables already exist in earlier migrations (kelas X/XI/XII SELECT,
-- kelas XII admin writes, auth_users_audit admin_select); enabling RLS makes
-- them effective. No new policies are invented here. The app never touches the
-- kelas tables (grep), so enabling RLS cannot break a UI path.
-- RESIDUAL: after applying, re-run scripts/check-remote-objects.sql and review
-- section [3] to confirm every table reports rls_enabled = true and that the
-- existing policies are sufficient.
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public."kelas X"') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public."kelas X" ENABLE ROW LEVEL SECURITY';
  END IF;
  IF to_regclass('public."kelas XI"') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public."kelas XI" ENABLE ROW LEVEL SECURITY';
  END IF;
  IF to_regclass('public."kelas XII"') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public."kelas XII" ENABLE ROW LEVEL SECURITY';
  END IF;
  IF to_regclass('public.auth_users_audit') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.auth_users_audit ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;

-- ============================================================================
-- Regression scenarios (run manually after `supabase db push`; the automated
-- version lives in supabase/tests/economy_security.test.sql):
--
-- E-1: as an authenticated user A, `select * from buy_item('<item owned by B>',
--      '<B>')` must raise 42501 'unauthorized buyer'; with A's own id it must
--      succeed.
-- E-2: sign up with raw_user_meta_data = '{"role":"admin"}' -> user_roles must
--      contain only ('student'), never ('admin').
-- E-3: as A, `update profiles set balance = 999999 where id = auth.uid()`
--      must raise 42501 (column privilege).
-- E-4: as a student, insert a submission with status 'approved' and
--      approved_by = self -> stored row must be status 'pending',
--      approved_by/approved_at NULL; xp_reward 999999 must raise 22023.
-- E-5: as A, `insert into transactions (...) values (...)` must raise 42501.
-- ============================================================================
