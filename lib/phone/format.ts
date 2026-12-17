/** "+13125550101" → "(312) 555-0101". Anything else is returned unchanged. */
export function formatUsPhone(e164: string | null | undefined): string {
  if (!e164) return "";
  const match = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : e164;
}
