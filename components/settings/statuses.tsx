"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import {
  createStatus,
  deleteStatus,
  moveStatus,
  setDefaultStatus,
  updateStatus,
} from "@/lib/settings/actions";
import type { ActionResult } from "@/lib/actions/result";
import { PILL_COLORS, type PillColor } from "@/lib/statuses/colors";
import { StatusPill } from "@/components/ui/status-pill";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { FormMessage } from "@/components/auth/form-message";

type Category = "open" | "won" | "lost";
const CATEGORY_LABEL: Record<Category, string> = { open: "In progress", won: "Hired", lost: "Closed" };

export type StatusItem = {
  id: string;
  label: string;
  color: PillColor;
  category: Category;
  isDefault: boolean;
};

function ColorSelect(props: { value: PillColor; onChange: (c: PillColor) => void; label: string }) {
  return (
    <Select
      aria-label={props.label}
      className="h-9 w-32"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value as PillColor)}
    >
      {PILL_COLORS.map((c) => (
        <option key={c} value={c}>
          {c[0].toUpperCase() + c.slice(1)}
        </option>
      ))}
    </Select>
  );
}

function CategorySelect(props: { value: Category; onChange: (c: Category) => void; label: string }) {
  return (
    <Select
      aria-label={props.label}
      className="h-9 w-36"
      value={props.value}
      onChange={(e) => props.onChange(e.target.value as Category)}
    >
      {(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => (
        <option key={c} value={c}>
          {CATEGORY_LABEL[c]}
        </option>
      ))}
    </Select>
  );
}

export function StatusRow({ status, first, last, canEdit }: { status: StatusItem; first: boolean; last: boolean; canEdit: boolean }) {
  const [label, setLabel] = useState(status.label);
  const [color, setColor] = useState(status.color);
  const [category, setCategory] = useState(status.category);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = label !== status.label || color !== status.color || category !== status.category;
  const run = (fn: () => Promise<ActionResult>) => startTransition(async () => setResult(await fn()));

  if (!canEdit) {
    return (
      <li className="flex items-center gap-3 px-5 py-3">
        <StatusPill color={status.color}>{status.label}</StatusPill>
        <span className="text-caption text-muted">{CATEGORY_LABEL[status.category]}</span>
        {status.isDefault ? <span className="text-caption text-muted">· Default for new drivers</span> : null}
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-col">
          <button type="button" aria-label={`Move ${status.label} up`} disabled={first || pending} onClick={() => run(() => moveStatus(status.id, "up"))} className="pressable rounded p-0.5 text-muted hover:text-ink disabled:opacity-30">
            <ArrowUp className="size-3.5" strokeWidth={1.5} />
          </button>
          <button type="button" aria-label={`Move ${status.label} down`} disabled={last || pending} onClick={() => run(() => moveStatus(status.id, "down"))} className="pressable rounded p-0.5 text-muted hover:text-ink disabled:opacity-30">
            <ArrowDown className="size-3.5" strokeWidth={1.5} />
          </button>
        </div>
        <div className="w-40">
          <StatusPill color={color}>{label || "…"}</StatusPill>
        </div>
        <Input aria-label="Status name" className="h-9 w-44" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} />
        <ColorSelect label="Color" value={color} onChange={setColor} />
        <CategorySelect label="Stage" value={category} onChange={setCategory} />
        {dirty ? (
          <Button size="sm" variant="primary" disabled={pending} onClick={() => run(() => updateStatus(status.id, { label, color, category }))}>
            Save
          </Button>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          {status.isDefault ? (
            <span className="text-caption text-muted">Default</span>
          ) : (
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setDefaultStatus(status.id))}>
              Make default
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Delete ${status.label}`}
            disabled={pending || status.isDefault}
            onClick={() => {
              if (window.confirm(`Delete the status "${status.label}"?`)) run(() => deleteStatus(status.id));
            }}
          >
            <Trash2 strokeWidth={1.5} />
          </Button>
        </div>
      </div>
      {result && (!result.ok || result.message) ? <FormMessage state={result} /> : null}
    </li>
  );
}

export function AddStatusForm() {
  const [label, setLabel] = useState("");
  const [color, setColor] = useState<PillColor>("stone");
  const [category, setCategory] = useState<Category>("open");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await createStatus({ label, color, category });
          setResult(r);
          if (r.ok) setLabel("");
        });
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="New status name" placeholder="Status name" className="h-9 w-56" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} />
        <ColorSelect label="New status color" value={color} onChange={setColor} />
        <CategorySelect label="New status stage" value={category} onChange={setCategory} />
        <Button type="submit" size="sm" variant="primary" disabled={pending || !label.trim()}>
          Add status
        </Button>
      </div>
      <FormMessage state={result} />
    </form>
  );
}
