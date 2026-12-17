import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/auth/tokens";
import { AuthCard } from "@/components/auth/auth-card";
import { AcceptInviteForm } from "@/components/auth/accept-invite-form";

export const metadata: Metadata = { title: "Join the team" };

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

async function InviteBody({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await connection();
  const invitation = TOKEN_PATTERN.test(token)
    ? (
        await createAdminClient()
          .from("invitations")
          .select("email, workspace:workspaces(name)")
          .eq("token_hash", hashToken(token))
          .is("accepted_at", null)
          .is("revoked_at", null)
          .gt("expires_at", new Date().toISOString())
          .maybeSingle()
      ).data
    : null;

  if (!invitation) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-reading text-body">
          This invite link has expired or was already used. Ask your admin for a new one.
        </p>
        <Link href="/login" className="text-dense text-accent underline-offset-4 hover:underline">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-reading text-body">
        You&apos;ve been invited to <span className="text-ink">{invitation.workspace?.name}</span>.
        Set your name and a password to join.
      </p>
      <AcceptInviteForm token={token} email={invitation.email} />
    </div>
  );
}

export default function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <AuthCard title="Join the team">
      <Suspense fallback={<p className="text-body">Checking your invite…</p>}>
        <InviteBody params={params} />
      </Suspense>
    </AuthCard>
  );
}
