import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Shield, CheckCircle2, Clock, Sparkles, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import EconomyOverview from "@/components/admin/EconomyOverview";
import WellnessHeatmap from "@/components/admin/WellnessHeatmap";
import InventoryManager from "@/components/admin/InventoryManager";

interface Submission {
  id: string;
  quest_title: string;
  student_id: string;
  status: string;
  xp_reward: number;
  coins_reward: number;
  submitted_at: string;
  student_name?: string;
}

interface MoodEntry {
  mood: string;
  created_at: string;
}

const moodScoreMap: Record<string, number> = {
  Great: 5, Good: 4, Okay: 3, Low: 2, Angry: 1,
};

const moodEmojis: Record<string, string> = {
  Great: "😊", Good: "🙂", Okay: "😐", Low: "😔", Angry: "😡",
};

interface QuestReward {
  submission_id: string;
  xp_granted: number;
  coins_granted: number;
  new_balance: number;
  new_xp: number;
}

// The `approve_quest_submission` RPC ships in the 20261216 migration. The
// generated Database types are refreshed separately, so this call goes through
// a narrowly cast client until that happens (same pattern as MarketplaceSection).
const rewardDb = supabase as unknown as {
  rpc: (
    fn: "approve_quest_submission",
    args: { _submission_id: string },
  ) => PromiseLike<{ data: QuestReward[] | null; error: { message: string } | null }>;
};

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  // Per-submission busy flag: a double click must not fire two approvals.
  const [approving, setApproving] = useState<Record<string, boolean>>({});

  /**
   * Loads all pending quest submissions (with resolved student names) and the
   * last 7 days of mood logs in parallel. Called on mount and after an approval.
   */
  const fetchData = async () => {
    setLoading(true);
    try {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      // Moods are independent of submissions, so both queries run together.
      const [{ data: subs }, { data: moodData }] = await Promise.all([
        supabase
          .from("quest_submissions")
          .select("*")
          .eq("status", "pending")
          .order("submitted_at", { ascending: false }),
        supabase
          .from("mood_logs")
          .select("mood, created_at")
          .gte("created_at", weekAgo.toISOString())
          .order("created_at", { ascending: false }),
      ]);

      if (subs && subs.length > 0) {
        const studentIds = [...new Set(subs.map((s) => s.student_id))];
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name")
          .in("id", studentIds);

        const nameMap = new Map(profiles?.map((p) => [p.id, p.name]) ?? []);
        setSubmissions(
          subs.map((s) => ({ ...s, student_name: nameMap.get(s.student_id) || "Student" }))
        );
      } else {
        setSubmissions([]);
      }

      setMoods(moodData ?? []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  /**
   * Approves a quest submission through the server-side reward RPC.
   * The RPC is SECURITY DEFINER, teacher/admin only and pays the reward
   * exactly once; a second call errors with 'submission already processed'.
   */
  const handleApprove = async (sub: Submission) => {
    if (approving[sub.id]) return;
    setApproving((prev) => ({ ...prev, [sub.id]: true }));
    try {
      const { data, error } = await rewardDb.rpc("approve_quest_submission", {
        _submission_id: sub.id,
      });

      if (error) {
        if (error.message.includes("already processed")) {
          toast.info("This submission was already processed");
          setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
        } else {
          toast.error(error.message);
        }
        return;
      }

      const reward = data?.[0];
      toast.success(
        `Approved! ${reward?.xp_granted ?? sub.xp_reward} XP & ${reward?.coins_granted ?? sub.coins_reward} coins granted`
      );
      setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Approval failed");
    } finally {
      setApproving((prev) => {
        const next = { ...prev };
        delete next[sub.id];
        return next;
      });
    }
  };

  const moodCounts: Record<string, number> = {};
  moods.forEach((m) => {
    moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1;
  });

  const avgMood = moods.length > 0
    ? moods.reduce((sum, m) => sum + (moodScoreMap[m.mood] ?? 3), 0) / moods.length
    : 0;

  const trendIcon = avgMood >= 3.5
    ? <TrendingUp size={16} className="text-emerald" />
    : avgMood >= 2.5
    ? <Minus size={16} className="text-amber" />
    : <TrendingDown size={16} className="text-destructive" />;

  const trendLabel = avgMood >= 3.5 ? "Positive" : avgMood >= 2.5 ? "Neutral" : "Stressed";

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-2xl mx-auto flex items-center justify-center min-h-[50vh]">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto pb-28">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        <div className="flex items-center gap-2">
          <Shield size={20} className="text-primary" />
          <h1 className="font-display text-2xl font-bold">Command Center</h1>
        </div>

        {/* Quest Approval */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card p-5 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Sparkles size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-lg">Quest Approval</h2>
              <p className="text-xs text-muted-foreground">
                {submissions.length} pending submission{submissions.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          {submissions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <Clock size={32} className="mx-auto mb-2 opacity-30" />
              No pending submissions
            </div>
          ) : (
            <div className="space-y-2">
              {submissions.map((sub, i) => (
                <motion.div
                  key={sub.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-secondary/40"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{sub.quest_title}</p>
                    <p className="text-xs text-muted-foreground">
                      by {sub.student_name} · {sub.xp_reward} XP · {sub.coins_reward} coins
                    </p>
                  </div>
                  <button
                    onClick={() => handleApprove(sub)}
                    disabled={!!approving[sub.id]}
                    aria-busy={!!approving[sub.id]}
                    className="ml-3 shrink-0 px-3 py-1.5 rounded-lg bg-emerald/20 text-emerald text-xs font-semibold hover:bg-emerald/30 transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <CheckCircle2 size={14} />
                    Approve
                  </button>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Wellness Monitoring */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-5 space-y-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan/20 flex items-center justify-center">
              {trendIcon}
            </div>
            <div>
              <h2 className="font-display font-semibold text-lg">Class Mood Trend</h2>
              <p className="text-xs text-muted-foreground">
                Last 7 days · {moods.length} check-in{moods.length !== 1 ? "s" : ""} · Trend: {trendLabel}
              </p>
            </div>
          </div>

          {moods.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No mood data yet
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {["Great", "Good", "Okay", "Low", "Angry"].map((mood) => {
                  const count = moodCounts[mood] || 0;
                  const pct = moods.length > 0 ? (count / moods.length) * 100 : 0;
                  return (
                    <div key={mood} className="flex items-center gap-3">
                      <span className="text-lg w-7 text-center">{moodEmojis[mood]}</span>
                      <span className="text-xs w-12 text-muted-foreground">{mood}</span>
                      <div
                        role="progressbar"
                        aria-label={`${mood} mood check-ins`}
                        aria-valuenow={count}
                        aria-valuemin={0}
                        aria-valuemax={moods.length}
                        className="flex-1 h-2 rounded-full bg-secondary/60 overflow-hidden"
                      >
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.5, delay: 0.2 }}
                          className={`h-full rounded-full ${
                            mood === "Great" || mood === "Good"
                              ? "bg-emerald"
                              : mood === "Okay"
                              ? "bg-amber"
                              : "bg-destructive"
                          }`}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground w-8 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/40">
                <span className="text-sm font-medium">Average Mood Score</span>
                <span className="text-lg font-bold font-display">
                  {avgMood.toFixed(1)}<span className="text-xs text-muted-foreground font-normal">/5</span>
                </span>
              </div>
            </>
          )}
        </motion.div>

        {/* Economy Overview */}
        <EconomyOverview />

        {/* Wellness Heatmap */}
        <WellnessHeatmap />

        {/* Inventory Manager */}
        <InventoryManager />
      </motion.div>
    </div>
  );
};

export default TeacherDashboard;
