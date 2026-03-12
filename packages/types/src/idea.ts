export type PlanType = 'solo' | 'friends' | 'date';
export type IdeaStatus = 'saved' | 'planned' | 'done' | 'cancelled';
export type ShareRole = 'organizer' | 'collaborator' | 'viewer';
export type RSVPStatus = 'pending' | 'accepted' | 'declined' | 'unknown';
export type IngestStatus = 'queued' | 'processing' | 'done' | 'failed';
export type IngestPlatform = 'tiktok' | 'instagram';

export interface ScheduleSlot {
  datetime: string; // ISO 8601
  score: number;
  icon: string;
  note: string;
}

export interface InviteeRecord {
  identifier: string; // @username | email | phone
  task?: string;
}

export interface MLExtraction {
  id: string;
  idea_id: string;
  activity_type: string;
  effort_level: string;
  context: string;
  constraints: Record<string, unknown>;
  location_suggestion: Record<string, unknown> | null;
  suggested_tags: string[];
  confidence: Record<string, number>;
  raw_model_output: Record<string, unknown>;
  model_name: string;
  created_at: string;
}

export interface Idea {
  id: string;
  owner_id: string;
  title: string;
  notes: string | null;
  location_name: string | null;
  lat: number | null;
  lng: number | null;
  place_id: string | null;
  tags: string[];
  plan_type: PlanType;
  estimated_minutes: number | null;
  suggested_times: ScheduleSlot[];
  invitees: InviteeRecord[];
  calendar_event_id: string | null;
  bucket_id: string | null;
  status: IdeaStatus;
  rating: number | null;
  reel_url: string | null;
  slug: string;
  ai_enriched: boolean;
  created_at: string;
  // Joined fields
  ai_data?: MLExtraction | null;
  shares?: IdeaShare[];
}

export interface IdeaCreate {
  title?: string;
  raw_text?: string;
  plan_type?: PlanType;
  reel_url?: string;
  notes?: string;
  bucket_id?: string;
}

export interface IdeaShare {
  id: string;
  idea_id: string;
  user_id: string;
  role: ShareRole;
  rsvp_status: RSVPStatus;
  task: string | null;
  created_at: string;
  // Joined
  user?: import('./user').User;
}

export interface IngestJob {
  id: string;
  owner_id: string;
  platform: IngestPlatform;
  reel_url: string;
  status: IngestStatus;
  error: string | null;
  idea_id: string | null;
  created_at: string;
}

export interface Bucket {
  id: string;
  owner_id: string;
  name: string;
  emoji: string;
  sort_order: number;
  created_at: string;
}
