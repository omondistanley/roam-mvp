import { useState, useEffect, useCallback } from 'react';
import { ideasApi, CreateIdeaBody, UpdateIdeaBody } from '../api/ideas';
import type { Idea } from '@roam/types';

export function useIdeas(status?: string) {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ideasApi.list(status);
      setIdeas(data);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const createIdea = useCallback(async (body: CreateIdeaBody): Promise<Idea> => {
    const idea = await ideasApi.create(body);
    setIdeas((prev) => [idea, ...prev]);
    return idea;
  }, []);

  const updateIdea = useCallback(async (id: string, body: UpdateIdeaBody): Promise<Idea> => {
    const updated = await ideasApi.update(id, body);
    setIdeas((prev) => prev.map((i) => (i.id === id ? updated : i)));
    return updated;
  }, []);

  const deleteIdea = useCallback(async (id: string) => {
    await ideasApi.delete(id);
    setIdeas((prev) => prev.filter((i) => i.id !== id));
  }, []);

  return { ideas, isLoading, error, refresh: load, createIdea, updateIdea, deleteIdea };
}

export function useIdea(id: string) {
  const [idea, setIdea] = useState<Idea | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ideasApi.get(id);
      setIdea(data);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(async (body: UpdateIdeaBody): Promise<Idea> => {
    const updated = await ideasApi.update(id, body);
    setIdea(updated);
    return updated;
  }, [id]);

  return { idea, isLoading, error, refresh: load, update };
}
