import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type Role = Database["public"]["Enums"]["member_role"];

export type Member = {
  userId: string;
  email: string;
  fullName: string;
  workspaceId: string;
  workspaceName: string;
  timezone: string;
  role: Role;
};

/**
 * The signed-in user and their workspace, or null. Verifies the JWT
 * (getClaims), then reads membership through RLS. Deduplicated per request.
 * Reads cookies: render callers behind <Suspense>.
 */
export const getMember = cache(async (): Promise<Member | null> => {
  // Session checks compare token expiry with the clock: always per request.
  await connection();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;

  const { data, error } = await supabase
    .from("memberships")
    .select("role, workspace:workspaces(id, name, timezone)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error || !data?.workspace) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("user_id", userId)
    .maybeSingle();

  return {
    userId,
    email: typeof claimsData.claims.email === "string" ? claimsData.claims.email : "",
    fullName: profile?.full_name ?? "",
    workspaceId: data.workspace.id,
    workspaceName: data.workspace.name,
    timezone: data.workspace.timezone,
    role: data.role,
  };
});

/** For pages: the member, or a redirect to /login. */
export async function requirePageMember(): Promise<Member> {
  const member = await getMember();
  if (!member) redirect("/login");
  return member;
}

export class AuthorizationError extends Error {
  constructor(message = "You don't have permission to do that.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * For Server Actions: call first, before reading input. Returns the member
 * and an RLS-bound client. Throws AuthorizationError when signed out or when
 * the role is not allowed.
 */
export async function requireMember(roles?: readonly Role[]) {
  const member = await getMember();
  if (!member) throw new AuthorizationError("Your session has ended. Sign in again.");
  if (roles && !roles.includes(member.role)) throw new AuthorizationError();
  const supabase = await createClient();
  return { member, supabase };
}

export const ADMIN_ROLES = ["owner", "admin"] as const satisfies readonly Role[];

export function canManageTeam(role: Role) {
  return role === "owner" || role === "admin";
}
