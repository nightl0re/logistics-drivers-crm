"use client";

import { useState, useTransition } from "react";
import { createCarrier, updateCarrier } from "@/lib/settings/actions";
import type { ActionResult } from "@/lib/actions/result";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/components/auth/form-message";

export function CarrierRow({ id, name, isActive, canEdit }: { id: string; name: string; isActive: boolean; canEdit: boolean }) {
  const [value, setValue] = useState(name);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult>) => startTransition(async () => setResult(await fn()));

  if (!canEdit) {
    return (
      <li className="flex items-center gap-3 px-5 py-3 text-dense text-ink">
        {name} {isActive ? null : <span className="text-caption text-muted">· Hidden</span>}
      </li>
    );
  }
  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Company name" className="h-9 w-64" value={value} maxLength={80} onChange={(e) => setValue(e.target.value)} />
        {value !== name ? (
          <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => updateCarrier(id, { name: value }))}>
            Save
          </Button>
        ) : null}
        <label className="ml-auto flex min-h-9 cursor-pointer items-center gap-2 text-caption text-body">
          <input
            type="checkbox"
            className="size-4 accent-[var(--accent)]"
            checked={isActive}
            disabled={pending}
            onChange={(e) => run(() => updateCarrier(id, { isActive: e.target.checked }))}
          />
          Show in pickers
        </label>
      </div>
      {result && (!result.ok || result.message) ? <FormMessage state={result} /> : null}
    </li>
  );
}

export function AddCarrierForm() {
  const [name, setName] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await createCarrier(name);
          setResult(r);
          if (r.ok) setName("");
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        <Input aria-label="New company name" placeholder="Company name" className="h-9 w-64" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" size="sm" variant="primary" disabled={pending || !name.trim()}>
          Add company
        </Button>
      </div>
      <FormMessage state={result} />
    </form>
  );
}
