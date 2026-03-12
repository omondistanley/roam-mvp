import { create } from 'zustand';
import type { User, Session } from '@roam/types';

interface AuthState {
  session: Session | null;
  isLoading: boolean;
  setSession: (session: Session | null) => void;
  setLoading: (loading: boolean) => void;
  clearSession: () => void;
  updateUser: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isLoading: true,
  setSession: (session) => set({ session }),
  setLoading: (isLoading) => set({ isLoading }),
  clearSession: () => set({ session: null }),
  updateUser: (updates) =>
    set((state) =>
      state.session
        ? { session: { ...state.session, user: { ...state.session.user, ...updates } } }
        : state
    ),
}));
