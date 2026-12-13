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

export const LIVE_TAG = 'In diretta';

export function isLiveTagLabel(label: string | null | undefined): boolean {
  return stripHashPrefix(label).toLowerCase() === 'in diretta';
}

export function hasLiveTag(tags: readonly (string | null | undefined)[] | undefined): boolean {
  if (!tags || tags.length === 0) return false;
  return tags.some((tag) => isLiveTagLabel(tag));
}

export function isArticleLive(
  article: { isLive?: boolean; tags?: readonly string[] } | null | undefined
): boolean {
  if (!article) return false;
  return Boolean(article.isLive) || hasLiveTag(article.tags);
}

export function withLiveTag(tags: readonly string[]): string[] {
  const cleaned = sanitizeTagList(tags);
  if (hasLiveTag(cleaned)) return cleaned;
  return [LIVE_TAG, ...cleaned];
}

export function withoutLiveTag(tags: readonly string[]): string[] {
  return sanitizeTagList(tags).filter((tag) => !isLiveTagLabel(tag));
}

