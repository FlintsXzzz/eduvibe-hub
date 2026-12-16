-- ============================================================================
-- Facility bookings (slate item 2)
--
-- Finding: FacilityBooking.tsx keeps bookings in local state only ("Bookings
-- are stored only in local state (not persisted to the backend), so they reset
-- on page reload", L21-24) and no facilities/bookings table exists.
--
-- Borrowed from: alextselegidis/easyappointments (slot + conflict model).
-- Conflict handling here is a unique index instead of generated slots: the
-- slot grid is fixed in the UI, so the database only has to refuse duplicates.
--
-- !! NOT EXECUTED LOCALLY (no Postgres/psql/Supabase CLI). See the test
--    scenarios appended to supabase/tests/economy_security.test.sql.
-- ============================================================================

CREATE TABLE public.facility_bookings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  -- Mirrors the static facility list in src/components/facilities/FacilityBooking.tsx.
  facility_id text NOT NULL CHECK (facility_id IN ('lab', 'music', 'library')),
  booking_date date NOT NULL DEFAULT CURRENT_DATE,
  time_slot text NOT NULL CHECK (time_slot IN ('08:00','09:00','10:00','11:00','13:00','14:00','15:00')),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.facility_bookings ENABLE ROW LEVEL SECURITY;

-- One holder per room + date + slot. Cancelling is a DELETE, so the slot frees
-- up immediately; the UI surfaces 23505 as "slot already booked".
CREATE UNIQUE INDEX facility_bookings_slot_unique
  ON public.facility_bookings (facility_id, booking_date, time_slot);

CREATE POLICY "Signed-in users can view bookings" ON public.facility_bookings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can book for themselves" ON public.facility_bookings
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users cancel own, staff cancel any" ON public.facility_bookings
  FOR DELETE TO authenticated USING (
    user_id = auth.uid()
    OR public.has_role('teacher'::public.app_role)
    OR public.has_role('admin'::public.app_role)
  );
