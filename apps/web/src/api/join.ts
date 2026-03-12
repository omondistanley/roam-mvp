const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export interface AttendeePreview {
  display_name: string;
  photo_url: string | null;
}

export interface InviteeJoinItem {
  display_name: string;
  username: string | null;
  rsvp_status: string;
  task: string | null;
}

export interface SuggestedSlot {
  datetime: string;
  score: number;
  icon: string;
  note: string;
  calendar_link?: string;
}

export interface JoinPageData {
  slug: string;
  title: string;
  plan_datetime: string | null;
  location_name: string | null;
  lat: number | null;
  lng: number | null;
  organizer_username: string;
  organizer_display_name: string;
  attendees: AttendeePreview[];
  invitees: InviteeJoinItem[];
  task_for_viewer: string | null;
  calendar_link: string | null;
  suggested_times: SuggestedSlot[];
  tags: string[];
  estimated_minutes: number | null;
}

export interface RSVPRequest {
  response: 'yes' | 'no';
  name?: string;
  email?: string;
  phone?: string;
  invite_token?: string;
}

export interface RSVPResponse {
  success: boolean;
  message: string;
  add_to_cal_link: string | null;
}

export async function fetchJoinPage(slug: string, token?: string | null): Promise<JoinPageData> {
  const url = token
    ? `${API_BASE}/join/${slug}?token=${encodeURIComponent(token)}`
    : `${API_BASE}/join/${slug}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export async function submitRSVP(slug: string, body: RSVPRequest): Promise<RSVPResponse> {
  const res = await fetch(`${API_BASE}/join/${slug}/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}
