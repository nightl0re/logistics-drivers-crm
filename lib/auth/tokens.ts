import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** A URL-safe random token (256 bits) and its SHA-256 hash. Only the hash is stored. */
export function newToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeNextPath(value: unknown, fallback = "/drivers") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
