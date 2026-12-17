import { StatusPill } from "@/components/ui/status-pill";
import { cn } from "@/lib/utils/cn";
import { followUpLabel, followUpState, shortDate } from "@/lib/dates";
import type { DriverListRow } from "@/lib/drivers/queries";
import { formatUsPhone } from "@/lib/phone/format";
import { PhoneLink } from "./phone-link";

function FollowUp({ date, today }: { date: string | null; today: string }) {
  const state = followUpState(date, today);
  return (
    <span className={cn(state === "overdue" && "text-danger", state === "today" && "text-ink font-medium")}>
      {followUpLabel(date, today)}
    </span>
  );
}

export function DriverList({
  rows,
  today,
  timezone,
}: {
  rows: DriverListRow[];
  today: string;
  timezone: string;
}) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-card border border-hairline bg-surface md:block">
        <table className="w-full text-dense">
          <thead className="bg-surface-soft text-left">
            <tr className="border-b border-hairline">
              {["Name", "Phone", "Email", "Status", "Recruiter", "Carrier", "Source", "Follow-up", "Created"].map((h) => (
                <th key={h} scope="col" className="text-label px-4 py-3 whitespace-nowrap text-muted">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-hairline last:border-0 hover:bg-surface-soft">
                <td className="px-4 py-2.5 whitespace-nowrap text-ink">{row.fullName || <span className="text-muted">No name</span>}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">
                  <PhoneLink e164={row.phoneE164} raw={row.phoneRaw} />
                </td>
                <td className="max-w-56 truncate px-4 py-2.5 font-mono text-[13px] text-body">{row.email ?? "—"}</td>
                <td className="px-4 py-2.5">{row.status ? <StatusPill color={row.status.color}>{row.status.label}</StatusPill> : null}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-body">{row.recruiterName ?? <span className="text-muted">Unassigned</span>}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-body">{row.carrierName ?? <span className="text-muted">—</span>}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-body">{row.source || "—"}</td>
                <td className="px-4 py-2.5 whitespace-nowrap"><FollowUp date={row.followUpOn} today={today} /></td>
                <td className="px-4 py-2.5 whitespace-nowrap text-muted">{shortDate(row.createdAt, timezone)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-2 rounded-card border border-hairline bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[15px] text-ink">{row.fullName || "No name"}</span>
              {row.status ? <StatusPill color={row.status.color}>{row.status.label}</StatusPill> : null}
            </div>
            <div className="flex items-center justify-between gap-3 text-dense">
              {row.phoneE164 ? (
                <a href={`tel:${row.phoneE164}`} className="flex min-h-11 items-center font-mono text-accent">
                  {formatUsPhone(row.phoneE164)}
                </a>
              ) : (
                <PhoneLink e164={null} raw={row.phoneRaw} />
              )}
              <span className="text-caption text-muted">
                Follow-up: <FollowUp date={row.followUpOn} today={today} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
