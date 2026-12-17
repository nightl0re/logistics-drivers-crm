"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADMIN_ROLES, requireMember } from "@/lib/auth/session";
import { newToken } from "@/lib/auth/tokens";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env/public";
import { fail, ok, toFailure, zodFieldErrors, type ActionResult } from "@/lib/actions/result";

const INVITE_DAYS = 7;

const inviteSchema = z.object({
  email: z.email("Enter a valid email.").max(254).transform((v) => v.trim().toLowerCase()),
  role: z.enum(["admin", "recruiter"]),
});

export async function createInvite(
  _prev: ActionResult<{ link: string; email: string }> | null,
  formData: FormData,
): Promise<ActionResult<{ link: string; email: string }>> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const parsed = inviteSchema.safeParse({
      email: formData.get("email"),
      role: formData.get("role"),
    });
    if (!parsed.success) return fail("Check the highlighted fields.", zodFieldErrors(parsed.error));
    if (parsed.data.role === "admin" && member.role !== "owner" && member.role !== "admin") {
      return fail("You can't invite admins.");
    }

    const { data: existing } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("email", parsed.data.email)
      .maybeSingle();
    if (existing) return fail("This person is already on the team.");

    // A new invite replaces any pending one for the same email.
    await supabase
      .from("invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("workspace_id", member.workspaceId)
      .ilike("email", parsed.data.email)
      .is("accepted_at", null)
      .is("revoked_at", null);

    const { token, hash } = newToken();
    const { error } = await supabase.from("invitations").insert({
      workspace_id: member.workspaceId,
      email: parsed.data.email,
      role: parsed.data.role,
      token_hash: hash,
      expires_at: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString(),
      invited_by: member.userId,
    });
    if (error) return fail("We couldn't create the invite. Try again.");

    revalidatePath("/settings/team");
    return ok(
      { link: `${publicEnv.siteUrl}/accept-invite/${token}`, email: parsed.data.email },
      "Invite link created. Send it to them; it works once and expires in 7 days.",
    );
  } catch (error) {
    return toFailure(error);
  }
}

const idSchema = z.uuid();

export async function revokeInvite(invitationId: string): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const id = idSchema.parse(invitationId);
    const { error } = await supabase
      .from("invitations")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .eq("workspace_id", member.workspaceId)
      .is("accepted_at", null);
    if (error) return fail("We couldn't revoke the invite.");
    revalidatePath("/settings/team");
    return ok(undefined, "Invite revoked.");
  } catch (error) {
    return toFailure(error);
  }
}

const roleSchema = z.object({
  membershipId: z.uuid(),
  role: z.enum(["owner", "admin", "recruiter"]),
});

export async function changeRole(membershipId: string, role: string): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const parsed = roleSchema.parse({ membershipId, role });
    if (parsed.role === "owner" && member.role !== "owner") {
      return fail("Only an owner can make someone an owner.");
    }
    const { data, error } = await supabase
      .from("memberships")
      .update({ role: parsed.role })
      .eq("id", parsed.membershipId)
      .eq("workspace_id", member.workspaceId)
      .select("id");
    if (error) {
      return fail(
        error.code === "23514"
          ? "The team needs at least one owner."
          : "You can't change this person's role.",
      );
    }
    if (!data?.length) return fail("You can't change this person's role.");
    revalidatePath("/settings/team");
    return ok(undefined, "Role updated.");
  } catch (error) {
    return toFailure(error);
  }
}

export async function removeMember(membershipId: string): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const id = idSchema.parse(membershipId);
    const { data: target } = await supabase
      .from("memberships")
      .select("user_id")
      .eq("id", id)
      .eq("workspace_id", member.workspaceId)
      .maybeSingle();
    if (!target) return fail("This person is not on the team.");
    if (target.user_id === member.userId) return fail("You can't remove yourself.");

    const { data, error } = await supabase
      .from("memberships")
      .delete()
      .eq("id", id)
      .select("id");
    if (error || !data?.length) {
      return fail(
        error?.code === "23514" ? "The team needs at least one owner." : "You can't remove this person.",
      );
    }
    revalidatePath("/settings/team");
    return ok(undefined, "Removed from the team. Their drivers are now unassigned.");
  } catch (error) {
    return toFailure(error);
  }
}

/**
 * Creates a one-time password reset link for a teammate, to send by chat.
 * No email is sent, so this works without an email provider.
 */
export async function createResetLink(membershipId: string): Promise<ActionResult<{ link: string }>> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const id = idSchema.parse(membershipId);
    const { data: target } = await supabase
      .from("memberships")
      .select("role, profile:profiles!inner(email)")
      .eq("id", id)
      .eq("workspace_id", member.workspaceId)
      .maybeSingle();
    if (!target?.profile?.email) return fail("This person is not on the team.");
    if (target.role === "owner" && member.role !== "owner") {
      return fail("Only an owner can reset an owner's password.");
    }

    const { data, error } = await createAdminClient().auth.admin.generateLink({
      type: "recovery",
      email: target.profile.email,
    });
    if (error || !data.properties?.hashed_token) return fail("We couldn't create a reset link.");

    const link = `${publicEnv.siteUrl}/reset-password?token=${encodeURIComponent(data.properties.hashed_token)}`;
    return ok({ link }, "Reset link created. It works once and expires in 1 hour.");
  } catch (error) {
    return toFailure(error);
  }
}
