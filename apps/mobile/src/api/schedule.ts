import { api } from './client';
import type { ScheduleSlot } from '@roam/types';

export interface ConfirmSlotBody {
  datetime: string;
}

export interface ConfirmSlotResponse {
  calendar_event_id: string | null;
  add_to_cal_link?: string | null;
}

export const scheduleApi = {
  getSlots: (ideaId: string) =>
    api.get<ScheduleSlot[]>(`/ideas/${ideaId}/schedule/slots`),

  confirm: (ideaId: string, body: ConfirmSlotBody) =>
    api.post<ConfirmSlotResponse>(`/ideas/${ideaId}/schedule/confirm`, body),
};
