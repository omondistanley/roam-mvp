// ── Users ──────────────────────────────────────────────────────────────────
export interface LiveUser {
  id: string;
  firebase_uid: string;
  username: string;
  email: string | null;
  display_name: string;
  photo_url: string | null;
  expo_push_token: string | null;
  is_onboarded: boolean;
  city: string | null;
  interests: string[];
  created_at: string;
}

// ── AI data ────────────────────────────────────────────────────────────────
export interface LiveMLExtraction {
  id: string;
  idea_id: string;
  activity_type: string | null;
  effort_level: string | null;
  context: string | null;
  constraints: Record<string, unknown>;
  location_suggestion: {
    name: string | null;
    address: string | null;
    lat: number | null;
    lng: number | null;
    place_id: string | null;
  } | null;
  suggested_tags: string[];
  confidence: Record<string, number>;
  model_name: string;
  created_at: string;
}

// ── Suggested slot ─────────────────────────────────────────────────────────
export interface LiveSlot {
  datetime: string;
  score: number;
  icon: string;
  note: string;
  calendar_link?: string;
}

// ── Ideas ──────────────────────────────────────────────────────────────────
export interface LiveIdea {
  id: string;
  owner_id: string;
  title: string;
  notes: string | null;
  location_name: string | null;
  lat: number | null;
  lng: number | null;
  place_id: string | null;
  tags: string[];
  plan_type: string;
  estimated_minutes: number | null;
  suggested_times: LiveSlot[];
  confirmed_datetime: string | null;
  invitees: Array<{ identifier: string }>;
  calendar_event_id: string | null;
  calendar_link: string | null;
  bucket_id: string | null;
  status: 'saved' | 'planned' | 'done' | 'cancelled';
  rating: number | null;
  reel_url: string | null;
  slug: string;
  ai_enriched: boolean;
  created_at: string;
  ai_data: LiveMLExtraction | null;
  shares?: LiveInvite[];
}

// ── Invites ────────────────────────────────────────────────────────────────
export interface LiveInvite {
  id: string;
  idea_id: string;
  user_id: string | null;
  role: 'organizer' | 'collaborator' | 'viewer';
  rsvp_status: 'pending' | 'accepted' | 'declined' | 'unknown';
  task: string | null;
  user?: { id: string; username: string; display_name: string; photo_url: string | null } | null;
  guest_display_name?: string | null;
  guest_email?: string | null;
  created_at: string;
}

// ── Buckets ────────────────────────────────────────────────────────────────
export interface LiveBucket {
  id: string;
  owner_id: string;
  name: string;
  emoji: string;
  sort_order: number;
}

// ── Notifications ──────────────────────────────────────────────────────────
export interface LiveNotification {
  id: string;
  user_id: string;
  type: 'task' | 'accepted' | 'declined';
  idea_id: string | null;
  text: string;
  read: boolean;
  created_at: string;
}

// ── Scheduling ─────────────────────────────────────────────────────────────
export interface LiveScheduleResponse {
  slots: LiveSlot[];
}

export interface LiveBookResponse {
  success: boolean;
  calendar_event_id: string | null;
  add_to_cal_link: string | null;
}

// ── Ingest ─────────────────────────────────────────────────────────────────
export interface LiveIngestJob {
  id: string;
  owner_id: string;
  platform: string;
  reel_url: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  error: string | null;
  idea_id: string | null;
  created_at: string;
}

// ── Join (public) ──────────────────────────────────────────────────────────
export interface LiveInviteeJoinItem {
  display_name: string;
  username: string | null;
  rsvp_status: string;
  task: string | null;
}

export interface LiveJoinView {
  slug: string;
  title: string;
  plan_datetime: string | null;
  location_name: string | null;
  lat: number | null;
  lng: number | null;
  organizer_username: string;
  organizer_display_name: string;
  attendees: Array<{ display_name: string; photo_url: string | null }>;
  invitees: LiveInviteeJoinItem[];
  task_for_viewer: string | null;
  calendar_link: string | null;
  suggested_times: LiveSlot[];
  tags: string[];
  estimated_minutes: number | null;
}

export interface LiveRSVPResponse {
  success: boolean;
  message: string;
  add_to_cal_link: string | null;
}

// ── Command ────────────────────────────────────────────────────────────────
export interface LiveCommandResponse {
  action: string;
  params: Record<string, unknown>;
  updated_idea: LiveIdea | null;
  message: string;
}
