"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { NAV_ITEMS } from "./nav-items";

export function SideRail() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="sticky top-14 hidden h-[calc(100dvh-56px)] w-52 shrink-0 flex-col gap-1 px-3 py-6 md:flex">
      {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
        const active = pathname.startsWith(match);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "pressable flex h-9 items-center gap-2.5 rounded-control px-3 text-dense",
              active ? "bg-surface-strong text-ink" : "text-body hover:bg-surface-strong/60 hover:text-ink",
            )}
          >
            <Icon className="size-4" strokeWidth={1.5} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="frosted fixed inset-x-0 bottom-0 z-30 flex border-t border-hairline pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
        const active = pathname.startsWith(match);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px]",
              active ? "text-accent" : "text-muted",
            )}
          >
            <Icon className="size-5" strokeWidth={1.5} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
