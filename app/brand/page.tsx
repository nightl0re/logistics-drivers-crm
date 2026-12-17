import type { Metadata } from "next";
import { Search } from "lucide-react";
import { LogoSymbol } from "@/components/brand/logo";
import { LogoBars } from "@/components/brand/logo-bars.generated";
import { StatusPill } from "@/components/ui/status-pill";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Brand" };

function Panel({
  index,
  label,
  className,
  dark,
  children,
}: {
  index: number;
  label: string;
  className?: string;
  dark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      data-theme={dark ? "dark" : "light"}
      className={cn(
        "relative flex aspect-square flex-col overflow-hidden rounded-card bg-canvas text-body",
        className,
      )}
      aria-label={label}
    >
      <span className="text-label absolute top-4 left-4 z-10 rounded-full bg-canvas px-2 py-1 text-muted">
        {String(index).padStart(2, "0")} · {label}
      </span>
      <div className="flex flex-1 items-center justify-center p-8">{children}</div>
    </section>
  );
}

function Construction() {
  const guides = [2, 7, 10, 12, 15, 17, 19, 25, 30];
  return (
    <svg viewBox="0 0 32 32" className="w-full max-w-72" aria-hidden="true">
      <defs>
        <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M1 0H0V1" fill="none" stroke="var(--hairline)" strokeWidth="0.04" />
        </pattern>
      </defs>
      <rect width="32" height="32" fill="url(#grid)" />
      <rect x="2" y="2" width="28" height="28" rx="7" fill="none" stroke="var(--accent)" strokeWidth="0.12" />
      {guides.map((x) => (
        <line key={x} x1={x} x2={x} y1="0" y2="32" stroke="var(--danger)" strokeWidth="0.05" strokeDasharray="0.3 0.3" />
      ))}
      {[8.5, 11.5, 14.5, 17.5, 20.5, 23.5].map((y) => (
        <line key={y} x1="0" x2="32" y1={y} y2={y} stroke="var(--danger)" strokeWidth="0.05" strokeDasharray="0.3 0.3" />
      ))}
      <g fill="var(--ink)" fillOpacity="0.9">
        <LogoBars />
      </g>
      <g fill="var(--muted)" fontSize="1.1" fontFamily="var(--font-mono)">
        <text x="7" y="7.4">3</text>
        <text x="10.3" y="7.4">2</text>
        <text x="20" y="7.4">8</text>
        <text x="25.6" y="13.4">3</text>
        <text x="7" y="26.6">18 / 12 × 3</text>
        <text x="25.6" y="4.6">r 7</text>
      </g>
    </svg>
  );
}

function HighwayLines() {
  // Lane dashes in one-point perspective: abstract, no photography.
  const dashes = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="halftone" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="0.9" fill="var(--ink)" fillOpacity="0.18" />
        </pattern>
      </defs>
      <rect width="200" height="200" fill="url(#halftone)" />
      <path d="M100 70 L10 200 M100 70 L190 200" stroke="var(--ink)" strokeOpacity="0.55" strokeWidth="1" fill="none" />
      {dashes.map((i) => {
        const t0 = (i / 9) ** 1.6;
        const t1 = ((i + 0.45) / 9) ** 1.6;
        const y0 = 70 + 130 * t0;
        const y1 = 70 + 130 * t1;
        const w0 = 0.4 + 5 * t0;
        const w1 = 0.4 + 5 * t1;
        return (
          <path
            key={i}
            d={`M${100 - w0 / 2} ${y0} L${100 + w0 / 2} ${y0} L${100 + w1 / 2} ${y1} L${100 - w1 / 2} ${y1} Z`}
            fill={i === 8 ? "var(--accent)" : "var(--ink)"}
            fillOpacity={i === 8 ? 1 : 0.8}
          />
        );
      })}
    </svg>
  );
}

const SWATCHES = [
  { name: "Canvas", token: "--canvas", hex: "#f7f7f4" },
  { name: "Ink", token: "--ink", hex: "#26251e" },
  { name: "Body", token: "--body", hex: "#5a5852" },
  { name: "Hairline", token: "--hairline-strong", hex: "#cfcdc4" },
  { name: "Highway green", token: "--accent", hex: "#0f7a4a" },
  { name: "Danger", token: "--danger", hex: "#cf2d56" },
];

const PILLS = [
  ["New", "stone"],
  ["Texted", "blue"],
  ["Answered", "mint"],
  ["Call later", "peach"],
  ["Interested", "green"],
  ["Application sent", "lavender"],
  ["Drug test", "sky"],
  ["Hired", "gold"],
  ["Not interested", "rose"],
] as const;

