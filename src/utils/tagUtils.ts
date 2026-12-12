/**
 * Removes any leading '#' characters and trims whitespace from a tag or location label.
 */
export function stripHashPrefix(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^#+/, '').trim();
}

/**
 * Deduplicates and sanitizes a list of tag or location labels (stripping leading '#').
 */
export function sanitizeTagList(items: readonly (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const clean = stripHashPrefix(item);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }

  return result;
}
