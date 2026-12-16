import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { CalendarDays, FlaskConical, Music, BookOpen, Clock, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Facility {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
}

interface BookingRow {
  id: string;
  facility_id: string;
  time_slot: string;
  user_id: string;
}

const facilities: Facility[] = [
  { id: "lab", name: "Science Lab", icon: FlaskConical, color: "bg-primary/20 text-primary" },
  { id: "music", name: "Music Room", icon: Music, color: "bg-cyan/20 text-cyan" },
  { id: "library", name: "Library", icon: BookOpen, color: "bg-emerald/20 text-emerald" },
];

const timeSlots = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00"];

/** Local calendar date as `YYYY-MM-DD`, the format of `facility_bookings.booking_date`. */
const toDateKey = (date: Date) => format(date, "yyyy-MM-dd");

/**
 * UI for booking a facility time slot.
 * Availability and the signed-in user's bookings live in `facility_bookings`.
 * The slot grid is fixed, so per-slot availability is keyed by
 * `"${facilityId}-${slot}"` and the database's unique index rejects double
 * bookings (Postgres error 23505).
 */
const FacilityBooking = () => {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [selected, setSelected] = useState<{ facility: string; slot: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Latest selected date for async handlers that outlive the render that
  // started them (a booking insert can resolve after a date switch).
  const selectedDateRef = useRef(selectedDate);
  // Monotonic id of the newest fetch: older responses are discarded so they
  // cannot overwrite a newer date's slots or re-enable loading.
  const fetchIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Today + the next 6 days as date chips. Computed per render (cheap) so the
  // list rolls over at midnight instead of freezing on the first render.
  const days = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return {
      key: toDateKey(date),
      label: offset === 0 ? "Today" : format(date, "EEE"),
      sub: format(date, "d MMM"),
    };
  });

  const fetchBookings = useCallback(async (dateKey: string) => {
    const requestId = ++fetchIdRef.current;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("facility_bookings")
        .select("id, facility_id, time_slot, user_id")
        .eq("booking_date", dateKey);

      // A newer fetch (or an unmount) happened while this one was in flight.
      if (requestId !== fetchIdRef.current || !mountedRef.current) return;

      if (error) {
        toast.error(error.message);
        setBookings([]);
      } else {
        setBookings((data ?? []) as BookingRow[]);
      }
    } catch (err) {
      if (requestId !== fetchIdRef.current || !mountedRef.current) return;
      toast.error(err instanceof Error ? err.message : "Could not load bookings");
      setBookings([]);
    } finally {
      if (requestId === fetchIdRef.current && mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchBookings(selectedDate);
  }, [fetchBookings, selectedDate]);

  const bookedKeys = useMemo(
    () => new Set(bookings.map((b) => `${b.facility_id}-${b.time_slot}`)),
    [bookings],
  );
  const myBookings = useMemo(
    () => (user ? bookings.filter((b) => b.user_id === user.id) : []),
    [bookings, user],
  );
  const facilityName = (id: string) => facilities.find((f) => f.id === id)?.name ?? id;

  const selectDate = (key: string) => {
    selectedDateRef.current = key;
    setSelectedDate(key);
    setSelected(null);
    setBookings([]);
  };

  /** Inserts the selected facility + slot for the signed-in user. */
  const handleBook = async () => {
    if (!selected || !user) return;
    setSaving(true);
    try {
      const { error } = await supabase.from("facility_bookings").insert({
        facility_id: selected.facility,
        time_slot: selected.slot,
        booking_date: selectedDate,
        user_id: user.id,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("That slot was just booked");
          await fetchBookings(selectedDateRef.current);
        } else {
          toast.error(error.message);
        }
      } else {
        toast.success(`Booked ${facilityName(selected.facility)} at ${selected.slot}`);
        setSelected(null);
        await fetchBookings(selectedDateRef.current);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Booking failed");
    } finally {
      setSaving(false);
    }
  };

  /** Cancelling is a DELETE; RLS allows own bookings (staff can delete any). */
  const handleCancel = async (id: string) => {
    try {
      const { error } = await supabase.from("facility_bookings").delete().eq("id", id);
      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Booking cancelled");
        await fetchBookings(selectedDateRef.current);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel booking");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5 space-y-4"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
          <CalendarDays size={20} className="text-primary" />
        </div>
        <div>
          <h2 className="font-display font-semibold text-lg">Room Booking</h2>
          <p className="text-xs text-muted-foreground">Select a facility & time slot</p>
        </div>
      </div>

      {/* Date selector: today + next 6 days */}
      <div className="flex gap-2">
        {days.map((day) => (
          <button
            key={day.key}
            onClick={() => selectDate(day.key)}
            aria-pressed={selectedDate === day.key}
            className={`flex-1 min-w-0 glass-card px-1 py-2 flex flex-col items-center gap-0.5 text-xs transition-all duration-200 ${
              selectedDate === day.key
                ? "border-primary/60 text-primary"
                : "text-muted-foreground hover:border-primary/30"
            }`}
          >
            <span className="font-medium">{day.label}</span>
            <span className="text-[10px] opacity-80">{day.sub}</span>
          </button>
        ))}
      </div>

      {/* Facility selector */}
      <div className="flex gap-2">
        {facilities.map((f) => {
          const isActive = selected?.facility === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setSelected((prev) => ({ facility: f.id, slot: prev?.slot ?? "" }))}
              className={`flex-1 glass-card p-3 flex flex-col items-center gap-2 transition-all duration-200 ${
                isActive ? "border-primary/60 shadow-lg shadow-primary/10" : ""
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${f.color.split(" ")[0]}`}>
                <f.icon size={18} className={f.color.split(" ")[1]} />
              </div>
              <span className="text-xs font-medium">{f.name}</span>
            </button>
          );
        })}
      </div>

      {/* Time-slot grid */}
      <div className="grid grid-cols-4 gap-2">
        {timeSlots.map((slot) => {
          const key = `${selected?.facility}-${slot}`;
          const isBooked = bookedKeys.has(key);
          const isSelected = selected?.facility && selected?.slot === slot;

          return (
            <button
              key={slot}
              disabled={!selected?.facility || isBooked || loading}
              onClick={() =>
                setSelected((prev) => (prev ? { ...prev, slot } : null))
              }
              className={`glass-card p-2.5 text-xs font-medium flex items-center justify-center gap-1.5 transition-all duration-200 ${
                isBooked
                  ? "opacity-40 cursor-not-allowed"
                  : isSelected
                  ? "border-primary/60 text-primary"
                  : "hover:border-primary/30"
              }`}
            >
              {isBooked ? <Check size={12} className="text-emerald" /> : <Clock size={12} className="text-muted-foreground" />}
              {slot}
            </button>
          );
        })}
      </div>

      {/* Book button */}
      <button
        disabled={!user || !selected?.facility || !selected?.slot || saving || loading}
        onClick={handleBook}
        className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm transition-all duration-200 hover:shadow-lg hover:shadow-primary/20 disabled:opacity-30 disabled:cursor-not-allowed"
      >
        Book Now
      </button>
      {!user && (
        <p className="text-xs text-muted-foreground text-center">Sign in to book a room.</p>
      )}

      {/* My bookings for the selected day */}
      <div className="space-y-2">
        <h3 className="text-xs font-medium text-muted-foreground">My bookings</h3>
        {myBookings.length === 0 ? (
          <p className="text-xs text-muted-foreground">No bookings for this day.</p>
        ) : (
          myBookings.map((booking) => (
            <div
              key={booking.id}
              className="glass-card p-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <Clock size={12} className="text-muted-foreground shrink-0" />
                <span className="font-medium truncate">{facilityName(booking.facility_id)}</span>
                <span className="text-muted-foreground truncate">
                  {selectedDate} · {booking.time_slot}
                </span>
              </span>
              <button
                onClick={() => handleCancel(booking.id)}
                aria-label={`Cancel ${facilityName(booking.facility_id)} ${booking.time_slot}`}
                className="p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
};

export default FacilityBooking;
