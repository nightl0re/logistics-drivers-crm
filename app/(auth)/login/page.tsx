import type { Metadata } from "next";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { SignInForm } from "@/components/auth/sign-in-form";
import { ProductPreview } from "@/components/auth/product-preview";

export const metadata: Metadata = { title: "Sign in" };

async function SignInWithNext({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignInForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main>
      {/* Light hero tile */}
      <section className="px-6 py-20 md:py-28">
        <div className="mx-auto grid max-w-5xl items-center gap-16 md:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-6">
            <Logo />
            <h1 className="text-[40px] leading-[1.1] tracking-[-1px] md:text-hero">
              Every driver,
              <br />
              one lane.
            </h1>
            <p className="max-w-md text-reading text-body">
              Drop a screenshot of new leads. Driver CRM reads it, catches anyone already in the
              base, and puts the rest into one shared pipeline.
            </p>
          </div>
          <div className="rounded-card border border-hairline bg-surface p-6 md:p-8">
            <h2 className="mb-6 text-section">Sign in</h2>
            <Suspense fallback={<SignInForm />}>
              <SignInWithNext searchParams={searchParams} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Dark product tile */}
      <section className="bg-surface px-6 py-20" data-theme="dark">
        <div className="mx-auto flex max-w-5xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <p className="text-label text-muted">The drivers table</p>
            <h2 className="text-section text-ink">Who&apos;s new, who called back, who&apos;s next.</h2>
          </div>
          <ProductPreview />
        </div>
      </section>

      {/* Parchment footer */}
      <footer className="border-t border-hairline px-6 py-10">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 text-caption text-muted">
          <span>Driver CRM · internal tool for the recruiting team</span>
          <span>2131 Transportation · AKM · C&amp;D Small</span>
        </div>
      </footer>
    </main>
  );
}
