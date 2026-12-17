import "server-only";
import type { Member } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { escapeLike, normalizeSearch } from "@/lib/search/query";
import type { PillColor } from "@/components/ui/status-pill";

export type DriverListRow = {
  id: string;
  fullName: string;
  phoneE164: string | null;
  phoneRaw: string;
  email: string | null;
  location: string;
  source: string;
  followUpOn: string | null;
  lastContactedAt: string | null;
  createdAt: string;
  status: { label: string; color: PillColor } | null;
  recruiterName: string | null;
  carrierName: string | null;
};

const PAGE_SIZE = 50;

/** Newest drivers, optionally filtered by a search term. Phase 3 replaces this with cursor paging. */
export async function listDrivers(member: Member, rawQuery?: string) {
  const supabase = await createClient();
  const term = normalizeSearch(rawQuery);

  let query = supabase
    .from("drivers")
    .select(
      `id, full_name, phone_e164, phone_raw, email, location, source, follow_up_on,
       last_contacted_at, created_at,
       status:statuses(label, color),
       carrier:carriers(name),
       recruiter:memberships(profile:profiles(full_name, email))`,
      { count: "estimated" },
    )
    .eq("workspace_id", member.workspaceId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE);

  if (term) query = query.ilike("search_text", `%${escapeLike(term)}%`);

  const { data, count, error } = await query;
  if (error) throw new Error(`Could not load drivers: ${error.message}`);

  const rows: DriverListRow[] = (data ?? []).map((d) => ({
    id: d.id,
    fullName: d.full_name,
    phoneE164: d.phone_e164,
    phoneRaw: d.phone_raw,
    email: d.email,
    location: d.location,
    source: d.source,
    followUpOn: d.follow_up_on,
    lastContactedAt: d.last_contacted_at,
    createdAt: d.created_at,
    status: d.status ? { label: d.status.label, color: d.status.color } : null,
    carrierName: d.carrier?.name ?? null,
    recruiterName: d.recruiter?.profile
      ? d.recruiter.profile.full_name || d.recruiter.profile.email
      : null,
  }));

  return { rows, count: count ?? rows.length, term, pageSize: PAGE_SIZE };
}
