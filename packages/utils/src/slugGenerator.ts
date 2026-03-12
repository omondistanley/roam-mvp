const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];

function randomChars(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function toKebab(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 30);
}

/**
 * Generate a web-invite slug.
 * Format: {plan-name-kebab}-{mon}{dd}-{4char-random}
 * Example: ramen-bar-crawl-mar14-k9x2
 */
export function generateSlug(title: string, date?: Date): string {
  const d = date ?? new Date();
  const mon = MONTHS[d.getMonth()];
  const dd = String(d.getDate()).padStart(2, '0');
  const kebab = toKebab(title) || 'plan';
  const rand = randomChars(4);
  return `${kebab}-${mon}${dd}-${rand}`;
}
