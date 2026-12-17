"use client";

import { useActionState } from "react";
import { acceptInvite } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { PasswordInput } from "./password-input";
import { FormMessage } from "./form-message";

export function AcceptInviteForm({ token, email }: { token: string; email: string }) {
  const [state, action, pending] = useActionState(acceptInvite, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="token" value={token} />
      <Field label="Email" htmlFor="email">
        <Input id="email" value={email} readOnly disabled autoComplete="username" />
      </Field>
      <Field label="Your name" htmlFor="fullName" error={errors?.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          required
          maxLength={120}
          aria-invalid={Boolean(errors?.fullName)}
        />
      </Field>
      <Field
        label="Password"
        htmlFor="password"
        error={errors?.password}
        hint="At least 8 characters, with a letter and a number."
      >
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          required
          aria-invalid={Boolean(errors?.password)}
        />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" variant="primary" size="lg" disabled={pending} className="mt-2">
        {pending ? "Creating your account…" : "Join the team"}
      </Button>
    </form>
  );
}
