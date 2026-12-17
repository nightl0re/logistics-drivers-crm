import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageMember } from "@/lib/auth/session";
import { listDrivers } from "@/lib/drivers/queries";
import { todayIn } from "@/lib/dates";
import { DriverList } from "@/components/drivers/driver-list";

export const metadata: Metadata = { title: "Drivers" };

async function DriversContent({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [member, { q }] = await Promise.all([requirePageMember(), searchParams]);
  const { rows, count, term, pageSize } = await listDrivers(member, typeof q === "string" ? q : undefined);
  const today = todayIn(member.timezone);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-page-title">Drivers</h1>
          <p className="text-caption text-muted">
            {term ? (
              <>
                {rows.length === 0 ? "No drivers match" : `${count.toLocaleString("en-US")} match`}{" "}
                <span className="font-mono text-body">“{q}”</span>
              </>
            ) : (
              <>
                <span className="font-mono">{count.toLocaleString("en-US")}</span> drivers in the base
                {count > pageSize ? ` · showing the newest ${pageSize}` : ""}
              </>
            )}
          </p>
        </div>
      </header>

      {rows.length === 0 ? (
        <div className="rounded-card border border-dashed border-hairline-strong bg-surface px-6 py-16 text-center">
          <p className="mx-auto max-w-md text-reading text-body">
            {term
              ? "Try a shorter part of the name, the last digits of the phone, or part of the email."
              : "No drivers yet. Import a screenshot of new leads to get started."}
          </p>
        </div>
      ) : (
        <DriverList rows={rows} today={today} timezone={member.timezone} />
      )}
    </div>
  );
}

export default function DriversPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense
      fallback={<div className="h-96 rounded-card border border-hairline bg-surface" aria-busy="true" />}
    >
      <DriversContent searchParams={searchParams} />
    </Suspense>
  );
}
