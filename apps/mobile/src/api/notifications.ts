import { api } from './client';
import type { Notification } from '@roam/types';

export const notificationsApi = {
  list: () => api.get<Notification[]>('/notifications'),

  markRead: (id: string) => api.patch<Notification>(`/notifications/${id}/read`, {}),

  markAllRead: () => api.post<void>('/notifications/read-all'),
};
