import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Set a new password" };

async function ResetBody({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token.length < 10) {
    return (
      <p className="text-reading text-body">
        This reset link is incomplete. Ask your admin to create a new one.
      </p>
    );
  }
  return <ResetPasswordForm tokenHash={token} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <AuthCard title="Set a new password">
      <Suspense fallback={null}>
        <ResetBody searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
