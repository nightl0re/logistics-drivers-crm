import { cn } from "@/lib/utils/cn";
import { LogoBars } from "./logo-bars.generated";

/*
 * The symbol: three lanes seen from above. The top lane is still dashed
 * (incoming leads) and merges into solid; the rest are the shared pipeline.
 * 32-unit grid, 3-unit bars so it reads at 16 px. See docs/BRAND.md.
 */
export function LogoSymbol({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-6", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect x="2" y="2" width="28" height="28" rx="7" fill="var(--accent)" />
      <g fill="var(--accent-ink)">
        <LogoBars />
      </g>
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoSymbol />
      <span className="text-[15px] font-semibold tracking-[-0.2px] text-ink">Driver CRM</span>
    </span>
  );
}
