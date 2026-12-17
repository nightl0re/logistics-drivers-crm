"use client";

import { DropdownMenu } from "radix-ui";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth/actions";

const ROLE_LABEL = { owner: "Owner", admin: "Admin", recruiter: "Recruiter" } as const;

export function UserMenu({
  name,
  email,
  role,
}: {
  name: string;
  email: string;
  role: keyof typeof ROLE_LABEL;
}) {
  const initials =
    (name || email)
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="pressable flex size-9 items-center justify-center rounded-full border border-hairline-strong bg-surface text-caption font-semibold text-ink"
        aria-label="Account menu"
      >
        {initials}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-60 rounded-card border border-hairline bg-surface p-1.5 shadow-float"
        >
          <div className="flex flex-col gap-0.5 px-2.5 py-2">
            <span className="text-dense text-ink">{name || email}</span>
            <span className="text-caption text-muted">
              {email} · {ROLE_LABEL[role]}
            </span>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-hairline" />
          <form action={signOut}>
            <DropdownMenu.Item asChild>
              <button
                type="submit"
                className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-control px-2.5 text-dense text-body outline-none data-[highlighted]:bg-surface-strong data-[highlighted]:text-ink"
              >
                <LogOut className="size-4" strokeWidth={1.5} />
                Sign out
              </button>
            </DropdownMenu.Item>
          </form>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
