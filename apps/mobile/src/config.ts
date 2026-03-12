export const AUTH_ENABLED = process.env.EXPO_PUBLIC_AUTH_ENABLED !== 'false';
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';

let _firebaseConfig: Record<string, string> = {};
try {
  _firebaseConfig = JSON.parse(process.env.EXPO_PUBLIC_FIREBASE_CONFIG ?? '{}');
} catch {
  // not configured yet
}
export const FIREBASE_CONFIG = _firebaseConfig;
