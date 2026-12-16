-- ============================================================================
-- H2 (security review, 2026-12-16): public.auth_users_audit kept a full copy of
-- every auth.users row.
--
-- Evidence before this migration:
--   * public.auth_users_audit is created in the public schema, so PostgREST
--     exposes it (src/integrations/supabase/types.ts lists it with
--     old_data/new_data jsonb columns).
--   * The trigger function (20260217062042_...) did row_to_json(NEW)/row_to_json(OLD),
--     i.e. every auth.users column: encrypted_password (bcrypt hash),
--     confirmation_token, recovery_token, email_change_token_new/current,
--     reauthentication_token, phone_change_token, and the raw email/phone.
--   * An "admin_select" policy (20260404064344_...) let authenticated admins read it.
--
-- Fix in this migration:
--   1. The trigger function now records ONLY a whitelist:
--        user id, operation, actor (auth.uid()), timestamp (changed_at default),
--        and for UPDATE a list of changed COLUMN NAMES plus a boolean saying a
--        credential column changed. INSERT/DELETE store a one-word summary.
--        No column VALUE from auth.users is ever copied again.
--   2. RLS is enabled again (idempotent; 20261215093000 already enabled it).
--   3. ALL privileges on the table are revoked from anon and authenticated, so
--      even the existing admin_select policy can no longer expose rows through
--      PostgREST. service_role (server-side only) keeps its grant.
--
-- Companion change in the same hardening pass: the new root vercel.json adds
-- security headers (CSP, nosniff, Referrer-Policy, Permissions-Policy, HSTS).
-- The CSP MUST be re-checked on a Vercel preview deployment before promoting it
-- to production - open every main route, sign in, load a font, and watch the
-- browser console for CSP violations. vercel.json is strict JSON (Vercel's
-- schema rejects unknown keys), which is why this note lives here.
--
-- !! NOT EXECUTED LOCALLY: this environment has no Postgres/psql/Supabase CLI.
--    Static review only. Apply with `supabase db push` and then verify:
--      * UPDATE a test user -> a new audit row whose new_data has
--        changed_columns / credentials_changed and NO password hash or token;
--      * as anon/authenticated: `select * from auth_users_audit` -> 401/empty.
--
-- !! OWNER ACTION - review and purge existing rows (deliberately NOT done here,
--    a migration must not destroy audit data silently):
--      -- 1. Inspect what is stored:
--      SELECT id, user_id, operation, changed_at,
--             (new_data ? 'encrypted_password') AS new_has_hash,
--             (old_data ? 'encrypted_password') AS old_has_hash,
--             (new_data ? 'recovery_token' OR new_data ? 'confirmation_token'
--              OR new_data ? 'email_change_token_new') AS has_tokens
--        FROM public.auth_users_audit
--       ORDER BY changed_at;
--      -- 2. Preferred: redact the payload, keep the audit trail:
--      UPDATE public.auth_users_audit
--         SET old_data = NULL,
--             new_data = jsonb_build_object('summary', 'redacted: pre-20261216 row')
--       WHERE new_data ? 'encrypted_password' OR old_data ? 'encrypted_password'
--          OR new_data ? 'recovery_token'    OR old_data ? 'recovery_token'
--          OR new_data ? 'confirmation_token' OR old_data ? 'confirmation_token'
--          OR new_data ? 'email_change_token_new';
--      -- 3. Or delete the affected rows entirely:
--      -- DELETE FROM public.auth_users_audit WHERE id IN (...);
--    Rotate the affected users' credentials if the table was ever readable by
--    a wider audience than admins.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- H2: whitelist-only audit payload. Same function name/signature/attributes as
-- 20260217062042; the trigger itself lives on auth.users (created outside this
-- repo) and keeps calling this function, so nothing else must change.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_users_audit_trigger_fn()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
  v_actor uuid;
  v_changed text[];
  v_credentials_changed boolean := false;
  -- auth.users columns whose VALUES must never reach the audit table.
  v_sensitive constant text[] := ARRAY[
    'encrypted_password',
    'email_change',
    'email_change_token_new',
    'email_change_token_current',
    'confirmation_token',
    'recovery_token',
    'reauthentication_token',
    'phone_change',
    'phone_change_token'
  ];
BEGIN
  BEGIN
    v_actor := auth.uid();
  EXCEPTION WHEN OTHERS THEN
    v_actor := NULL;
  END;

  IF TG_OP = 'UPDATE' THEN
    -- Key/value set difference: only column NAMES whose value changed.
    SELECT coalesce(array_agg(d.key ORDER BY d.key), '{}')
      INTO v_changed
      FROM (
        (SELECT key, value FROM jsonb_each(to_jsonb(NEW)))
        EXCEPT
        (SELECT key, value FROM jsonb_each(to_jsonb(OLD)))
      ) AS d;

    v_credentials_changed := v_changed && v_sensitive;
    v_changed := ARRAY(
      SELECT c FROM unnest(v_changed) AS c WHERE c <> ALL (v_sensitive)
    );

    INSERT INTO public.auth_users_audit(user_id, operation, changed_by, old_data, new_data)
    VALUES (
      NEW.id,
      TG_OP,
      v_actor,
      NULL,
      jsonb_build_object(
        'changed_columns', to_jsonb(v_changed),
        'credentials_changed', v_credentials_changed
      )
    );
    RETURN NEW;
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.auth_users_audit(user_id, operation, changed_by, old_data, new_data)
    VALUES (NEW.id, TG_OP, v_actor, NULL,
            jsonb_build_object('summary', 'user row created'));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.auth_users_audit(user_id, operation, changed_by, old_data, new_data)
    VALUES (OLD.id, TG_OP, v_actor,
            jsonb_build_object('summary', 'user row deleted'), NULL);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- ----------------------------------------------------------------------------
-- H2: keep the table locked down. RLS is enabled idempotently (already enabled
-- by 20261215093000, but a fresh environment may not have that history), and
-- anon/authenticated lose every privilege. The existing "admin_select" policy
-- is intentionally left in place (no policy change here); without a grant it
-- simply cannot be exercised through PostgREST. Admins who need the audit log
-- must read it with service_role from a trusted server context, or via a
-- future SECURITY DEFINER RPC if browser access is required again.
-- ----------------------------------------------------------------------------
-- Guarded: a fresh project may not have this table at all (it was created
-- outside the migration history), in which case there is nothing to lock down.
DO $$
BEGIN
  IF to_regclass('public.auth_users_audit') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.auth_users_audit ENABLE ROW LEVEL SECURITY';
    EXECUTE 'REVOKE ALL ON public.auth_users_audit FROM anon, authenticated';
  END IF;
END $$;
