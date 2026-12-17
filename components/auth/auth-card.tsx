import { Logo } from "@/components/brand/logo";

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-16">
      <div className="flex w-full max-w-sm flex-col gap-8">
        <Logo />
        <div className="rounded-card border border-hairline bg-surface p-6 md:p-8">
          <h1 className="mb-6 text-section">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
