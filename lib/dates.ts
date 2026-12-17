/** Today's calendar date (YYYY-MM-DD) in the given IANA timezone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Whole days from `from` to `to`, both YYYY-MM-DD (calendar math in UTC, no DST drift). */
export function daysBetween(from: string, to: string): number {
  const a = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const b = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

export type FollowUpState = "overdue" | "today" | "upcoming" | null;

export function followUpState(followUpOn: string | null, today: string): FollowUpState {
  if (!followUpOn) return null;
  const diff = daysBetween(today, followUpOn);
  if (diff < 0) return "overdue";
  if (diff === 0) return "today";
  return "upcoming";
}

/** Short human label: "Today", "Tomorrow", "3 days overdue", "Fri, Dec 19". */
export function followUpLabel(followUpOn: string | null, today: string): string {
  if (!followUpOn) return "—";
  const diff = daysBetween(today, followUpOn);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${-diff} days overdue`;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${followUpOn}T00:00:00Z`));
}

/** "Dec 17" (or "Dec 17, 2025" for other years) for a timestamp, in the workspace timezone. */
export function shortDate(iso: string | null, timeZone: string, now: Date = new Date()): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const sameYear = todayIn(timeZone, date).slice(0, 4) === todayIn(timeZone, now).slice(0, 4);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    timeZone,
  }).format(date);
}
