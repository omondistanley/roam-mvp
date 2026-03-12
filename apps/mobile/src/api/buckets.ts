import { api } from './client';
import type { Bucket } from '@roam/types';

export interface CreateBucketBody {
  name: string;
  emoji?: string;
  sort_order?: number;
}

export interface UpdateBucketBody {
  name?: string;
  emoji?: string;
  sort_order?: number;
}

export const bucketsApi = {
  list: () => api.get<Bucket[]>('/buckets'),

  create: (body: CreateBucketBody) => api.post<Bucket>('/buckets', body),

  update: (id: string, body: UpdateBucketBody) =>
    api.patch<Bucket>(`/buckets/${id}`, body),

  delete: (id: string) => api.delete(`/buckets/${id}`),
};
