import { Search } from "lucide-react";

/** Plain GET form: works without JavaScript and lands on the filtered drivers list. */
export function GlobalSearch() {
  return (
    <form action="/drivers" role="search" className="relative hidden w-full max-w-md sm:block">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
      <input
        type="search"
        name="q"
        placeholder="Search name, phone, email"
        aria-label="Search drivers"
        className="h-9 w-full rounded-full border border-hairline-strong bg-surface-soft pr-3 pl-9 text-dense text-ink placeholder:text-muted focus-visible:border-accent focus-visible:bg-surface"
      />
    </form>
  );
}
