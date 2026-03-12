/**
 * Format a date string for display in the app.
 * e.g. "Saturday, Mar 14 at 7:00 PM"
 */
export function formatPlanDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format a date as relative time (e.g. "in 2 days", "3 hours ago")
 */
export function formatRelativeTime(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = then - now;
  const diffSec = Math.round(diffMs / 1000);
  const diffMin = Math.round(diffSec / 60);
  const diffHr = Math.round(diffMin / 60);
  const diffDay = Math.round(diffHr / 24);

  if (Math.abs(diffDay) >= 1) return diffDay > 0 ? `in ${diffDay}d` : `${Math.abs(diffDay)}d ago`;
  if (Math.abs(diffHr) >= 1) return diffHr > 0 ? `in ${diffHr}h` : `${Math.abs(diffHr)}h ago`;
  if (Math.abs(diffMin) >= 1) return diffMin > 0 ? `in ${diffMin}m` : `${Math.abs(diffMin)}m ago`;
  return 'just now';
}

/**
 * Returns ISO 8601 string for a Google Calendar event add link.
 */
export function toGCalDatetime(isoString: string): string {
  return isoString.replace(/[-:]/g, '').split('.')[0] + 'Z';
}

/**
 * Build a Google Calendar "Add to Calendar" deep link URL.
 */
export function buildGCalLink(params: {
  title: string;
  startIso: string;
  endIso: string;
  location?: string;
  details?: string;
}): string {
  const base = 'https://calendar.google.com/calendar/render?action=TEMPLATE';
  const p = new URLSearchParams({
    text: params.title,
    dates: `${toGCalDatetime(params.startIso)}/${toGCalDatetime(params.endIso)}`,
    ...(params.location ? { location: params.location } : {}),
    ...(params.details ? { details: params.details } : {}),
  });
  return `${base}&${p.toString()}`;
}
