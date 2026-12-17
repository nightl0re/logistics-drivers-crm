import { z } from "zod";
import { AuthorizationError } from "@/lib/auth/session";

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(error: string, fieldErrors?: Record<string, string>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/** Field errors from a Zod failure, keyed by the first path segment. */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Turns unexpected errors into a safe message; never leaks internals to the client. */
export function toFailure(error: unknown): ActionResult<never> {
  if (error instanceof AuthorizationError) return fail(error.message);
  if (error instanceof z.ZodError) return fail(error.issues[0]?.message ?? "Check your input.");
  console.error(error);
  return fail("Something went wrong. Try again.");
}
