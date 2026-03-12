export interface User {
  id: string;
  firebase_uid: string;
  username: string;
  email: string | null;
  display_name: string;
  photo_url: string | null;
  expo_push_token: string | null;
  is_onboarded: boolean;
  city: string | null;
  created_at: string;
}

export interface Session {
  user: User;
  firebase_token: string;
}

export interface UserUpdate {
  display_name?: string;
  username?: string;
  expo_push_token?: string;
  city?: string;
  photo_url?: string;
}
