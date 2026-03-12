import { useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform, NativeModules } from 'react-native';
import { AUTH_ENABLED } from '../config';
import { useAuthStore } from '../store/authStore';
import type { Session, User } from '@roam/types';

const TOKEN_KEY = 'roam_firebase_token';

const DEV_STUB_SESSION: Session = {
  user: {
    id: 'dev-user-001',
    firebase_uid: 'dev',
    username: '@dev',
    email: 'dev@local.test',
    display_name: 'Dev User',
    photo_url: null,
    expo_push_token: null,
    is_onboarded: true,
    city: null,
    created_at: new Date().toISOString(),
  },
  firebase_token: 'dev-token',
};

async function storeToken(token: string) {
  if (Platform.OS === 'ios' && NativeModules.RoamKeychain) {
    NativeModules.RoamKeychain.setToken(token);
  } else {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  }
}

async function getStoredToken(): Promise<string | null> {
  if (Platform.OS === 'ios' && NativeModules.RoamKeychain) {
    return NativeModules.RoamKeychain.getToken();
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

async function clearStoredToken() {
  if (Platform.OS === 'ios' && NativeModules.RoamKeychain) {
    NativeModules.RoamKeychain.deleteToken();
  } else {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}

export function useAuth() {
  const { session, isLoading, setSession, setLoading, clearSession } = useAuthStore();

  useEffect(() => {
    if (!AUTH_ENABLED) {
      setSession(DEV_STUB_SESSION);
      setLoading(false);
      return;
    }

    // Subscribe to Firebase auth state
    let unsubscribe: (() => void) | undefined;

    const initFirebase = async () => {
      try {
        // Dynamic import to avoid crashing when Firebase is not configured
        const { getAuth, onAuthStateChanged } = await import('firebase/auth');
        const auth = getAuth();

        unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          if (firebaseUser) {
            const token = await firebaseUser.getIdToken();
            await storeToken(token);
            setSession({
              user: {
                id: firebaseUser.uid,
                firebase_uid: firebaseUser.uid,
                username: firebaseUser.displayName ?? `@user_${firebaseUser.uid.slice(0, 6)}`,
                email: firebaseUser.email,
                display_name: firebaseUser.displayName ?? 'Roam User',
                photo_url: firebaseUser.photoURL,
                expo_push_token: null,
                is_onboarded: false,
                city: null,
                created_at: new Date().toISOString(),
              },
              firebase_token: token,
            });
          } else {
            clearSession();
          }
          setLoading(false);
        });
      } catch {
        setLoading(false);
      }
    };

    initFirebase();
    return () => unsubscribe?.();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!AUTH_ENABLED) {
      setSession(DEV_STUB_SESSION);
      return;
    }
    try {
      const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
      const { GoogleAuthProvider, signInWithCredential, getAuth } = await import('firebase/auth');
      await GoogleSignin.hasPlayServices();
      const { idToken } = await GoogleSignin.signIn();
      const credential = GoogleAuthProvider.credential(idToken);
      await signInWithCredential(getAuth(), credential);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      throw err;
    }
  }, []);

  const signInWithApple = useCallback(async () => {
    if (!AUTH_ENABLED) {
      setSession(DEV_STUB_SESSION);
      return;
    }
    if (Platform.OS !== 'ios') throw new Error('Apple Sign-In is iOS only');
    const result = await NativeModules.RoamAppleAuth?.signIn();
    if (!result?.identityToken) throw new Error('Apple Sign-In failed');
    const { OAuthProvider, signInWithCredential, getAuth } = await import('firebase/auth');
    const provider = new OAuthProvider('apple.com');
    const credential = provider.credential({
      idToken: result.identityToken,
      rawNonce: result.nonce,
    });
    await signInWithCredential(getAuth(), credential);
  }, []);

  const signOut = useCallback(async () => {
    if (!AUTH_ENABLED) {
      clearSession();
      return;
    }
    try {
      const { getAuth, signOut: fbSignOut } = await import('firebase/auth');
      await fbSignOut(getAuth());
    } catch {}
    await clearStoredToken();
    clearSession();
  }, [clearSession]);

  const getToken = useCallback(async (): Promise<string | null> => {
    if (!AUTH_ENABLED) return 'dev-token';
    return getStoredToken();
  }, []);

  const setDevSession = useCallback(() => {
    setSession(DEV_STUB_SESSION);
  }, [setSession]);

  return {
    session,
    isLoading,
    user: session?.user ?? null,
    isAuthenticated: !!session,
    signInWithGoogle,
    signInWithApple,
    signOut,
    getToken,
    setDevSession,
  };
}
