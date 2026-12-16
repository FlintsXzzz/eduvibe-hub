-- ============================================================================
-- Hardening pass over the 20261216 economy migrations (independent audit,
-- 2026-12-16). Findings fixed here, by audit id:
--   C1 (critical) redemption rows were forgeable: the INSERT policy only tied
--      buyer_id to auth.uid(), so a buyer could set seller_id/item_id freely
--      and refund_redemption then paid the forged seller. Fix: bind the policy
--      to the purchase transaction and re-derive buyer/seller/item inside
--      refund_redemption, rejecting mismatches.
--   H1 (high) refunds could chain off earlier Refund rows. Fix: the linked
--      transaction must be a 'Purchase' (policy + RPC).
--   H2 (high) a teacher could approve their own submission (unbounded mint).
--      Fix: reject v_student = auth.uid() in approve_quest_submission.
--   M1 (medium) an approved submission could be reopened and re-approved.
--      Fix: guard trigger forbids leaving 'approved'; RPC also requires
--      approved_at IS NULL.
--   M2 (medium) the seller UPDATE policy allowed rewriting identity columns
--      and setting 'refunded' directly. Fix: redemptions_guard trigger
--      (immutable identity, legal transitions, refunded only from the RPC).
--   M3 (medium, partial) facility bookings had no date bounds or per-user cap.
--      Fix: trigger (next 14 days, max 3 active per user). NOT fixed: the
--      blanket SELECT exposing user_id (audit M3 remainder) - needs a
--      definer view or RPC if slot privacy matters.
--   L1 (low) lock-order inversion between buy_item and refund_redemption.
--      Fix: item row first, then profiles sorted by id, in both functions.
--   L3 (low) buy_item lost its self-purchase check; restored.
--   N4 (nit) approve_quest_submission ignored NOT FOUND on the profile row.
--   Follow-up fixes from the 2026-12-16 code review: redemption rows are now
--   created by buy_item only (the client INSERT policy is gone - the first
--   policy version compared the subquery's own columns, a tautology), refunds
--   restock the recorded quantity, mood check-ins go through a race-free RPC,
--   and the booking cap counts only current/future bookings.
--
-- !! NOT EXECUTED LOCALLY (no Postgres/psql/Supabase CLI). Static review only;
--    regression scenarios live in supabase/tests/economy_security.test.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Redemptions carry the quantity they were bought with, so a refund restocks
-- exactly what was sold (code review #12).
-- ----------------------------------------------------------------------------
ALTER TABLE public.redemptions ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1;
ALTER TABLE public.redemptions DROP CONSTRAINT IF EXISTS redemptions_quantity_check;
ALTER TABLE public.redemptions ADD CONSTRAINT redemptions_quantity_check CHECK (quantity > 0);

-- ----------------------------------------------------------------------------
-- M3 (security review): a seller could list an item with a negative price;
-- buy_item would then move money FROM the seller TO the buyer.
-- ----------------------------------------------------------------------------
ALTER TABLE public.market_items DROP CONSTRAINT IF EXISTS market_items_price_nonnegative;
ALTER TABLE public.market_items ADD CONSTRAINT market_items_price_nonnegative CHECK (price >= 0);
ALTER TABLE public.market_items DROP CONSTRAINT IF EXISTS market_items_stock_nonnegative;
ALTER TABLE public.market_items ADD CONSTRAINT market_items_stock_nonnegative CHECK (stock >= 0);

-- ----------------------------------------------------------------------------
-- L3 + L1: buy_item rewritten from the 20261215 body with only:
--   * a self-purchase check (it existed in the original 20260216 definition),
--   * both profiles locked in a stable id order before any update.
-- Signature, grants, search_path and every message are unchanged.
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
  v_category text;
BEGIN
  IF _buyer_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'unauthorized buyer' USING ERRCODE = '42501';
  END IF;

  IF _quantity IS NULL OR _quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be a positive integer';
  END IF;

  -- Lock item row
  SELECT mi.price, mi.stock, mi.seller_id, mi.category INTO v_price, v_stock, v_seller_id, v_category
  FROM public.market_items mi
  WHERE mi.id = _item_id AND mi.is_active = true
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item not found or inactive';
  END IF;

  -- L3: a self-purchase moves no net money but mints a Purchase row.
  IF v_seller_id = _buyer_id THEN
    RAISE EXCEPTION 'Cannot buy your own item';
  END IF;

  IF v_stock < _quantity THEN
    RAISE EXCEPTION 'Insufficient stock';
  END IF;

  v_total := v_price * _quantity;

  -- L1: one global lock order (item above, then profiles by id) so buy_item
  -- and refund_redemption cannot deadlock each other.
  PERFORM 1 FROM public.profiles p
   WHERE p.id IN (_buyer_id, v_seller_id)
   ORDER BY p.id
   FOR UPDATE;

  SELECT p.balance INTO v_balance
  FROM public.profiles p
  WHERE p.id = _buyer_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Buyer profile not found';
  END IF;

  IF v_balance < v_total THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  UPDATE public.profiles SET balance = balance - v_total WHERE id = _buyer_id;
  UPDATE public.profiles SET balance = balance + v_total WHERE id = v_seller_id;
  UPDATE public.market_items SET stock = stock - _quantity WHERE id = _item_id;

  INSERT INTO public.transactions (buyer_id, seller_id, item_id, amount, type, status)
  VALUES (_buyer_id, v_seller_id, _item_id, v_total, 'Purchase', 'Success')
  RETURNING id INTO v_txn_id;

  -- Slate item 3 / audit L4: the redemption is created in the same
  -- transaction as the payment, so a paid purchase can never lack its pickup
  -- record, and clients cannot forge one (the INSERT policy is dropped below).
  IF v_category <> 'Snack' THEN
    INSERT INTO public.redemptions (transaction_id, item_id, buyer_id, seller_id, quantity)
    VALUES (v_txn_id, _item_id, _buyer_id, v_seller_id, _quantity);
  END IF;

  transaction_id := v_txn_id;
  SELECT p.balance INTO new_balance FROM public.profiles p WHERE p.id = _buyer_id;
  SELECT mi.stock INTO remaining_stock FROM public.market_items mi WHERE mi.id = _item_id;
  RETURN NEXT;
END;
$$;

-- ----------------------------------------------------------------------------
-- H2 + N4 + M1: approve_quest_submission, same signature.
-- ----------------------------------------------------------------------------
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
  v_approved_at timestamptz;
  v_balance numeric;
  v_xp_total int;
BEGIN
  IF NOT (public.has_role('teacher'::public.app_role)
          OR public.has_role('admin'::public.app_role)) THEN
    RAISE EXCEPTION 'only teachers/admins may approve quests' USING ERRCODE = '42501';
  END IF;

  SELECT qs.student_id, qs.quest_title, qs.xp_reward, qs.coins_reward, qs.status, qs.approved_at
    INTO v_student, v_title, v_xp, v_coins, v_status, v_approved_at
  FROM public.quest_submissions qs
  WHERE qs.id = _submission_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'submission not found';
  END IF;
  -- H2: staff also hold the default 'student' role row; never pay yourself.
  IF v_student = auth.uid() THEN
    RAISE EXCEPTION 'cannot approve your own submission' USING ERRCODE = '42501';
  END IF;
  -- M1: approved_at is the pay-once marker.
  IF v_status <> 'pending' OR v_approved_at IS NOT NULL THEN
    RAISE EXCEPTION 'submission already processed';
  END IF;
  -- M2 (security review): teachers may edit rewards via UPDATE before
  -- approving, so the range is re-checked here, not only on INSERT.
  IF v_xp NOT BETWEEN 1 AND 500 OR v_coins NOT BETWEEN 0 AND 200 THEN
    RAISE EXCEPTION 'reward out of allowed range (xp 1..500, coins 0..200)'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.quest_submissions
     SET status = 'approved', approved_at = now(), approved_by = auth.uid()
   WHERE id = _submission_id;

  UPDATE public.profiles
     SET balance = balance + v_coins, xp = xp + v_xp
   WHERE id = v_student
  RETURNING balance, xp INTO v_balance, v_xp_total;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'student profile not found';
  END IF;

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

-- ----------------------------------------------------------------------------
-- M1: approved submissions are terminal (no reopen -> no double pay).
-- Body otherwise identical to 20261215093000.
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
    -- M2: rewards stay in range on UPDATE too (the RPC re-checks before paying).
    IF NEW.xp_reward NOT BETWEEN 1 AND 500
       OR NEW.coins_reward NOT BETWEEN 0 AND 200 THEN
      RAISE EXCEPTION 'reward out of allowed range (xp 1..500, coins 0..200)'
        USING ERRCODE = '22023';
    END IF;
    IF OLD.status = 'approved' AND NEW.status IS DISTINCT FROM 'approved' THEN
      RAISE EXCEPTION 'approved submissions cannot be reopened' USING ERRCODE = '42501';
    END IF;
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

-- ----------------------------------------------------------------------------
-- C1 + H1 + L4, second take: clients no longer create redemption rows at all.
-- buy_item (definer, above) creates them atomically with the payment, so
-- there is nothing to forge and no paid-without-ticket window. The first
-- version of this policy tried to bind seller_id/item_id to the transaction,
-- but the unqualified names resolved to the subquery's own columns
-- (tautology) - caught by the 2026-12-16 code review.
-- ----------------------------------------------------------------------------
DROP POLICY "Buyer creates own redemption" ON public.redemptions;

-- ----------------------------------------------------------------------------
-- M2: redemption lifecycle guard.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.redemptions_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public', 'pg_catalog'
AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.transaction_id IS DISTINCT FROM OLD.transaction_id
       OR NEW.item_id IS DISTINCT FROM OLD.item_id
       OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
       OR NEW.seller_id IS DISTINCT FROM OLD.seller_id THEN
      RAISE EXCEPTION 'redemption identity columns are immutable' USING ERRCODE = '42501';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NEW.status = 'refunded' THEN
        -- Only refund_redemption sets this, and only inside its transaction.
        IF coalesce(current_setting('app.redemption_refund', true), '') <> 'on' THEN
          RAISE EXCEPTION 'refunded is set only by refund_redemption' USING ERRCODE = '42501';
        END IF;
      ELSIF NOT ((OLD.status = 'pending' AND NEW.status = 'ready')
              OR (OLD.status = 'ready' AND NEW.status = 'picked_up')) THEN
        RAISE EXCEPTION 'invalid redemption transition % -> %', OLD.status, NEW.status
          USING ERRCODE = '42501';
      END IF;
    END IF;
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS redemptions_guard ON public.redemptions;
CREATE TRIGGER redemptions_guard
  BEFORE UPDATE ON public.redemptions
  FOR EACH ROW EXECUTE FUNCTION public.redemptions_guard();

-- ----------------------------------------------------------------------------
-- C1 + H1 + L1 + notifications: refund_redemption hardened.
--   * linked transaction must be a 'Purchase' and must match the redemption's
--     identity columns (the row is client-created, so it is not trusted);
--   * item row locked first, then profiles sorted by id (matches buy_item);
--   * sets a transaction-local flag the guard trigger accepts for 'refunded';
--   * notifies the buyer.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refund_redemption(_redemption_id uuid)
RETURNS TABLE (redemption_id uuid, refunded_amount integer, buyer_balance numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
  v_txn    uuid;
  v_item   uuid;
  v_buyer  uuid;
  v_seller uuid;
  v_status text;
  v_type   text;
  v_txn_buyer  uuid;
  v_txn_seller uuid;
  v_txn_item   uuid;
  v_amount integer;
  v_qty integer;
  v_seller_balance numeric;
  v_buyer_balance  numeric;
BEGIN
  SELECT r.transaction_id, r.item_id, r.buyer_id, r.seller_id, r.status, r.quantity
    INTO v_txn, v_item, v_buyer, v_seller, v_status, v_qty
  FROM public.redemptions r
  WHERE r.id = _redemption_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'redemption not found';
  END IF;
  IF NOT (v_seller = auth.uid() OR public.has_role('admin'::public.app_role)) THEN
    RAISE EXCEPTION 'only the seller or an admin may refund' USING ERRCODE = '42501';
  END IF;
  IF v_status NOT IN ('pending', 'ready') THEN
    RAISE EXCEPTION 'redemption already %', v_status;
  END IF;

  SELECT t.amount, t.type, t.buyer_id, t.seller_id, t.item_id
    INTO v_amount, v_type, v_txn_buyer, v_txn_seller, v_txn_item
  FROM public.transactions t
  WHERE t.id = v_txn;

  IF v_type IS DISTINCT FROM 'Purchase' THEN
    RAISE EXCEPTION 'only a purchase can be refunded';
  END IF;
  IF v_txn_buyer IS DISTINCT FROM v_buyer
     OR v_txn_seller IS DISTINCT FROM v_seller
     OR v_txn_item IS DISTINCT FROM v_item THEN
    RAISE EXCEPTION 'redemption does not match its transaction' USING ERRCODE = '42501';
  END IF;

  -- L1: item first, then profiles by id (same order as buy_item).
  PERFORM 1 FROM public.market_items mi WHERE mi.id = v_item FOR UPDATE;
  PERFORM 1 FROM public.profiles p
   WHERE p.id IN (v_buyer, v_seller)
   ORDER BY p.id
   FOR UPDATE;

  SELECT p.balance INTO v_seller_balance FROM public.profiles p WHERE p.id = v_seller;
  IF v_seller_balance < v_amount THEN
    RAISE EXCEPTION 'seller balance cannot cover the refund';
  END IF;

  UPDATE public.profiles SET balance = balance - v_amount WHERE id = v_seller;
  UPDATE public.profiles SET balance = balance + v_amount
   WHERE id = v_buyer RETURNING balance INTO v_buyer_balance;

  UPDATE public.market_items SET stock = stock + v_qty WHERE id = v_item;

  INSERT INTO public.transactions (buyer_id, seller_id, item_id, amount, type, status)
  VALUES (v_buyer, v_seller, v_item, v_amount, 'Refund', 'Success');

  -- M2: the guard trigger accepts 'refunded' only with this flag set.
  PERFORM set_config('app.redemption_refund', 'on', true);
  UPDATE public.redemptions
     SET status = 'refunded'
   WHERE id = _redemption_id;

  INSERT INTO public.notifications (user_id, title, message, type)
  VALUES (v_buyer, 'Refund issued',
          format('Your purchase was refunded: %s coins', v_amount), 'Market');

  redemption_id   := _redemption_id;
  refunded_amount := v_amount;
  buyer_balance   := v_buyer_balance;
  RETURN NEXT;
END;
$$;

-- ----------------------------------------------------------------------------
-- M3 (partial): booking date bounds and a per-user cap.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.facility_bookings_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public', 'pg_catalog'
AS $$
BEGIN
  -- One day of slack on the lower bound: the browser sends its local date,
  -- the guard runs on the server date (UTC), so around local midnight a
  -- legitimate "today" can look like yesterday.
  IF NEW.booking_date < CURRENT_DATE - 1 OR NEW.booking_date > CURRENT_DATE + 14 THEN
    RAISE EXCEPTION 'booking_date must be between today and 14 days ahead' USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(*) FROM public.facility_bookings b
       WHERE b.user_id = NEW.user_id AND b.booking_date >= CURRENT_DATE) >= 3 THEN
    RAISE EXCEPTION 'at most 3 active bookings per user' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS facility_bookings_guard ON public.facility_bookings;
CREATE TRIGGER facility_bookings_guard
  BEFORE INSERT ON public.facility_bookings
  FOR EACH ROW EXECUTE FUNCTION public.facility_bookings_guard();

-- ----------------------------------------------------------------------------
-- Race-free daily mood check-in (code review #6). The per-user profile lock
-- serializes concurrent calls; a unique index is not used because historical
-- rows may already contain several entries on one day.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.check_in_mood(_mood text)
RETURNS TABLE (inserted boolean, mood text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
  v_existing text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;
  IF _mood IS NULL OR btrim(_mood) = '' OR length(_mood) > 40 THEN
    RAISE EXCEPTION 'invalid mood' USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM public.profiles p WHERE p.id = auth.uid() FOR UPDATE;

  SELECT ml.mood INTO v_existing
  FROM public.mood_logs ml
  WHERE ml.user_id = auth.uid()
    AND ml.created_at >= CURRENT_DATE AND ml.created_at < CURRENT_DATE + 1
  LIMIT 1;

  IF FOUND THEN
    inserted := false;
    mood := v_existing;
    RETURN NEXT;
    RETURN;
  END IF;

  INSERT INTO public.mood_logs (user_id, mood) VALUES (auth.uid(), _mood);
  inserted := true;
  mood := _mood;
  RETURN NEXT;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.check_in_mood(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_in_mood(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.check_in_mood(text) TO authenticated;

-- The RPC is the only writer now; the old INSERT policy stays but no grant.
REVOKE INSERT ON public.mood_logs FROM anon, authenticated;
