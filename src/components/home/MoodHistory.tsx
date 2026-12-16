import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO, subDays } from "date-fns";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TrendingUp } from "lucide-react";

interface MoodEntry {
  mood: string;
  created_at: string;
}

/**
 * Same score scale as TeacherDashboard's `moodScoreMap` so a student's
 * timeline reads identically to what teachers see on the wellness heatmap.
 */
const moodScoreMap: Record<string, number> = {
  Great: 5, Good: 4, Okay: 3, Low: 2, Angry: 1,
};

const moodEmojis: Record<string, string> = {
  Great: "😊", Good: "🙂", Okay: "😐", Low: "😔", Angry: "😡",
};

type RangeDays = 7 | 30;

const MoodHistory = () => {
  const { user } = useAuth();
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeDays>(7);

  const userId = user?.id;

  // RLS ("Read own or teacher view moods") scopes these rows to the student.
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
          .select("mood, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(200);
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

  // Average mood score per day across the selected range; days without
  // entries stay null and the area connects across the gaps.
  const chartData = useMemo(() => {
    const scoresByDay = new Map<string, number[]>();
    entries.forEach((entry) => {
      const day = format(parseISO(entry.created_at), "yyyy-MM-dd");
      const scores = scoresByDay.get(day) ?? [];
      scores.push(moodScoreMap[entry.mood] ?? 3);
      scoresByDay.set(day, scores);
    });
    return Array.from({ length: range }, (_, index) => {
      const day = subDays(new Date(), range - 1 - index);
      const scores = scoresByDay.get(format(day, "yyyy-MM-dd"));
      const score = scores?.length
        ? Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 10) / 10
        : null;
      return { date: format(day, "MMM d"), score };
    });
  }, [entries, range]);

  return (
    <div className="glass-card p-5" aria-busy={loading}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-8 h-8 shrink-0 rounded-lg bg-primary/15 flex items-center justify-center" aria-hidden>
            <TrendingUp size={16} className="text-primary" />
          </div>
          <h3 className="truncate text-sm font-medium">Mood history</h3>
        </div>
        <div className="flex shrink-0 gap-1" role="group" aria-label="Chart range">
          {([7, 30] as RangeDays[]).map((days) => (
            <button
              key={days}
              type="button"
              aria-pressed={range === days}
              onClick={() => setRange(days)}
              className={`min-h-8 min-w-9 px-2.5 text-[11px] font-medium tabular-nums rounded-full border motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                range === days
                  ? "bg-primary/15 border-primary/30 text-foreground"
                  : "border-transparent text-muted-foreground hover:bg-secondary/50"
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3" role="status">
          <span className="sr-only">Loading mood history</span>
          <div className="h-40 rounded-xl bg-secondary/40 motion-safe:animate-pulse" aria-hidden />
          <div className="space-y-1.5" aria-hidden>
            <div className="h-3 w-2/3 rounded bg-secondary/40 motion-safe:animate-pulse" />
            <div className="h-3 w-1/2 rounded bg-secondary/40 motion-safe:animate-pulse" />
          </div>
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-glass-border/25 px-4 py-8 text-center">
          <TrendingUp size={18} className="mx-auto mb-2 text-muted-foreground" aria-hidden />
          <p className="text-xs text-muted-foreground">No mood entries yet</p>
          <p className="mt-1 text-[11px] text-muted-foreground/80">
            Your daily check-ins will build your chart here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div
            className="h-40"
            role="img"
            aria-label={`Mood score over the last ${range} days`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(262, 83%, 58%)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(262, 83%, 58%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={[0, 6]}
                  ticks={[1, 2, 3, 4, 5]}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  formatter={(value) => [value, "Mood score"]}
                  contentStyle={{
                    backgroundColor: "rgba(15,23,42,0.9)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="hsl(262, 83%, 58%)"
                  strokeWidth={2}
                  fill="url(#moodFill)"
                  connectNulls
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <ul className="divide-y divide-glass-border/10">
            {entries.slice(0, 5).map((entry, index) => (
              <li
                key={`${entry.created_at}-${index}`}
                className="flex min-w-0 items-center justify-between gap-3 py-1.5 text-xs"
              >
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {format(parseISO(entry.created_at), "MMM d, h:mm a")}
                </span>
                <span className="min-w-0 truncate font-medium">
                  {moodEmojis[entry.mood] ?? "🙂"} {entry.mood}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default MoodHistory;
