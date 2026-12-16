import { lazy, Suspense, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import WalletCard from "@/components/home/WalletCard";
import LevelProgress from "@/components/home/LevelProgress";
import TodaySchedule from "@/components/home/TodaySchedule";
import MoodCheckIn from "@/components/home/MoodCheckIn";
import StreakCard from "@/components/home/StreakCard";
import PWAInstallBanner from "@/components/home/PWAInstallBanner";
import { useStudent } from "@/context/StudentContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles } from "lucide-react";

// recharts is heavy; keep it out of the home chunk until the chart is needed.
const MoodHistory = lazy(() => import("@/components/home/MoodHistory"));

const Index = () => {
  const { user } = useAuth();
  const { state, hydrateProgress } = useStudent();
  const shouldReduceMotion = useReducedMotion();

  // Reduced-motion users get a fade-only entrance: no staggered rise.
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: shouldReduceMotion ? 0 : 0.08 },
    },
  };
  const item = {
    hidden: shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: shouldReduceMotion ? 0 : 0.35, ease: "easeOut" as const },
    },
  };

  // Show the server-credited XP/level (profiles.xp, written by
  // approve_quest_submission) instead of the demo state. Falls back silently
  // to the demo values when signed out or before the migration is applied.
  //
  // useAuth can hand back a fresh user object for the same account on every
  // auth event; hydrating per effect run would then overwrite XP earned
  // locally since the last fetch. Hydrate once per user id instead.
  const hydratedUserId = useRef<string | null>(null);
  useEffect(() => {
    if (!user || hydratedUserId.current === user.id) return;
    hydratedUserId.current = user.id;
    supabase
      .from("profiles")
      .select("xp")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        const xp = (data as unknown as { xp?: number } | null)?.xp;
        if (typeof xp === "number") hydrateProgress(xp);
      });
  }, [user, hydrateProgress]);

  return (
    <main className="p-4 pb-8 md:p-8 max-w-2xl mx-auto">
      <motion.div variants={container} initial="hidden" animate="show" className="space-y-4 md:space-y-5">
        {/* Header */}
        <motion.header variants={item} className="flex items-center justify-between gap-3 pt-1">
          <div className="min-w-0">
            <p className="text-muted-foreground text-sm">Good morning ✨</p>
            <h1 className="font-display text-2xl font-bold truncate" title={state.name}>
              {state.name}
            </h1>
          </div>
          <div
            className="flex shrink-0 items-center gap-1.5 glass-card px-3 py-1.5 rounded-full"
            aria-label={`Level ${state.level}`}
          >
            <Sparkles size={14} className="text-primary" aria-hidden />
            <span className="text-xs font-semibold tabular-nums whitespace-nowrap">Lvl {state.level}</span>
          </div>
        </motion.header>

        <motion.div variants={item}><PWAInstallBanner /></motion.div>
        <motion.div variants={item}><WalletCard /></motion.div>
        <motion.div variants={item}><LevelProgress /></motion.div>
        <motion.div variants={item}><MoodCheckIn /></motion.div>
        <motion.div variants={item}><StreakCard /></motion.div>
        <motion.div variants={item}>
          <Suspense fallback={<div className="glass-card h-40 motion-safe:animate-pulse" aria-hidden />}>
            <MoodHistory />
          </Suspense>
        </motion.div>
        <motion.div variants={item}><TodaySchedule /></motion.div>
      </motion.div>
    </main>
  );
};

export default Index;
