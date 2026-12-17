"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "./button";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      aria-label={copied ? "Copied" : label}
    >
      {copied ? <Check strokeWidth={1.5} /> : <Copy strokeWidth={1.5} />}
      {copied ? "Copied" : label}
    </Button>
  );
}

/** A one-time link shown after an admin action, with a copy button. */
export function LinkBox({ link, note }: { link: string; note?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-control border border-hairline bg-surface-soft p-3">
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate font-mono text-caption text-ink" title={link}>
          {link}
        </code>
        <CopyButton value={link} />
      </div>
      {note ? <p className="text-caption text-muted">{note}</p> : null}
    </div>
  );
}
