-- ============================================================================
-- Marketplace redemption lifecycle (slate item 3)
--
-- Finding: a purchase is a single transactions row; there is no way to track
-- an item from paid -> ready -> picked up, and no refund path. The 20261215
-- migration revoked client writes to balances, so refunds must be definer SQL.
--
-- Borrowed from: DGAzr/ourschool (inventory -> redemption -> pickup -> refund).
-- Scope: only non-'Snack' market items are redeemable (snacks are consumed at
-- the cafeteria counter, not picked up later).
--
-- !! NOT EXECUTED LOCALLY (no Postgres/psql/Supabase CLI). See the test
--    scenarios appended to supabase/tests/economy_security.test.sql.
-- ============================================================================

-- Refunds are ledger rows too. The original inline CHECK was auto-named.
ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS transactions_type_check;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_type_check
  CHECK (type IN ('Purchase', 'Reward', 'Transfer', 'Refund'));

CREATE TABLE public.redemptions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  transaction_id uuid NOT NULL UNIQUE REFERENCES public.transactions(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.market_items(id),
  buyer_id uuid NOT NULL REFERENCES public.profiles(id),
  seller_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'ready', 'picked_up', 'refunded')),
  pickup_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyer, seller or staff read redemptions" ON public.redemptions
  FOR SELECT TO authenticated USING (
    buyer_id = auth.uid()
    OR seller_id = auth.uid()
    OR public.has_role('teacher'::public.app_role)
    OR public.has_role('admin'::public.app_role)
  );
-- A buyer may only redeem their OWN purchase transaction.
CREATE POLICY "Buyer creates own redemption" ON public.redemptions
  FOR INSERT TO authenticated WITH CHECK (
    buyer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.transactions t
      WHERE t.id = transaction_id AND t.buyer_id = auth.uid()
    )
  );
-- Only the seller (or an admin) moves the lifecycle forward.
CREATE POLICY "Seller updates redemption" ON public.redemptions
  FOR UPDATE TO authenticated USING (
    seller_id = auth.uid() OR public.has_role('admin'::public.app_role)
  ) WITH CHECK (
    seller_id = auth.uid() OR public.has_role('admin'::public.app_role)
  );

-- Refund a redemption: undo the purchase money and restock, exactly once.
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
  v_amount integer;
  v_seller_balance numeric;
  v_buyer_balance  numeric;
BEGIN
  SELECT r.transaction_id, r.item_id, r.buyer_id, r.seller_id, r.status
    INTO v_txn, v_item, v_buyer, v_seller, v_status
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

  SELECT t.amount INTO v_amount FROM public.transactions t WHERE t.id = v_txn;

  -- Lock both profiles in a stable (id) order to avoid deadlocks.
  PERFORM 1 FROM public.profiles
   WHERE id IN (v_buyer, v_seller) ORDER BY id FOR UPDATE;

  SELECT p.balance INTO v_seller_balance FROM public.profiles p WHERE p.id = v_seller;
  IF v_seller_balance < v_amount THEN
    RAISE EXCEPTION 'seller balance cannot cover the refund';
  END IF;

  UPDATE public.profiles SET balance = balance - v_amount WHERE id = v_seller;
  UPDATE public.profiles SET balance = balance + v_amount
   WHERE id = v_buyer RETURNING balance INTO v_buyer_balance;

  -- buy_item sold one unit per redemption row; restore one.
  UPDATE public.market_items SET stock = stock + 1 WHERE id = v_item;

  INSERT INTO public.transactions (buyer_id, seller_id, item_id, amount, type, status)
  VALUES (v_buyer, v_seller, v_item, v_amount, 'Refund', 'Success');

  UPDATE public.redemptions
     SET status = 'refunded', updated_at = now()
   WHERE id = _redemption_id;

  redemption_id   := _redemption_id;
  refunded_amount := v_amount;
  buyer_balance   := v_buyer_balance;
  RETURN NEXT;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.refund_redemption(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.refund_redemption(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.refund_redemption(uuid) TO authenticated;
