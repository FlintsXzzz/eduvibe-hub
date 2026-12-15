-- ============================================================================
-- check-remote-objects.sql
-- Read-only verification for the Security Review (docs/SECURITY-REVIEW.md).
--
-- HOW TO RUN
--   1. Open the Supabase Dashboard for project yechisulpkleqnweyzpz
--      (SQL Editor) or connect with psql using a read-only role.
--   2. Paste this whole file and run it.
--   3. Copy the result grid(s) back into the review / PR and interpret them
--      with the guide at the bottom.
--
-- This script only SELECTs from catalogs and one count(*) on a debug table.
-- It never creates, alters, drops or grants anything.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- [1] Do the three suspect objects exist?
-- ---------------------------------------------------------------------------
-- 1a. debug_auth_uid table (expect 0 rows if it does not exist)
select c.relname        as object_name,
       'table'          as object_kind,
       c.relrowsecurity as rls_enabled,
       c.relowner::regrole as owner
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname = 'debug_auth_uid';

-- 1b. debug_capture_auth_uid and set_profile_balance functions (+ buy_item)
--     expect 0 rows for the first two if they do not exist.
select p.proname                                   as function_name,
       pg_get_function_identity_arguments(p.oid)    as args,
       p.prosecdef                                 as security_definer,
       p.proconfig                                 as pinned_settings,
       has_function_privilege('anon', p.oid, 'EXECUTE')          as anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
       has_function_privilege('service_role', p.oid, 'EXECUTE')  as service_role_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('debug_capture_auth_uid', 'set_profile_balance', 'buy_item')
order by p.proname;

-- 1c. Explicit ACLs on those functions (catches REVOKE/GRANT even if the
--     has_function_privilege() above is inherited from PUBLIC).
select p.proname                    as function_name,
       p.proacl                     as acl
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('debug_capture_auth_uid', 'set_profile_balance', 'buy_item');

-- ---------------------------------------------------------------------------
-- [2] buy_item full definition (inspect for auth.uid() usage, search_path)
-- ---------------------------------------------------------------------------
select p.oid::regprocedure          as signature,
       p.prosrc                     as body,
       p.proconfig                  as pinned_settings,
       p.prosecdef                  as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname = 'buy_item';

-- ---------------------------------------------------------------------------
-- [3] RLS status of all public application tables
-- ---------------------------------------------------------------------------
select c.relname          as table_name,
       c.relrowsecurity   as rls_enabled,
       (select count(*) from pg_policies pol
        where pol.schemaname = 'public' and pol.tablename = c.relname) as policy_count
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by c.relname;

-- ---------------------------------------------------------------------------
-- [4] PII already captured by the debug table (skip/expect error if absent)
-- ---------------------------------------------------------------------------
select count(*) as captured_rows from public.debug_auth_uid;

-- ============================================================================
-- INTERPRETATION GUIDE
--
-- [1a] debug_auth_uid table
--   0 rows   -> table absent, nothing to clean up. Good.
--   1 row    -> table EXISTS. If rls_enabled = false it is readable/writable
--               via PostgREST by anon/authenticated. Remediate:
--                 drop table if exists public.debug_auth_uid;
--               (or enable RLS + no policies to lock it down)
--
-- [1b] debug_capture_auth_uid / set_profile_balance / buy_item
--   0 rows for the debug/set_balance names -> absent. Good.
--   Row present for debug_capture_auth_uid or set_profile_balance ->
--      if anon_can_execute or authenticated_can_execute is true, it is a live
--      bypass. Remediate by dropping it (or revoking execute from public,
--      anon, authenticated).
--   buy_item row:
--      authenticated_can_execute = true  -> expected (app uses it).
--      anon_can_execute = true           -> REVOKE from anon; the app should
--                                          require login.
--      service_role_can_execute = true  -> expected for server-side tasks.
--
-- [1c] acl
--   NULL acl  -> default privileges (PUBLIC EXECUTE). Treat as "everyone can
--                execute" unless the function is in a schema that revokes it.
--   {=X/...}  -> leading "=" grant is EXECUTE to PUBLIC.
--   Look for explicit revocations for anon/authenticated if you intend to
--   restrict.
--
-- [2] buy_item body
--   Search the body for `auth.uid()`. If it is absent and the buyer id comes
--   from a parameter, the function trusts the caller-supplied id -> economy
--   bypass. Confirm pinned_settings includes search_path.
--
-- [3] RLS table
--   Any application table with rls_enabled = false is exposed to anon (if
--   granted) through PostgREST. Tables with rls_enabled = true but
--   policy_count = 0 are fully locked (fine for debug tables, suspicious for
--   app tables).
--
-- [4] captured_rows
--   > 0 means real auth UIDs / client IPs were stored. If so, treat as a data
--   exposure: snapshot the rows for the record, then drop the table.
-- ============================================================================
