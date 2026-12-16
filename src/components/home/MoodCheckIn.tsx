import { useEffect, useState } from "react";
import { startOfDay } from "date-fns";
import { CheckCircle2, Smile } from "lucide-react";
import { toast } from "sonner";
import { motion, useReducedMotion } from "framer-motion";
import { useStudent } from "@/context/StudentContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

const moods = [
  { emoji: "😊", label: "Great" },
  { emoji: "🙂", label: "Good" },
  { emoji: "😐", label: "Okay" },
  { emoji: "😔", label: "Low" },
  { emoji: "😡", label: "Angry" },
] as const;

type MoodLabel = (typeof moods)[number]["label"];

const VALID_MOODS: readonly string[] = moods.map((m) => m.label);

const isMoodLabel = (label: string): label is MoodLabel => VALID_MOODS.includes(label);

type CheckInMoodResult = { inserted: boolean; mood: string };

/**
 * Calls the `check_in_mood` RPC, the only writer on `mood_logs` (direct
 * INSERT is revoked - see supabase/migrations/20261216...). The generated
 * Database types predate the migration, so this narrow cast stands in for
 * regenerating src/integrations/supabase/types.ts.
 */
const rpcCheckInMood = (mood: string) =>
  supabase.rpc("check_in_mood" as never, { _mood: mood } as never) as unknown as PromiseLike<{
    data: CheckInMoodResult[] | null;
    error: { message: string } | null;
  }>;

const MoodCheckIn = () => {
  const { state, setMood } = useStudent();
  const { user } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const [todayMood, setTodayMood] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const userId = user?.id;

  // One check-in per day: look for any mood_logs row created since local
  // midnight before offering the buttons again.
  useEffect(() => {
    if (!userId) {
      setTodayMood(null);
      setChecking(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setChecking(true);
      try {
        const { data } = await supabase
          .from("mood_logs")
          .select("mood")
          .eq("user_id", userId)
          .gte("created_at", startOfDay(new Date()).toISOString())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!cancelled) setTodayMood(data?.mood ?? null);
      } catch {
        // Keep the buttons available if the lookup rejects.
        if (!cancelled) setTodayMood(null);
      } finally {
        if (!cancelled) setChecking(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  /**
   * Records the selected mood in local state and, when authenticated,
   * persists it through the `check_in_mood` RPC. The RPC is race-free and
   * returns the mood already stored for today when one exists (inserted
   * false), so the "checked in today" gate is set only from its result - a
   * failed call leaves the buttons usable.
   */
  const handleMood = async (label: string) => {
    if (!isMoodLabel(label) || submitting) return;
    setMood(label);
    // Signed out: the local mood change is all there is to do.
    if (!user) return;

    setSubmitting(true);
    try {
      const { data, error } = await rpcCheckInMood(label);
      if (error) {
        toast.error("Couldn't save your check-in", { description: error.message });
        return;
      }
      const result = Array.isArray(data) ? data[0] : data;
      // inserted=false means a check-in already exists today; the RPC returns
      // that row's mood, so show it instead of the mood just clicked.
      setTodayMood(result?.mood ?? label);
    } catch {
      toast.error("Couldn't save your check-in", { description: "Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass-card p-5" aria-busy={checking}>
      <div className="mb-3 flex items-center gap-2">
        <div className="w-8 h-8 shrink-0 rounded-lg bg-primary/15 flex items-center justify-center" aria-hidden>
          <Smile size={16} className="text-primary" />
        </div>
        <h3 className="text-sm font-medium">How are you feeling today?</h3>
      </div>
      {checking ? (
        <div className="flex items-center justify-between gap-2" role="status">
          <span className="sr-only">Loading today&apos;s check-in</span>
          {moods.map((m) => (
            <div key={m.label} className="h-[3.25rem] flex-1 rounded-xl bg-secondary/50 motion-safe:animate-pulse" aria-hidden />
          ))}
        </div>
      ) : todayMood ? (
        <div
          role="status"
          className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-emerald/20 bg-emerald/10 px-3 py-2 text-sm"
        >
          <CheckCircle2 size={16} className="shrink-0 text-emerald-400" aria-hidden />
          <span className="font-medium">Checked in today</span>
          <span className="min-w-0 truncate text-muted-foreground">
            · {moods.find((m) => m.label === todayMood)?.emoji ?? "🙂"} {todayMood}
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2" role="group" aria-label="Choose today's mood" aria-busy={submitting}>
          {moods.map((m) => (
            <motion.button
              key={m.label}
              type="button"
              aria-label={`Check in as ${m.label}`}
              aria-pressed={state.mood === m.label}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.9 }}
              whileHover={shouldReduceMotion ? undefined : { y: -1 }}
              onClick={() => handleMood(m.label)}
              className={`flex min-h-[3.25rem] flex-col items-center justify-center gap-1 flex-1 min-w-0 py-2 rounded-xl border border-transparent motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                state.mood === m.label
                  ? "bg-primary/15 border-primary/30"
                  : "hover:bg-secondary/50"
              }`}
            >
              <span className="text-xl" aria-hidden>{m.emoji}</span>
              <span className="max-w-full truncate text-[10px] text-muted-foreground">{m.label}</span>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
};

export default MoodCheckIn;
