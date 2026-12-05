import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "./Spinner";

interface CardHeaderProps {
  icon: LucideIcon;
  /** Tailwind classes for both the icon tile background and the icon itself. */
  color: string;
  title: string;
  /** Accepts a node so callers can interpolate counts without string-building. */
  subtitle?: React.ReactNode;
  className?: string;
}

/**
 * Icon tile + title + subtitle block shared by every dashboard/stat card.
 * The tile is a `bg-<color>/20` square with a `text-<color>` glyph.
 */
const CardHeader = ({ icon: Icon, color, title, subtitle, className }: CardHeaderProps) => (
  <div className={cn("flex items-center gap-3", className)}>
    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", color.split(" ")[0])}>
      <Icon size={20} className={color.split(" ")[1]} aria-hidden />
    </div>
    <div>
      <h2 className="font-display font-semibold text-lg">{title}</h2>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
    </div>
  </div>
);

interface MotionCardProps {
  /** Entrance delay in seconds, used to stagger the dashboard stack. */
  delay?: number;
  children: React.ReactNode;
  className?: string;
}

/**
 * The `glass-card p-5 space-y-4` shell used by the three dashboard panels.
 * Kept separate from CardHeader because a few consumers need extra
 * positioning (`relative z-10`) or a different `space-y-*` step.
 */
const MotionCard = ({ delay, children, className }: MotionCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={delay === undefined ? undefined : { delay }}
    className={cn("glass-card p-5 space-y-4", className)}
  >
    {children}
  </motion.div>
);

/** Loading placeholder for a MotionCard-sized region. */
const CardSpinner = () => (
  <div className="glass-card p-5 flex justify-center py-12">
    <Spinner size="lg" />
  </div>
);

export { CardHeader, MotionCard, CardSpinner };
