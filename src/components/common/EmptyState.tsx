import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  /** Rendered at 32px / 30% opacity when supplied. */
  icon?: LucideIcon;
  title: string;
  description?: string;
  className?: string;
}

/**
 * Centred "nothing here yet" placeholder. Consolidates the four copies of
 * `text-center py-8 text-muted-foreground text-sm` + faded icon.
 */
const EmptyState = ({ icon: Icon, title, description, className }: EmptyStateProps) => (
  <div className={cn("text-center py-8 text-muted-foreground text-sm", className)}>
    {Icon && <Icon size={32} className="mx-auto mb-2 opacity-30" aria-hidden />}
    <p>{title}</p>
    {description && <p className="text-xs mt-1">{description}</p>}
  </div>
);

export { EmptyState };
