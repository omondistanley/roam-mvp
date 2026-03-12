import { api } from './client';
import type { Idea, IdeaShare } from '@roam/types';

export interface CreateIdeaBody {
  raw_text: string;
  bucket_id?: string;
}

export interface UpdateIdeaBody {
  title?: string;
  notes?: string;
  location_name?: string;
  lat?: number;
  lng?: number;
  place_id?: string;
  tags?: string[];
  plan_type?: string;
  estimated_minutes?: number;
  bucket_id?: string | null;
  status?: string;
  rating?: number;
}

export const ideasApi = {
  list: (status?: string) => {
    const qs = status ? `?status=${status}` : '';
    return api.get<Idea[]>(`/ideas${qs}`);
  },

  get: (id: string) => api.get<Idea>(`/ideas/${id}`),

  create: (body: CreateIdeaBody) => api.post<Idea>('/ideas', body),

  update: (id: string, body: UpdateIdeaBody) =>
    api.patch<Idea>(`/ideas/${id}`, body),

  delete: (id: string) => api.delete(`/ideas/${id}`),

  getShares: (id: string) => api.get<IdeaShare[]>(`/ideas/${id}/shares`),
};
