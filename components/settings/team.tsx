"use client";

import { useActionState, useState, useTransition } from "react";
import { changeRole, createInvite, createResetLink, removeMember, revokeInvite } from "@/lib/team/actions";
import type { ActionResult } from "@/lib/actions/result";
import type { Role } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { LinkBox } from "@/components/ui/copy-button";
import { FormMessage } from "@/components/auth/form-message";

export function InviteForm({ canInviteAdmins }: { canInviteAdmins: boolean }) {
  const [state, action, pending] = useActionState(createInvite, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end" noValidate>
        <Field label="Email" htmlFor="invite-email" error={errors?.email}>
          <Input id="invite-email" name="email" type="email" required autoComplete="off" aria-invalid={Boolean(errors?.email)} />
        </Field>
        <Field label="Role" htmlFor="invite-role">
          <Select id="invite-role" name="role" defaultValue="recruiter">
            <option value="recruiter">Recruiter</option>
            {canInviteAdmins ? <option value="admin">Admin</option> : null}
          </Select>
        </Field>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Creating…" : "Create invite link"}
        </Button>
      </form>
      {state?.ok ? (
        <LinkBox link={state.data.link} note={`For ${state.data.email}. ${state.message ?? ""}`} />
      ) : (
        <FormMessage state={state && !state.ok && !state.fieldErrors ? state : null} />
      )}
    </div>
  );
}

type MemberRowProps = {
  membershipId: string;
  name: string;
  email: string;
  role: Role;
  isSelf: boolean;
  viewerRole: Role;
};

const ROLE_LABEL: Record<Role, string> = { owner: "Owner", admin: "Admin", recruiter: "Recruiter" };

export function MemberRow({ membershipId, name, email, role, isSelf, viewerRole }: MemberRowProps) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult<{ link: string } | undefined> | null>(null);
  const viewerIsAdmin = viewerRole === "owner" || viewerRole === "admin";
  const canEdit = viewerIsAdmin && (viewerRole === "owner" || role !== "owner");

  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-dense text-ink">
            {name || email} {isSelf ? <span className="text-muted">(you)</span> : null}
          </span>
          <span className="truncate font-mono text-caption text-muted">{email}</span>
        </div>
        {canEdit && !isSelf ? (
          <Select
            aria-label={`Role for ${name || email}`}
            className="h-9 w-36"
            value={role}
            disabled={pending}
            onChange={(event) => {
              const next = event.target.value;
              startTransition(async () => setResult(await changeRole(membershipId, next)));
            }}
          >
            <option value="recruiter">Recruiter</option>
            <option value="admin">Admin</option>
            {viewerRole === "owner" ? <option value="owner">Owner</option> : null}
          </Select>
        ) : (
          <span className="text-caption text-body">{ROLE_LABEL[role]}</span>
        )}
        {canEdit && !isSelf ? (
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={pending}
              onClick={() => startTransition(async () => setResult(await createResetLink(membershipId)))}
            >
              Reset link
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={pending}
              onClick={() => {
                if (!window.confirm(`Remove ${name || email} from the team? Their drivers become unassigned.`)) return;
                startTransition(async () => setResult(await removeMember(membershipId)));
              }}
            >
              Remove
            </Button>
          </div>
        ) : null}
      </div>
      {result?.ok && result.data?.link ? (
        <LinkBox link={result.data.link} note={result.message} />
      ) : result ? (
        <FormMessage state={result} />
      ) : null}
    </li>
  );
}

export function RevokeInviteButton({ invitationId }: { invitationId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => startTransition(async () => void (await revokeInvite(invitationId)))}
    >
      Revoke
    </Button>
  );
}
