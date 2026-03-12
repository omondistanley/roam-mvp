/**
 * Normalise and deduplicate tags.
 * Lowercases, strips leading #, trims whitespace, removes empty.
 */
export function normaliseTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const tag of tags) {
    const normalised = tag.toLowerCase().replace(/^#/, '').trim();
    if (normalised && !seen.has(normalised)) {
      seen.add(normalised);
      result.push(normalised);
    }
  }
  return result;
}
