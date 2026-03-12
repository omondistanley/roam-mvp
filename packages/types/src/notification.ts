export type NotificationType =
  | 'accepted'
  | 'task'
  | 'pending'
  | 'reminder'
  | 'rate_it'
  | 'ingest_done'
  | 'time_changed'
  | 'cancelled'
  | 'removed';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  idea_id: string | null;
  text: string;
  read: boolean;
  created_at: string;
}
