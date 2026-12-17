import type { Metadata } from "next";
import { Suspense } from "react";
import { canManageTeam, requirePageMember } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardHeader } from "@/components/ui/card";
import { AddStatusForm, StatusRow } from "@/components/settings/statuses";

export const metadata: Metadata = { title: "Statuses" };

async function StatusesContent() {
  const member = await requirePageMember();
  const supabase = await createClient();
  const { data } = await supabase
    .from("statuses")
    .select("id, label, color, category, is_default")
    .eq("workspace_id", member.workspaceId)
    .order("position");
  const statuses = data ?? [];
  const canEdit = canManageTeam(member.role);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Pipeline statuses"
          description="The order here is the order of the pipeline. “Hired” and “Closed” stages feed the dashboard."
        />
        <ul className="divide-y divide-hairline">
          {statuses.map((s, i) => (
            <StatusRow
              key={`${s.id}-${s.label}-${s.color}-${s.category}`}
              status={{ id: s.id, label: s.label, color: s.color, category: s.category, isDefault: s.is_default }}
              first={i === 0}
              last={i === statuses.length - 1}
              canEdit={canEdit}
            />
          ))}
        </ul>
      </Card>
      {canEdit ? (
        <Card>
          <CardHeader title="Add a status" />
          <div className="p-5">
            <AddStatusForm />
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default function StatusesPage() {
  return (
    <Suspense fallback={<div className="h-96 rounded-card border border-hairline bg-surface" aria-busy="true" />}>
      <StatusesContent />
    </Suspense>
  );
}
