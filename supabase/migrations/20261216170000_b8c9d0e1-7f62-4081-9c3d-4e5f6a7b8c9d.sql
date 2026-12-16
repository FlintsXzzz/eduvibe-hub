-- ============================================================================
-- Advisor follow-up (lint 0001 unindexed_foreign_keys): covering indexes for
-- every foreign key. Without them, ON DELETE CASCADE and FK-checked writes do
-- sequential scans, and the join paths used by the RLS policies (buyer_id,
-- seller_id, user_id, student_id) are unindexed.
-- IF NOT EXISTS keeps this idempotent; mood_logs gets a (user_id, created_at)
-- composite because its only query pattern is "my entries, newest first".
-- ============================================================================

CREATE INDEX IF NOT EXISTS facility_bookings_user_id_idx ON public.facility_bookings (user_id);
CREATE INDEX IF NOT EXISTS market_items_seller_id_idx ON public.market_items (seller_id);
CREATE INDEX IF NOT EXISTS mood_logs_user_id_created_at_idx ON public.mood_logs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS profiles_teacher_id_idx ON public.profiles (teacher_id);
CREATE INDEX IF NOT EXISTS quest_submissions_approved_by_idx ON public.quest_submissions (approved_by);
CREATE INDEX IF NOT EXISTS quest_submissions_student_id_idx ON public.quest_submissions (student_id);
CREATE INDEX IF NOT EXISTS redemptions_buyer_id_idx ON public.redemptions (buyer_id);
CREATE INDEX IF NOT EXISTS redemptions_item_id_idx ON public.redemptions (item_id);
CREATE INDEX IF NOT EXISTS redemptions_seller_id_idx ON public.redemptions (seller_id);
CREATE INDEX IF NOT EXISTS transactions_buyer_id_idx ON public.transactions (buyer_id);
CREATE INDEX IF NOT EXISTS transactions_item_id_idx ON public.transactions (item_id);
CREATE INDEX IF NOT EXISTS transactions_seller_id_idx ON public.transactions (seller_id);
