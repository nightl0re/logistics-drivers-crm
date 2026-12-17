"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fail, zodFieldErrors, type ActionResult } from "@/lib/actions/result";
import { acceptInviteSchema, resetPasswordSchema, signInSchema } from "./schemas";
import { hashToken, safeNextPath } from "./tokens";

export async function signIn(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) return fail("Check the highlighted fields.", zodFieldErrors(parsed.error));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    // One message for every failure, so the form doesn't reveal which emails exist.
    return fail(
      error.status === 429
        ? "Too many attempts. Wait a few minutes and try again."
        : "Email or password is wrong.",
    );
  }
  redirect(safeNextPath(parsed.data.next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function acceptInvite(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = acceptInviteSchema.safeParse({
    token: formData.get("token"),
    fullName: formData.get("fullName"),
    password: formData.get("password"),
  });
  if (!parsed.success) return fail("Check the highlighted fields.", zodFieldErrors(parsed.error));

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  // Claim the invitation atomically: only one request can flip accepted_at.
  const { data: invitation } = await admin
    .from("invitations")
    .update({ accepted_at: nowIso })
    .eq("token_hash", hashToken(parsed.data.token))
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", nowIso)
    .select("id, workspace_id, email, role")
    .maybeSingle();
  if (!invitation) return fail("This invite link is no longer valid. Ask your admin for a new one.");

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: invitation.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });
  if (createError || !created.user) {
    await admin.from("invitations").update({ accepted_at: null }).eq("id", invitation.id);
    const exists = createError?.code === "email_exists" || createError?.status === 422;
    return fail(
      exists
        ? "An account with this email already exists. Sign in instead."
        : "We couldn't create your account. Try again.",
    );
  }

  const { error: membershipError } = await admin.from("memberships").insert({
    workspace_id: invitation.workspace_id,
    user_id: created.user.id,
    role: invitation.role,
  });
  if (membershipError) {
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("invitations").update({ accepted_at: null }).eq("id", invitation.id);
    return fail("We couldn't add you to the team. Try again.");
  }
  await admin
    .from("invitations")
    .update({ accepted_by: created.user.id })
    .eq("id", invitation.id);

  const supabase = await createClient();
  await supabase.auth.signInWithPassword({
    email: invitation.email,
    password: parsed.data.password,
  });
  redirect("/drivers");
}

export async function resetPassword(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    tokenHash: formData.get("tokenHash"),
    password: formData.get("password"),
  });
  if (!parsed.success) return fail("Check the highlighted fields.", zodFieldErrors(parsed.error));

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    type: "recovery",
    token_hash: parsed.data.tokenHash,
  });
  if (verifyError) return fail("This reset link is no longer valid. Ask your admin for a new one.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return fail(
      error.code === "same_password"
        ? "Choose a password you haven't used here before."
        : "We couldn't update your password. Try again.",
    );
  }
  redirect("/drivers");
}
