import { formatUsPhone } from "@/lib/phone/format";

export function PhoneLink({ e164, raw }: { e164: string | null; raw: string }) {
  if (!e164) {
    return raw ? <span className="font-mono text-muted" title="Not a valid US number">{raw}</span> : <span className="text-muted">—</span>;
  }
  return (
    <a href={`tel:${e164}`} className="font-mono text-ink underline-offset-4 hover:text-accent hover:underline">
      {formatUsPhone(e164)}
    </a>
  );
}
