-- ============================================================================
-- Advisor follow-up (lint 0028/0029): trigger functions must not be callable
-- as RPCs by clients. EXECUTE on a trigger function is checked when the
-- trigger is CREATED, not when it fires, so revoking it cannot break the
-- triggers themselves - verified by a rolled-back signup simulation as
-- supabase_auth_admin after applying this file.
--
-- has_role(_role) stays executable by authenticated (RLS policies evaluate it
-- as the querying user); anon never needs it (no policy targets anon).
-- The economy RPCs (buy_item, approve_quest_submission, refund_redemption,
-- check_in_mood) stay callable by authenticated on purpose: that is their
-- contract, and each enforces its own caller checks.
-- ============================================================================

REVOKE EXECUTE ON FUNCTION public.auth_users_audit_trigger_fn() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(public.app_role) TO authenticated;
