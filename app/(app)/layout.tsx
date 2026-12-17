import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { SideRail, BottomBar } from "@/components/shell/side-rail";
import { GlobalSearch } from "@/components/shell/global-search";
import { UserMenu } from "@/components/shell/user-menu";
import { requirePageMember } from "@/lib/auth/session";

async function TopBarAccount() {
  const member = await requirePageMember();
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-caption text-muted lg:inline">{member.workspaceName}</span>
      <UserMenu name={member.fullName} email={member.email} role={member.role} />
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="frosted sticky top-0 z-30 h-14 border-b border-hairline">
        <div className="mx-auto flex h-full max-w-[1440px] items-center gap-4 px-4 md:px-6">
          <Link href="/drivers" className="shrink-0 rounded-control" aria-label="Driver CRM home">
            <Logo />
          </Link>
          <div className="flex flex-1 justify-center">
            <GlobalSearch />
          </div>
          <Suspense fallback={<div className="size-9 rounded-full bg-surface-strong" />}>
            <TopBarAccount />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px]">
        <SideRail />
        <main id="main" className="min-w-0 flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-10">
          {children}
        </main>
      </div>
      <BottomBar />
    </div>
  );
}
