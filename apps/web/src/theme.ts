export type ThemePalette = {
  bg: string;
  surface: string;
  lavender: string;
  lavenderDeep: string;
  logan: string;
  loganDeep: string;
  loganDark: string;
  pink: string;
  pinkDeep: string;
  text: string;
  textMid: string;
  textMuted: string;
  greenDot: string;
  green: string;
  greenDeep: string;
  error: string;
};

export const themeLight: ThemePalette = {
  bg: '#F5F3FA',
  surface: 'rgba(255,255,255,0.96)',
  lavender: '#DFDDF2',
  lavenderDeep: '#C9C5E8',
  logan: '#ABA1C6',
  loganDeep: '#7B6FA8',
  loganDark: '#4A4070',
  pink: '#FADCE4',
  pinkDeep: '#F2B8CB',
  text: '#1E1A2E',
  textMid: '#6B6480',
  textMuted: '#A89FC0',
  greenDot: '#72B97A',
  green: '#D4EDDA',
  greenDeep: '#4A9E54',
  error: '#C0506A',
};

export const themeDark: ThemePalette = {
  bg: '#1E1A2E',
  surface: 'rgba(42,37,53,0.96)',
  lavender: '#3D3850',
  lavenderDeep: '#4A4070',
  logan: '#6B6480',
  loganDeep: '#7B6FA8',
  loganDark: '#ABA1C6',
  pink: '#4A3840',
  pinkDeep: '#6B4A55',
  text: '#F5F3FA',
  textMid: '#C9C5E8',
  textMuted: '#A89FC0',
  greenDot: '#72B97A',
  green: '#2D4A30',
  greenDeep: '#4A9E54',
  error: '#E87890',
};

/** @deprecated Use useTheme() from ThemeContext for light/dark support. Falls back to light. */
export const theme = themeLight;

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function ideaEmoji(idea: { tags?: string[]; title?: string } | null): string {
  if (!idea) return '◌';
  const t = ((idea.tags || []).join(' ') + ' ' + (idea.title || '')).toLowerCase();
  if (/ramen|sushi|food|dinner|lunch|eat|restaurant|pizza|taco/.test(t)) return '🍜';
  if (/museum|gallery|art|culture/.test(t)) return '🏛';
  if (/climb|boulder|gym|fitness|hike|run/.test(t)) return '🧗';
  if (/rooftop|bar|cocktail|drink/.test(t)) return '🍸';
  if (/movie|film|cinema/.test(t)) return '🎬';
  if (/concert|music|show/.test(t)) return '🎶';
  if (/beach|outdoor|park/.test(t)) return '🌿';
  return '◌';
}
