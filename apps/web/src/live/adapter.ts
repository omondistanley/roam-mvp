import { http } from './apiClient';
import type {
  LiveUser,
  LiveIdea,
  LiveInvite,
  LiveBucket,
  LiveNotification,
  LiveScheduleResponse,
  LiveBookResponse,
  LiveIngestJob,
  LiveJoinView,
  LiveRSVPResponse,
  LiveCommandResponse,
} from './types';

// ── Auth helpers ───────────────────────────────────────────────────────────
const auth = {
  /** Dev mode: no token needed — backend stub auto-creates user */
  isDevMode: () => (import.meta.env.VITE_AUTH_ENABLED ?? 'false') === 'false',

  storeToken: (token: string) => localStorage.setItem('roam_firebase_token', token),
  clearToken: () => localStorage.removeItem('roam_firebase_token'),
  getToken: () => localStorage.getItem('roam_firebase_token'),

  /** Default collaborator stored locally (onboarding step 3) */
  setDefaultCollaborator: (handle: string) =>
    localStorage.setItem('roam_default_collaborator', handle),
  getDefaultCollaborator: () =>
    localStorage.getItem('roam_default_collaborator') ?? '',
  clearDefaultCollaborator: () =>
    localStorage.removeItem('roam_default_collaborator'),
};

// ── Users ──────────────────────────────────────────────────────────────────
const users = {
  me: () => http.get<LiveUser>('/users/me'),

  stats: () =>
    http.get<{ ideas_count: number; plans_count: number }>('/users/me/stats'),

  update: (body: Partial<{
    display_name: string;
    username: string;
    city: string;
    photo_url: string;
    is_onboarded: boolean;
    expo_push_token: string;
    interests: string[];
  }>) => http.patch<LiveUser>('/users/me', body),

  checkUsername: (username: string) =>
    http.get<{ available: boolean }>(`/users/check?username=${encodeURIComponent(username)}`),

  search: (q: string) =>
    http.get<LiveUser[]>(`/users/search?q=${encodeURIComponent(q)}`),
};

// ── Ideas ──────────────────────────────────────────────────────────────────
const ideas = {
  list: (status?: string) =>
    status
      ? http.get<LiveIdea[]>(`/ideas?status=${encodeURIComponent(status)}`)
      : http.get<LiveIdea[]>('/ideas'),

  get: (id: string) => http.get<LiveIdea>(`/ideas/${id}`),

  create: async (body: {
    raw_text?: string;
    title?: string;
    plan_type?: string;
    notes?: string;
    bucket_id?: string;
  }): Promise<LiveIdea> => {
    const idea = await http.post<LiveIdea>('/ideas', body);
    // Auto-invite default collaborator if set
    const collab = auth.getDefaultCollaborator();
    if (collab && idea.id) {
      try {
        await invites.create(idea.id, { identifier: collab, role: 'collaborator' });
      } catch {
        // non-fatal
      }
    }
    return idea;
  },

  update: (id: string, body: Partial<{
    title: string;
    notes: string;
    plan_type: string;
    status: string;
    rating: number;
    confirmed_datetime: string;
    bucket_id: string;
    suggested_times: unknown[];
    invitees: unknown[];
    location_name: string;
    lat: number;
    lng: number;
    place_id: string;
    tags: string[];
  }>) => http.patch<LiveIdea>(`/ideas/${id}`, body),

  delete: (id: string) => http.delete(`/ideas/${id}`),

  command: (id: string, text: string) =>
    http.post<LiveCommandResponse>(`/ideas/${id}/command`, { text }),
};

