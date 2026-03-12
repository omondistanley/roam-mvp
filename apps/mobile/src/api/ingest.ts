import { api } from './client';
import type { IngestJob } from '@roam/types';

export interface IngestReelBody {
  reel_url: string;
}

export const ingestApi = {
  submitReel: (body: IngestReelBody) =>
    api.post<IngestJob>('/ingest/reel', body),

  getJob: (jobId: string) =>
    api.get<IngestJob>(`/ingest/jobs/${jobId}`),

  listJobs: () =>
    api.get<IngestJob[]>('/ingest/jobs'),
};
