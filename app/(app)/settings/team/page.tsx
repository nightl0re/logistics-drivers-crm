import type { Metadata } from "next";
import { Suspense } from "react";
import { canManageTeam, requirePageMember } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { shortDate } from "@/lib/dates";
import { Card, CardHeader } from "@/components/ui/card";
import { InviteForm, MemberRow, RevokeInviteButton } from "@/components/settings/team";

export const metadata: Metadata = { title: "Team" };

async function TeamContent() {
  const member = await requirePageMember();
  const supabase = await createClient();
  const isAdmin = canManageTeam(member.role);

  const [{ data: members }, { data: invites }] = await Promise.all([
    supabase
      .from("memberships")
      .select("id, role, user_id, created_at, profile:profiles(full_name, email)")
      .eq("workspace_id", member.workspaceId)
      .order("created_at"),
    isAdmin
      ? supabase
          .from("invitations")
          .select("id, email, role, expires_at")
          .eq("workspace_id", member.workspaceId)
          .is("accepted_at", null)
          .is("revoked_at", null)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string; role: string; expires_at: string }[] }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      {isAdmin ? (
        <Card>
          <CardHeader
            title="Invite a recruiter"
            description="Creates a one-time link. Send it by text, Telegram or WhatsApp; no email is sent."
          />
          <div className="p-5">
            <InviteForm canInviteAdmins={isAdmin} />
          </div>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Team" description={`${members?.length ?? 0} people`} />
        <ul className="divide-y divide-hairline">
          {(members ?? []).map((m) => (
            <MemberRow
              key={m.id}
              membershipId={m.id}
              name={m.profile?.full_name ?? ""}
              email={m.profile?.email ?? ""}
              role={m.role}
              isSelf={m.user_id === member.userId}
              viewerRole={member.role}
            />
          ))}
        </ul>
      </Card>

      {isAdmin && invites && invites.length > 0 ? (
        <Card>
          <CardHeader title="Pending invites" />
          <ul className="divide-y divide-hairline">
            {invites.map((invite) => (
              <li key={invite.id} className="flex items-center gap-3 px-5 py-3">
                <span className="min-w-0 flex-1 truncate font-mono text-caption text-ink">{invite.email}</span>
                <span className="text-caption text-muted capitalize">{invite.role}</span>
                <span className="hidden text-caption text-muted sm:inline">
                  Expires {shortDate(invite.expires_at, member.timezone)}
                </span>
                <RevokeInviteButton invitationId={invite.id} />
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}

export default function TeamPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-card border border-hairline bg-surface" aria-busy="true" />}>
      <TeamContent />
    </Suspense>
  );
}
