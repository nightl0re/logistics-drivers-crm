"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ADMIN_ROLES, requireMember } from "@/lib/auth/session";
import { fail, ok, toFailure, type ActionResult } from "@/lib/actions/result";
import { PILL_COLORS } from "@/lib/statuses/colors";

const pillColor = z.enum(PILL_COLORS);
const category = z.enum(["open", "won", "lost"]);

const statusInput = z.object({
  label: z.string().trim().min(1, "Enter a name.").max(40, "Use at most 40 characters."),
  color: pillColor,
  category,
});

function revalidateStatuses() {
  revalidatePath("/settings/statuses");
  revalidatePath("/drivers");
}

export async function createStatus(input: unknown): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const data = statusInput.parse(input);
    const { data: last } = await supabase
      .from("statuses")
      .select("position")
      .eq("workspace_id", member.workspaceId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("statuses").insert({
      workspace_id: member.workspaceId,
      label: data.label,
      color: data.color,
      category: data.category,
      position: (last?.position ?? 0) + 10,
    });
    if (error) return fail(error.code === "23505" ? "A status with this name already exists." : "Couldn't add the status.");
    revalidateStatuses();
    return ok(undefined, "Status added.");
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateStatus(id: string, input: unknown): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const statusId = z.uuid().parse(id);
    const data = statusInput.parse(input);
    const { error } = await supabase
      .from("statuses")
      .update({ label: data.label, color: data.color, category: data.category })
      .eq("id", statusId)
      .eq("workspace_id", member.workspaceId);
    if (error) return fail(error.code === "23505" ? "A status with this name already exists." : "Couldn't save the status.");
    revalidateStatuses();
    return ok(undefined, "Saved.");
  } catch (error) {
    return toFailure(error);
  }
}

/** Swaps a status with its neighbour above or below. */
export async function moveStatus(id: string, direction: "up" | "down"): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const statusId = z.uuid().parse(id);
    const dir = z.enum(["up", "down"]).parse(direction);
    const { data: rows } = await supabase
      .from("statuses")
      .select("id, position")
      .eq("workspace_id", member.workspaceId)
      .order("position");
    const list = rows ?? [];
    const index = list.findIndex((row) => row.id === statusId);
    const other = list[dir === "up" ? index - 1 : index + 1];
    if (index < 0 || !other) return ok(undefined);
    const { error } = await supabase.rpc("swap_status_positions", { p_a: statusId, p_b: other.id });
    if (error) return fail("Couldn't move this status.");
    revalidateStatuses();
    return ok(undefined);
  } catch (error) {
    return toFailure(error);
  }
}

export async function setDefaultStatus(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireMember(ADMIN_ROLES);
    const statusId = z.uuid().parse(id);
    const { error } = await supabase.rpc("set_default_status", { p_status_id: statusId });
    if (error) return fail("Couldn't change the default status.");
    revalidateStatuses();
    return ok(undefined, "New drivers will start in this status.");
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteStatus(id: string): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const statusId = z.uuid().parse(id);
    const { data: status } = await supabase
      .from("statuses")
      .select("is_default")
      .eq("id", statusId)
      .eq("workspace_id", member.workspaceId)
      .maybeSingle();
    if (!status) return fail("This status no longer exists.");
    if (status.is_default) return fail("Pick another default status first.");
    const { error } = await supabase.from("statuses").delete().eq("id", statusId);
    if (error) {
      return fail(
        error.code === "23503"
          ? "Some drivers still have this status. Move them to another status first."
          : "Couldn't delete the status.",
      );
    }
    revalidateStatuses();
    return ok(undefined, "Status deleted.");
  } catch (error) {
    return toFailure(error);
  }
}

const carrierName = z.string().trim().min(1, "Enter a name.").max(80, "Use at most 80 characters.");

export async function createCarrier(name: unknown): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const parsed = carrierName.parse(name);
    const { data: last } = await supabase
      .from("carriers")
      .select("position")
      .eq("workspace_id", member.workspaceId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await supabase.from("carriers").insert({
      workspace_id: member.workspaceId,
      name: parsed,
      position: (last?.position ?? 0) + 10,
    });
    if (error) return fail(error.code === "23505" ? "This company is already in the list." : "Couldn't add the company.");
    revalidatePath("/settings/carriers");
    return ok(undefined, "Company added.");
  } catch (error) {
    return toFailure(error);
  }
}

export async function updateCarrier(
  id: string,
  input: { name?: unknown; isActive?: unknown },
): Promise<ActionResult> {
  try {
    const { member, supabase } = await requireMember(ADMIN_ROLES);
    const carrierId = z.uuid().parse(id);
    const patch: { name?: string; is_active?: boolean } = {};
    if (input.name !== undefined) patch.name = carrierName.parse(input.name);
    if (input.isActive !== undefined) patch.is_active = z.boolean().parse(input.isActive);
    const { error } = await supabase
      .from("carriers")
      .update(patch)
      .eq("id", carrierId)
      .eq("workspace_id", member.workspaceId);
    if (error) return fail(error.code === "23505" ? "This company is already in the list." : "Couldn't save.");
    revalidatePath("/settings/carriers");
    revalidatePath("/drivers");
    return ok(undefined, "Saved.");
  } catch (error) {
    return toFailure(error);
  }
}
