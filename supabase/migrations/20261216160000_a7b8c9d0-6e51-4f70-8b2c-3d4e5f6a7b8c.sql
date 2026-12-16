-- ============================================================================
-- Advisor follow-up (lint 0003 auth_rls_initplan + 0006 multiple permissive
-- policies):
--   * auth.uid() (and has_role(), which is STABLE and calls it) is wrapped in a
--     scalar subquery so the planner evaluates it once per statement instead
--     of once per row.
--     https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select
--   * market_items keeps ONE permissive policy per action: the admin FOR ALL
--     policy is merged into the seller policies with OR has_role('admin').
--
-- Behavior is unchanged - the same rows are visible and writable to the same
-- roles; only evaluation cost and policy count change.
-- ============================================================================

-- profiles
DROP POLICY "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = (select auth.uid()));
DROP POLICY "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));

-- user_roles
DROP POLICY "Users can read own roles" ON public.user_roles;
CREATE POLICY "Users can read own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING ((user_id = (select auth.uid())) OR (select public.has_role('admin'::public.app_role)));

-- quest_submissions
DROP POLICY "Students can submit quests" ON public.quest_submissions;
CREATE POLICY "Students can submit quests" ON public.quest_submissions
  FOR INSERT TO authenticated WITH CHECK (student_id = (select auth.uid()));
DROP POLICY "Read own or teacher view submissions" ON public.quest_submissions;
CREATE POLICY "Read own or teacher view submissions" ON public.quest_submissions
  FOR SELECT TO authenticated USING (
    (student_id = (select auth.uid()))
    OR (select public.has_role('teacher'::public.app_role))
    OR (select public.has_role('admin'::public.app_role))
  );

-- mood_logs
DROP POLICY "Students can insert mood" ON public.mood_logs;
CREATE POLICY "Students can insert mood" ON public.mood_logs
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
DROP POLICY "Students can update own mood" ON public.mood_logs;
CREATE POLICY "Students can update own mood" ON public.mood_logs
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));
DROP POLICY "Read own or teacher view moods" ON public.mood_logs;
CREATE POLICY "Read own or teacher view moods" ON public.mood_logs
  FOR SELECT TO authenticated USING (
    (user_id = (select auth.uid()))
    OR (select public.has_role('teacher'::public.app_role))
    OR (select public.has_role('admin'::public.app_role))
  );

-- notifications
DROP POLICY "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid()));
DROP POLICY "Users can read own notifications" ON public.notifications;
CREATE POLICY "Users can read own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

-- facility_bookings
DROP POLICY "Users can book for themselves" ON public.facility_bookings;
CREATE POLICY "Users can book for themselves" ON public.facility_bookings
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
DROP POLICY "Users cancel own, staff cancel any" ON public.facility_bookings;
CREATE POLICY "Users cancel own, staff cancel any" ON public.facility_bookings
  FOR DELETE TO authenticated USING (
    user_id = (select auth.uid())
    OR (select public.has_role('teacher'::public.app_role))
    OR (select public.has_role('admin'::public.app_role))
  );

-- transactions
DROP POLICY "Users can view own transactions" ON public.transactions;
CREATE POLICY "Users can view own transactions" ON public.transactions
  FOR SELECT TO authenticated USING (
    buyer_id = (select auth.uid())
    OR seller_id = (select auth.uid())
    OR (select public.has_role('teacher'::public.app_role))
    OR (select public.has_role('admin'::public.app_role))
  );
DROP POLICY "Users can insert transactions" ON public.transactions;
CREATE POLICY "Users can insert transactions" ON public.transactions
  FOR INSERT TO authenticated WITH CHECK (buyer_id = (select auth.uid()));

-- redemptions
DROP POLICY "Buyer, seller or staff read redemptions" ON public.redemptions;
CREATE POLICY "Buyer, seller or staff read redemptions" ON public.redemptions
  FOR SELECT TO authenticated USING (
    buyer_id = (select auth.uid())
    OR seller_id = (select auth.uid())
    OR (select public.has_role('teacher'::public.app_role))
    OR (select public.has_role('admin'::public.app_role))
  );
DROP POLICY "Seller updates redemption" ON public.redemptions;
CREATE POLICY "Seller updates redemption" ON public.redemptions
  FOR UPDATE TO authenticated USING (
    seller_id = (select auth.uid()) OR (select public.has_role('admin'::public.app_role))
  ) WITH CHECK (
    seller_id = (select auth.uid()) OR (select public.has_role('admin'::public.app_role))
  );

-- market_items: one permissive policy per action.
DROP POLICY "Anyone can view active items" ON public.market_items;
DROP POLICY "Sellers can insert own items" ON public.market_items;
DROP POLICY "Sellers can update own items" ON public.market_items;
DROP POLICY "Sellers can delete own items" ON public.market_items;
DROP POLICY "Admins can manage all items" ON public.market_items;

CREATE POLICY "View active items or admin" ON public.market_items
  FOR SELECT TO authenticated
  USING (is_active = true OR (select public.has_role('admin'::public.app_role)));
CREATE POLICY "Insert own items or admin" ON public.market_items
  FOR INSERT TO authenticated
  WITH CHECK (seller_id = (select auth.uid()) OR (select public.has_role('admin'::public.app_role)));
CREATE POLICY "Update own items or admin" ON public.market_items
  FOR UPDATE TO authenticated
  USING (seller_id = (select auth.uid()) OR (select public.has_role('admin'::public.app_role)));
CREATE POLICY "Delete own items or admin" ON public.market_items
  FOR DELETE TO authenticated
  USING (seller_id = (select auth.uid()) OR (select public.has_role('admin'::public.app_role)));
