export interface ScheduleSlot {
  datetime: string;
  score: number;
  icon: string;
  note: string;
}

export interface ScheduleRequest {
  idea_id: string;
  preference: 'weekend' | 'weekday' | 'any';
  duration_minutes: number;
}

export interface ScheduleBookRequest {
  idea_id: string;
  datetime: string;
  add_to_calendar?: boolean;
}
