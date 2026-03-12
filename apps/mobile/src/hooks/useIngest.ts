import { useState, useEffect, useCallback, useRef } from 'react';
import { ingestApi } from '../api/ingest';
import type { IngestJob } from '@roam/types';

const POLL_INTERVAL_MS = 3000;

export function useIngest() {
  const [jobs, setJobs] = useState<IngestJob[]>([]);
  const [isLoading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const data = await ingestApi.listJobs();
      setJobs(data);
    } catch (e) {
      setError(e as Error);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  // Poll active jobs until all are terminal
  useEffect(() => {
    const hasActive = jobs.some((j) => j.status === 'queued' || j.status === 'processing');
    if (hasActive && !pollingRef.current) {
      pollingRef.current = setInterval(loadJobs, POLL_INTERVAL_MS);
    } else if (!hasActive && pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [jobs, loadJobs]);

  const submitReel = useCallback(async (reelUrl: string): Promise<IngestJob> => {
    setLoading(true);
    setError(null);
    try {
      const job = await ingestApi.submitReel({ reel_url: reelUrl });
      setJobs((prev) => [job, ...prev]);
      return job;
    } catch (e) {
      setError(e as Error);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const activeJobs = jobs.filter((j) => j.status === 'queued' || j.status === 'processing');

  return { jobs, activeJobs, isLoading, error, submitReel, refresh: loadJobs };
}