// ── Invites ────────────────────────────────────────────────────────────────
const invites = {
  list: (ideaId: string) =>
    http.get<LiveInvite[]>(`/ideas/${ideaId}/invites`),

  create: (ideaId: string, body: { identifier: string; role?: string; task?: string }) =>
    http.post<LiveInvite>(`/ideas/${ideaId}/invites`, body),

  update: (ideaId: string, invId: string, body: { role?: string; rsvp_status?: string }) =>
    http.patch<LiveInvite>(`/ideas/${ideaId}/invites/${invId}`, body),

  remove: (ideaId: string, invId: string) =>
    http.delete(`/ideas/${ideaId}/invites/${invId}`),
};

// ── Buckets ────────────────────────────────────────────────────────────────
const buckets = {
  list: () => http.get<LiveBucket[]>('/buckets'),

  create: (body: { name: string; emoji: string }) =>
    http.post<LiveBucket>('/buckets', body),

  update: (id: string, body: { name?: string; emoji?: string }) =>
    http.patch<LiveBucket>(`/buckets/${id}`, body),

  delete: (id: string) => http.delete(`/buckets/${id}`),
};

// ── Notifications ──────────────────────────────────────────────────────────
const notifications = {
  list: () => http.get<LiveNotification[]>('/notifications'),

  markRead: (id: string) =>
    http.patch<LiveNotification>(`/notifications/${id}/read`, {}),

  markAllRead: async () => {
    const all = await notifications.list();
    await Promise.all(all.filter((n) => !n.read).map((n) => notifications.markRead(n.id)));
  },
};

// ── Schedule ───────────────────────────────────────────────────────────────
const schedule = {
  getSlots: (ideaId: string, preference: 'any' | 'weekend' | 'weekday' = 'any', durationMinutes = 120) =>
    http.post<LiveScheduleResponse>('/schedule', {
      idea_id: ideaId,
      preference,
      duration_minutes: durationMinutes,
    }),

  book: (ideaId: string, datetime: string, addToCalendar = true) =>
    http.post<LiveBookResponse>('/schedule/book', {
      idea_id: ideaId,
      datetime,
      add_to_calendar: addToCalendar,
    }),
};

// ── Ingest ─────────────────────────────────────────────────────────────────
const ingest = {
  submit: (reelUrl: string) =>
    http.post<LiveIngestJob>('/ingest/reel', { reel_url: reelUrl }),

  getJob: (jobId: string) =>
    http.get<LiveIngestJob>(`/ingest/jobs/${jobId}`),

  /** Poll until terminal status, calling onProgress on each tick */
  poll: (
    jobId: string,
    onProgress: (job: LiveIngestJob) => void,
    intervalMs = 2000,
  ): (() => void) => {
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      try {
        const job = await ingest.getJob(jobId);
        onProgress(job);
        if (job.status !== 'done' && job.status !== 'failed') {
          setTimeout(tick, intervalMs);
        }
      } catch {
        if (!stopped) setTimeout(tick, intervalMs * 2);
      }
    };
    tick();
    return () => { stopped = true; };
  },
};

// ── Join (public — no auth) ────────────────────────────────────────────────
const join = {
  get: (slug: string) => http.get<LiveJoinView>(`/join/${slug}`),

  rsvp: (slug: string, body: { response: 'yes' | 'no'; name?: string; email?: string; phone?: string; invite_token?: string }) =>
    http.post<LiveRSVPResponse>(`/join/${slug}/rsvp`, body),
};

// ── Utilities ──────────────────────────────────────────────────────────────
function formatDatetime(isoStr: string): string {
  try {
    return new Date(isoStr).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return isoStr;
  }
}

function timeAgo(isoStr: string): string {
  try {
    const diff = Date.now() - new Date(isoStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  } catch {
    return '';
  }
}

// ── Exported adapter object (attached to window.__ROAM_LIVE__) ─────────────
export function createLiveAdapter() {
  return {
    auth,
    users,
    ideas,
    invites,
    buckets,
    notifications,
    schedule,
    ingest,
    join,
    utils: { formatDatetime, timeAgo },
  };
}

export type LiveAdapter = ReturnType<typeof createLiveAdapter>;
