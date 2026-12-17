import type { Metadata } from "next";
import { Suspense } from "react";
import { canManageTeam, requirePageMember } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Card, CardHeader } from "@/components/ui/card";
import { AddCarrierForm, CarrierRow } from "@/components/settings/carriers";

export const metadata: Metadata = { title: "Companies" };

async function CarriersContent() {
  const member = await requirePageMember();
  const supabase = await createClient();
  const { data } = await supabase
    .from("carriers")
    .select("id, name, is_active")
    .eq("workspace_id", member.workspaceId)
    .order("position");
  const canEdit = canManageTeam(member.role);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title="Companies"
          description="Drivers start without a company. Assign one when the driver is placed. Hidden companies keep their drivers but don't appear in pickers."
        />
        <ul className="divide-y divide-hairline">
          {(data ?? []).map((c) => (
            <CarrierRow key={`${c.id}-${c.name}-${c.is_active}`} id={c.id} name={c.name} isActive={c.is_active} canEdit={canEdit} />
          ))}
        </ul>
      </Card>
      {canEdit ? (
        <Card>
          <CardHeader title="Add a company" />
          <div className="p-5">
            <AddCarrierForm />
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default function CarriersPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-card border border-hairline bg-surface" aria-busy="true" />}>
      <CarriersContent />
    </Suspense>
  );
}
