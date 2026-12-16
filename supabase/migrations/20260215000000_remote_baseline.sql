-- ============================================================================
-- Remote-only baseline objects, RECONSTRUCTED 2026-12-16.
--
-- WHY: the migration history cannot rebuild the schema from scratch - it
-- references objects that exist only on the original remote project and were
-- never dumped into a migration:
--   * "kelas X" / "kelas XI" / "kelas XII" tables
--     (20260215011735 creates SELECT policies on X and XI; 20260216101422
--     DROPs three kelas XII policies by exact name; 20260404064344 adds
--     another SELECT policy and 20261215093000 enables RLS on them),
--   * public.mood_score(text) (used by class_wellness_summary),
--   * public.auth_users_audit (written by auth_users_audit_trigger_fn and
--     policied in 20260404064344).
--
-- HOW: these are reconstructions from how later migrations use them, not
-- copies of the originals:
--   * The kelas tables are never touched by app code (grep evidence in
--     20261215093000), so they are minimal, empty, and RLS-enabled. Their real
--     column shapes are unknown.
--   * mood_score mirrors the client mapping in src/pages/TeacherDashboard.tsx
--     (Great 5, Good 4, Okay 3, Low 2, Angry 1) with a neutral 3 fallback.
--   * auth_users_audit keeps the columns both trigger versions write
--     (user_id, operation, changed_by, old_data, new_data) plus the
--     changed_at default used by 20261216140000's owner guidance.
--
-- Every statement is guarded, so on a project where the originals already
-- exist this file is a no-op. Timestamped before all other migrations so a
-- replay applies it first.
-- ============================================================================

-- 1. kelas tables (minimal reconstruction)
CREATE TABLE IF NOT EXISTS public."kelas X" (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
CREATE TABLE IF NOT EXISTS public."kelas XI" (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
CREATE TABLE IF NOT EXISTS public."kelas XII" (id uuid PRIMARY KEY DEFAULT gen_random_uuid());
ALTER TABLE public."kelas X" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."kelas XI" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."kelas XII" ENABLE ROW LEVEL SECURITY;

-- The three kelas XII policies that 20260216101422 drops by exact name must
-- exist for a replay to reach those DROP POLICY statements.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public'
                 AND tablename = 'kelas XII'
                 AND policyname = 'Allow authenticated INSERT on kelas XII (required fields)') THEN
    CREATE POLICY "Allow authenticated INSERT on kelas XII (required fields)"
      ON public."kelas XII" FOR INSERT TO authenticated WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public'
                 AND tablename = 'kelas XII'
                 AND policyname = 'Allow authenticated DELETE on kelas XII') THEN
    CREATE POLICY "Allow authenticated DELETE on kelas XII"
      ON public."kelas XII" FOR DELETE TO authenticated USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public'
                 AND tablename = 'kelas XII'
                 AND policyname = 'Allow authenticated UPDATE on kelas XII (require non-null field') THEN
    CREATE POLICY "Allow authenticated UPDATE on kelas XII (require non-null field"
      ON public."kelas XII" FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- 2. mood_score: mirrors the client-side mood mapping
CREATE OR REPLACE FUNCTION public.mood_score(_mood text)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = 'public', 'pg_catalog'
AS $$
  SELECT CASE _mood
    WHEN 'Great' THEN 5
    WHEN 'Good'  THEN 4
    WHEN 'Okay'  THEN 3
    WHEN 'Low'   THEN 2
    WHEN 'Angry' THEN 1
    ELSE 3
  END::numeric
$$;

-- 3. auth_users_audit (no FK to auth.users: the original shape is unknown and
--    a loose column set replays safely)
CREATE TABLE IF NOT EXISTS public.auth_users_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  operation text,
  changed_by uuid,
  old_data jsonb,
  new_data jsonb,
  changed_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.auth_users_audit IS
  'Reconstructed 2026-12-16 baseline. Pre-20261216 rows may contain sensitive auth payloads - see 20261216140000 owner notes.';
