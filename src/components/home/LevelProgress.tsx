import { Zap } from "lucide-react";
import { useStudent, xpForLevel } from "@/context/StudentContext";

const LevelProgress = () => {
  const { state } = useStudent();
  const nextLevelXP = xpForLevel(state.level + 1);
  const progress = Math.max(0, Math.min((state.xp / nextLevelXP) * 100, 100));

  return (
    <div className="glass-card p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-8 h-8 shrink-0 rounded-lg bg-emerald/20 flex items-center justify-center" aria-hidden>
            <Zap size={16} className="text-emerald" />
          </div>
          <h3 className="truncate text-sm font-medium">Level {state.level}</h3>
        </div>
        <span className="shrink-0 text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {state.xp} / {nextLevelXP} XP
        </span>
      </div>

      {/* Progress bar */}
      <div
        className="h-2.5 bg-secondary rounded-full overflow-hidden"
        role="progressbar"
        aria-label={`Progress to level ${state.level + 1}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald to-green-400 motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground mt-2 tabular-nums">
        {Math.ceil(nextLevelXP - state.xp)} XP to Level {state.level + 1}
      </p>
    </div>
  );
};

export default LevelProgress;
