-- ============================================================================
-- Quest reward crediting (slate item 1)
--
-- Finding: TeacherDashboard.tsx:91-114 only UPDATEs the submission row; its
-- toast claims XP and coins were granted but nothing credits them. Since
-- 20261215093000 revoked UPDATE on profiles from clients, no client path can
-- pay a reward at all. This migration adds the server-side path.
--
-- Borrowed from: Markgatcha/openpath (one ledger row per mint, rewards paid
-- exactly once), guillermoscript/lms-front (XP stored server-side).
--
-- !! NOT EXECUTED LOCALLY: this environment has no Postgres, psql, Supabase
--    CLI or Docker. Reviewed by hand; regression scenarios are appended to
--    supabase/tests/economy_security.test.sql (run after `supabase db push`).
-- ============================================================================

-- XP lives on the profile next to balance. Level stays client-derived from the
-- existing curve in src/context/StudentContext.tsx:33 (100 * level^1.5); this
-- migration only stores the cumulative XP so it survives reloads.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0;
COMMENT ON COLUMN public.profiles.xp IS
  'Cumulative XP from approved quests. Level is derived client-side from the curve in src/context/StudentContext.tsx.';

-- Approve one pending submission and pay its reward exactly once.
-- Caller must be teacher/admin (checked here as well as by RLS, since a
-- SECURITY DEFINER function runs with the owner's privileges).
CREATE OR REPLACE FUNCTION public.approve_quest_submission(_submission_id uuid)
RETURNS TABLE (submission_id uuid, xp_granted integer, coins_granted integer,
               new_balance numeric, new_xp integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
  v_student uuid;
  v_title   text;
  v_xp      int;
  v_coins   int;
  v_status  text;
  v_balance numeric;
  v_xp_total int;
BEGIN
  IF NOT (public.has_role('teacher'::public.app_role)
          OR public.has_role('admin'::public.app_role)) THEN
    RAISE EXCEPTION 'only teachers/admins may approve quests' USING ERRCODE = '42501';
  END IF;

  -- Row lock: two concurrent approvals serialize here; the second sees
  -- status='approved' and raises instead of double-paying.
  SELECT qs.student_id, qs.quest_title, qs.xp_reward, qs.coins_reward, qs.status
    INTO v_student, v_title, v_xp, v_coins, v_status
  FROM public.quest_submissions qs
  WHERE qs.id = _submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'submission not found';
  END IF;
  IF v_status <> 'pending' THEN
    RAISE EXCEPTION 'submission already processed';
  END IF;

  UPDATE public.quest_submissions
     SET status = 'approved', approved_at = now(), approved_by = auth.uid()
   WHERE id = _submission_id;

  UPDATE public.profiles
     SET balance = balance + v_coins, xp = xp + v_xp
   WHERE id = v_student
  RETURNING balance, xp INTO v_balance, v_xp_total;

  -- transactions.seller_id is NOT NULL, so a quest reward is recorded as a
  -- self-transaction (student on both sides) with type 'Reward'.
  INSERT INTO public.transactions (buyer_id, seller_id, item_id, amount, type, status)
  VALUES (v_student, v_student, NULL, v_coins, 'Reward', 'Success');

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (v_student, 'Quest approved',
          format('%s approved: +%s XP, +%s coins', v_title, v_xp, v_coins),
          'Achievement');

  submission_id := _submission_id;
  xp_granted    := v_xp;
  coins_granted := v_coins;
  new_balance   := v_balance;
  new_xp        := v_xp_total;
  RETURN NEXT;
END;
$$;

-- Functions get EXECUTE for PUBLIC by default; only logged-in users may call.
REVOKE EXECUTE ON FUNCTION public.approve_quest_submission(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.approve_quest_submission(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.approve_quest_submission(uuid) TO authenticated;
