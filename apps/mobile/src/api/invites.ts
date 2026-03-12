import { api } from './client';
import type { IdeaShare } from '@roam/types';

export interface InviteBody {
  invitees: Array<{ username?: string; phone?: string; email?: string }>;
}

export interface RSVPBody {
  rsvp_status: 'accepted' | 'declined';
}

export interface AssignTaskBody {
  user_id: string;
  task: string;
}

export const invitesApi = {
  send: (ideaId: string, body: InviteBody) =>
    api.post<IdeaShare[]>(`/ideas/${ideaId}/invites`, body),

  rsvp: (ideaId: string, body: RSVPBody) =>
    api.patch<IdeaShare>(`/ideas/${ideaId}/rsvp`, body),

  assignTask: (ideaId: string, body: AssignTaskBody) =>
    api.patch<IdeaShare>(`/ideas/${ideaId}/task`, body),

  remove: (ideaId: string, userId: string) =>
    api.delete(`/ideas/${ideaId}/invites/${userId}`),
};