export default function BrandPage() {
  return (
    <main className="min-h-dvh bg-[var(--board)] px-4 py-12 md:px-10" data-theme="dark">
      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-label text-muted">Brand board · v1</p>
            <h1 className="text-page-title">Driver CRM</h1>
          </div>
          <p className="max-w-sm text-caption text-muted">
            Calm, precise, operational. One accent, hairlines only, no photography. Details in
            docs/BRAND.md.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {/* 1. Logo cover */}
          <Panel index={1} label="Logo">
            <div className="flex flex-col items-center gap-6">
              <LogoSymbol className="size-28" title="Driver CRM symbol" />
              <span className="text-section text-ink">Driver CRM</span>
            </div>
          </Panel>

          {/* 2. Construction */}
          <Panel index={2} label="Construction">
            <Construction />
          </Panel>

          {/* 3. App header */}
          <Panel index={3} label="In the app" className="items-stretch">
            <div className="flex w-full flex-col gap-3">
              <div className="frosted flex h-14 items-center gap-3 rounded-card border border-hairline px-4">
                <LogoSymbol className="size-6" />
                <span className="text-[15px] font-semibold whitespace-nowrap text-ink">Driver CRM</span>
                <span className="ml-auto rounded-full bg-accent px-3 py-1.5 text-caption font-medium whitespace-nowrap text-accent-ink">
                  + Import
                </span>
              </div>
              <div className="flex flex-col gap-1.5 rounded-card border border-hairline bg-surface p-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3 border-b border-hairline pb-1.5 last:border-0 last:pb-0">
                    <span className="h-2 w-20 rounded-full bg-surface-strong" />
                    <span className="font-mono text-[11px] text-muted">(312) 555-010{i}</span>
                    <span className="ml-auto h-4 w-14 rounded-full" style={{ background: ["var(--pill-blue)", "var(--pill-green)", "var(--pill-peach)"][i] }} />
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          {/* 4. Tagline */}
          <Panel index={4} label="Tagline" dark className="bg-surface">
            <p className="text-center text-[40px] leading-[1.1] tracking-[-1px] text-ink">
              Every driver,
              <br />
              <span className="text-accent">one lane.</span>
            </p>
          </Panel>

          {/* 5. Color */}
          <Panel index={5} label="Color" className="items-stretch">
            <div className="grid w-full grid-cols-3 gap-3">
              {SWATCHES.map((s) => (
                <div key={s.name} className="flex flex-col gap-1.5">
                  <div className="aspect-square rounded-control border border-hairline" style={{ background: `var(${s.token})` }} />
                  <span className="text-caption text-ink">{s.name}</span>
                  <span className="font-mono text-[11px] text-muted">{s.hex}</span>
                </div>
              ))}
            </div>
          </Panel>

          {/* 6. Type */}
          <Panel index={6} label="Type">
            <div className="flex w-full flex-col gap-4">
              <span className="text-[88px] leading-none tracking-[-3px] text-ink">Aa</span>
              <div className="flex flex-col gap-1">
                <span className="text-section text-ink">Inter 400, tight tracking</span>
                <span className="text-reading">17 / 1.47 reading body, calm and legible.</span>
              </div>
              <span className="font-mono text-dense text-ink">JetBrains Mono · (312) 555-0101</span>
            </div>
          </Panel>

          {/* 7. Physical: recruiter badge */}
          <Panel index={7} label="Badge" dark className="bg-surface">
            <div className="flex flex-col items-center">
              <div className="h-14 w-3 rounded-b-sm bg-accent" aria-hidden="true" />
              <div data-theme="light" className="flex w-48 flex-col gap-5 rounded-card border border-hairline bg-canvas p-5 text-body">
                <div className="mx-auto h-1.5 w-10 rounded-full bg-surface-strong" aria-hidden="true" />
                <LogoSymbol className="size-10" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-card-title text-ink">Rita Recruiter</span>
                  <span className="text-caption">Driver recruiting</span>
                </div>
                <div className="flex items-center justify-between border-t border-hairline pt-3">
                  <span className="font-mono text-[11px] text-muted">ID 0142</span>
                  <span className="text-[11px] text-muted">Every driver, one lane.</span>
                </div>
              </div>
            </div>
          </Panel>

          {/* 8. Image direction */}
          <Panel index={8} label="Image direction">
            <HighwayLines />
          </Panel>

          {/* 9. System details */}
          <Panel index={9} label="System" className="items-stretch">
            <div className="flex w-full flex-col gap-4">
              <div className="flex flex-wrap gap-1.5">
                {PILLS.map(([label, color]) => (
                  <StatusPill key={label} color={color}>
                    {label}
                  </StatusPill>
                ))}
              </div>
              <div className="flex h-10 items-center gap-2 rounded-control border border-hairline-strong bg-surface-soft px-3 text-dense text-muted">
                <Search className="size-4" strokeWidth={1.5} /> Name, phone or email
              </div>
              <div className="flex gap-2">
                <span className="inline-flex h-10 items-center rounded-full bg-accent px-5 text-dense font-medium text-accent-ink">
                  Choose screenshots
                </span>
                <span className="inline-flex h-10 items-center rounded-control border border-hairline-strong bg-surface px-4 text-dense text-ink">
                  Cancel
                </span>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
