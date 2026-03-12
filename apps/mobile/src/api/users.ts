import { api } from './client';
import type { User, UserUpdate } from '@roam/types';

export const usersApi = {
  me: () => api.get<User>('/users/me'),

  update: (body: UserUpdate) => api.patch<User>('/users/me', body),

  getByUsername: (username: string) =>
    api.get<User>(`/users/by-username/${encodeURIComponent(username)}`),
};
