import type { ActionResult } from "@/lib/actions/result";

export function FormMessage({ state }: { state: ActionResult<unknown> | null }) {
  if (!state) return null;
  if (state.ok) {
    return state.message ? (
      <p role="status" className="text-caption text-success">
        {state.message}
      </p>
    ) : null;
  }
  return (
    <p role="alert" className="rounded-control bg-danger-soft px-3 py-2 text-caption text-danger">
      {state.error}
    </p>
  );
}
