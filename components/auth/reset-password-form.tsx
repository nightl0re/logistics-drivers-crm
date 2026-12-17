"use client";

import { useActionState } from "react";
import { resetPassword } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { PasswordInput } from "./password-input";
import { FormMessage } from "./form-message";

export function ResetPasswordForm({ tokenHash }: { tokenHash: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="tokenHash" value={tokenHash} />
      <Field
        label="New password"
        htmlFor="password"
        error={errors?.password}
        hint="At least 8 characters, with a letter and a number."
      >
        <PasswordInput id="password" name="password" autoComplete="new-password" required />
      </Field>
      <FormMessage state={state} />
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Save password and sign in"}
      </Button>
    </form>
  );
}
