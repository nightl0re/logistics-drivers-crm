import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const signInSchema = z.object({
  email: z.email("Enter a valid email.").max(254),
  password: z.string().min(1, "Enter your password.").max(72),
  next: z.string().max(500).optional(),
});

export const acceptInviteSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/, "This invite link is not valid."),
  fullName: z.string().trim().min(1, "Enter your name.").max(120),
  password: passwordSchema,
});

export const resetPasswordSchema = z.object({
  tokenHash: z.string().min(10).max(200),
  password: passwordSchema,
});
