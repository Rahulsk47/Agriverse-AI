import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  apiRequest,
  setAuthTokens,
  setDemoSessionMode,
} from '../lib/apiClient';

export interface UserProfile {
  id: string;
  userUid: string;
  email: string;
  fullName: string;
  phone: string;
  roleTitle: string;
  preferredLanguage: 'en' | 'kn' | 'hi';
  experienceMode: 'farmer' | 'advanced';
  district: string;
  state: string;
  avatarUrl?: string;
  emailVerified: boolean;
}

export interface AuthSessionResult {
  profile: UserProfile;
  session: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
    tokenType: string;
  };
}

export const authService = {
  async register(params: {
    email: string;
    password?: string;
    fullName?: string;
    phone?: string;
    district?: string;
    state?: string;
  }): Promise<AuthSessionResult> {
    const passwordToUse = params.password || 'AgriVerse@2026';
    const cred = await createUserWithEmailAndPassword(auth, params.email, passwordToUse);
    const idToken = await cred.user.getIdToken();
    setDemoSessionMode(false);
    setAuthTokens(idToken, cred.user.refreshToken);

    const synced = await apiRequest<{
      authenticated: boolean;
      authProvider: string;
      profile: UserProfile;
    }>('/auth/sync', {
      method: 'POST',
      body: JSON.stringify({
        fullName: params.fullName,
        phone: params.phone,
        district: params.district,
        state: params.state,
      }),
    });

    return {
      profile: synced.profile,
      session: {
        accessToken: idToken,
        refreshToken: cred.user.refreshToken,
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        tokenType: 'Bearer',
      },
    };
  },

  async login(params: {
    email: string;
    password?: string;
    phone?: string;
  }): Promise<AuthSessionResult> {
    const passwordToUse = params.password || 'AgriVerse@2026';
    const cred = await signInWithEmailAndPassword(auth, params.email, passwordToUse);
    const idToken = await cred.user.getIdToken();
    setDemoSessionMode(false);
    setAuthTokens(idToken, cred.user.refreshToken);

    const synced = await apiRequest<{
      authenticated: boolean;
      authProvider: string;
      profile: UserProfile;
    }>('/auth/sync', {
      method: 'POST',
      body: JSON.stringify({
        phone: params.phone,
      }),
    });

    return {
      profile: synced.profile,
      session: {
        accessToken: idToken,
        refreshToken: cred.user.refreshToken,
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        tokenType: 'Bearer',
      },
    };
  },

  async signInWithGoogle(): Promise<UserProfile> {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await cred.user.getIdToken();
    setDemoSessionMode(false);
    setAuthTokens(idToken, cred.user.refreshToken);
    const synced = await apiRequest<{
      authenticated: boolean;
      authProvider: string;
      profile: UserProfile;
    }>('/auth/sync', {
      method: 'POST',
      body: JSON.stringify({
        fullName: cred.user.displayName || undefined,
      }),
    });
    return synced.profile;
  },

  async requestPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email);
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore if already expired
    }
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore if not signed into firebase
    }
    setAuthTokens(null, null);
    setDemoSessionMode(true);
  },

  async restoreSession(): Promise<UserProfile | null> {
    try {
      if (auth.currentUser) {
        const idToken = await auth.currentUser.getIdToken();
        setDemoSessionMode(false);
        setAuthTokens(idToken, auth.currentUser.refreshToken);
      }
      const res = await apiRequest<{ authenticated: boolean; profile: UserProfile }>(
        '/auth/session'
      );
      return res.profile;
    } catch {
      return null;
    }
  },

  async refreshToken(): Promise<AuthSessionResult | null> {
    if (!auth.currentUser) return null;
    const idToken = await auth.currentUser.getIdToken(true);
    setAuthTokens(idToken, auth.currentUser.refreshToken);
    const profile = await this.getProfile();
    return {
      profile,
      session: {
        accessToken: idToken,
        refreshToken: auth.currentUser.refreshToken,
        expiresAt: new Date(Date.now() + 3600_000).toISOString(),
        tokenType: 'Bearer',
      },
    };
  },

  async getProfile(): Promise<UserProfile> {
    return await apiRequest<UserProfile>('/profile');
  },

  async updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
    return await apiRequest<UserProfile>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },
};
