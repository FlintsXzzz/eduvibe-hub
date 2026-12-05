import { cn } from "@/lib/utils";

type SpinnerSize = "sm" | "md" | "lg";

const SIZES: Record<SpinnerSize, string> = {
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-6 h-6",
};

interface SpinnerProps {
  size?: SpinnerSize;
  /** Use on a solid `bg-primary` surface (e.g. inside a filled Button). */
  inverse?: boolean;
  className?: string;
}

/**
 * The single loading indicator for the app. Replaces the eight copies of the
 * hand-written `border-2 ... animate-spin` div that had drifted in colour,
 * size and accessibility attributes.
 */
const Spinner = ({ size = "md", inverse = false, className }: SpinnerProps) => (
  <div
    role="status"
    aria-label="Loading"
    className={cn(
      "border-2 rounded-full animate-spin",
      inverse
        ? "border-primary-foreground/30 border-t-primary-foreground"
        : "border-primary/30 border-t-primary",
      SIZES[size],
      className
    )}
  />
);

export { Spinner };
