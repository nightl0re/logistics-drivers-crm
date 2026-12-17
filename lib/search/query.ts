/**
 * Turns what a recruiter typed into a search term for drivers.search_text.
 * Phone-like input ("(312) 555-01") is reduced to digits so it matches the
 * stored digits; everything else is lowercased and trimmed. Returns null for
 * empty input.
 */
export function normalizeSearch(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim().slice(0, 100);
  if (!trimmed) return null;
  if (/^[\d\s()+.\-]+$/.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    return digits.length > 0 ? digits : null;
  }
  return trimmed.toLowerCase().replace(/\s+/g, " ");
}

/** Escapes LIKE wildcards so user input is matched literally. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}
