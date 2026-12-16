import { useEffect, useMemo, useState } from "react";
import { format, parseISO, startOfDay, subDays } from "date-fns";
import { Flame } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

/** How far back we fetch mood_logs when computing the streak. */
const WINDOW_DAYS = 60;

interface StreakEntry {
  created_at: string;
}

/** Local calendar-day key (yyyy-MM-dd) so streaks follow the user's day boundary. */
const dayKey = (date: Date) => format(date, "yyyy-MM-dd");

/** Length of the run of consecutive days ending today, or ending yesterday. */
const currentStreak = (days: Set<string>, today: Date): number => {
  let cursor = days.has(dayKey(today)) ? today : subDays(today, 1);
  if (!days.has(dayKey(cursor))) return 0;
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }
  return streak;
};

/** Longest run of consecutive days inside the fetched window. */
const bestStreak = (days: Set<string>, today: Date): number => {
  let best = 0;
  let run = 0;
  // The fetch is `created_at >= today - WINDOW_DAYS`, i.e. today plus the
  // WINDOW_DAYS previous days - walk all of them, oldest first, so a run that
  // ends on the oldest fetched day still counts.
  for (let offset = WINDOW_DAYS; offset >= 0; offset -= 1) {
    if (days.has(dayKey(subDays(today, offset)))) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }
  return best;
};

const StreakCard = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<StreakEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const userId = user?.id;
  const today = useMemo(() => startOfDay(new Date()), []);

  // RLS scopes mood_logs to the signed-in student, so no extra filter is needed
  // beyond user_id; the window keeps the payload small.
  useEffect(() => {
    if (!userId) {
      setEntries([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await supabase
          .from("mood_logs")
          .select("created_at")
          .eq("user_id", userId)
          .gte("created_at", subDays(new Date(), WINDOW_DAYS).toISOString())
          .order("created_at", { ascending: false });
        if (!cancelled) setEntries(data ?? []);
      } catch {
        // Keep the last known entries if the lookup rejects.
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const days = useMemo(
    () => new Set(entries.map((entry) => dayKey(parseISO(entry.created_at)))),
    [entries],
  );
  const current = useMemo(() => currentStreak(days, today), [days, today]);
  const best = useMemo(() => bestStreak(days, today), [days, today]);
  const checkedInToday = days.has(dayKey(today));
  const lastSevenDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = subDays(today, 6 - index);
        return {
          key: dayKey(date),
          label: format(date, "EEEE, MMM d"),
          weekday: format(date, "EEEEE"),
          checkedIn: days.has(dayKey(date)),
          isToday: index === 6,
        };
      }),
    [days, today],
  );

  if (!userId) {
    return (
      <div className="glass-card p-5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 shrink-0 rounded-lg bg-secondary/60 flex items-center justify-center" aria-hidden>
            <Flame size={16} className="text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium">Streak</h3>
        </div>
        <p className="text-xs text-muted-foreground mt-3">Sign in to start your streak</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-5" aria-busy={loading}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${
              current > 0 ? "bg-orange-400/15" : "bg-secondary/60"
            }`}
            aria-hidden
          >
            <Flame size={16} className={current > 0 ? "text-orange-400" : "text-muted-foreground"} />
          </div>
          <h3 className="text-sm font-medium">Streak</h3>
        </div>
        {!loading && (
          <span className="shrink-0 rounded-full bg-secondary/60 px-2 py-0.5 text-[10px] tabular-nums text-muted-foreground">
            Best: {best} days
          </span>
        )}
      </div>

      {loading ? (
        <div className="mt-3 space-y-2">
          <span className="sr-only">Loading streak</span>
          <div className="h-7 w-28 rounded-md bg-secondary/60 motion-safe:animate-pulse" aria-hidden />
          <div className="h-3 w-40 rounded bg-secondary/40 motion-safe:animate-pulse" aria-hidden />
          <div className="h-6 w-full rounded bg-secondary/30 motion-safe:animate-pulse" aria-hidden />
        </div>
      ) : (
        <>
          <p className="mt-3 text-2xl font-display font-bold tabular-nums">{current} day streak</p>
          <p className="text-xs text-muted-foreground">
            {checkedInToday ? "Checked in today - nice work" : "check in to keep it alive"}
          </p>
          <ul className="mt-4 flex items-center gap-1.5" aria-label="Check-ins over the last 7 days">
            {lastSevenDays.map((day) => (
              <li
                key={day.key}
                title={day.label}
                aria-label={`${day.label}: ${day.checkedIn ? "checked in" : "not checked in"}`}
                className={`flex h-7 flex-1 items-center justify-center rounded-lg text-[10px] font-medium tabular-nums ${
                  day.checkedIn
                    ? "bg-orange-400/15 text-orange-300"
                    : "bg-secondary/40 text-muted-foreground"
                } ${day.isToday ? "ring-1 ring-inset ring-orange-400/50" : ""}`}
              >
                <span aria-hidden>{day.weekday}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
};

export default StreakCard;
