import { cn } from "@/lib/utils/cn";
import type { Database } from "@/lib/supabase/database.types";

export type PillColor = Database["public"]["Enums"]["pill_color"];

// Literal class names so Tailwind can see them. Colors come from tokens.css.
const PILL_CLASSES: Record<PillColor, string> = {
  stone: "bg-[var(--pill-stone)] text-[var(--pill-stone-ink)]",
  fog: "bg-[var(--pill-fog)] text-[var(--pill-fog-ink)]",
  blue: "bg-[var(--pill-blue)] text-[var(--pill-blue-ink)]",
  mint: "bg-[var(--pill-mint)] text-[var(--pill-mint-ink)]",
  peach: "bg-[var(--pill-peach)] text-[var(--pill-peach-ink)]",
  green: "bg-[var(--pill-green)] text-[var(--pill-green-ink)]",
  lavender: "bg-[var(--pill-lavender)] text-[var(--pill-lavender-ink)]",
  sky: "bg-[var(--pill-sky)] text-[var(--pill-sky-ink)]",
  gold: "bg-[var(--pill-gold)] text-[var(--pill-gold-ink)]",
  rose: "bg-[var(--pill-rose)] text-[var(--pill-rose-ink)]",
  danger: "bg-[var(--pill-danger)] text-[var(--pill-danger-ink)]",
};

export const PILL_COLORS = Object.keys(PILL_CLASSES) as PillColor[];

/** Pipeline status / import progress pill. Never use as a button. */
export function StatusPill({
  color,
  children,
  className,
}: {
  color: PillColor;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "text-label inline-flex h-6 items-center rounded-full px-2.5 whitespace-nowrap",
        PILL_CLASSES[color],
        className,
      )}
    >
      {children}
    </span>
  );
}
