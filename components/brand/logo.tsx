import { cn } from "@/lib/utils/cn";

/*
 * The symbol: a dashed lane marking (scattered leads) above one solid lane
 * (the shared pipeline). Built on a 32-unit grid; strokes are 3 units so it
 * still reads at 16 px. Construction is documented in docs/BRAND.md.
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
        <rect x="7" y="10.5" width="4.5" height="3" rx="1.5" />
        <rect x="13.75" y="10.5" width="4.5" height="3" rx="1.5" />
        <rect x="20.5" y="10.5" width="4.5" height="3" rx="1.5" />
        <rect x="7" y="18.5" width="18" height="3" rx="1.5" />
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
