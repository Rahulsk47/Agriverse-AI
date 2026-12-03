import { auth } from './firebase';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// In-memory token store (never persists sensitive tokens in localStorage)
let inMemoryAccessToken: string | null = null;
let isDemoSessionActive = true;

export function setAuthTokens(accessToken: string | null, _refreshToken?: string | null) {
  inMemoryAccessToken = accessToken;
  if (accessToken) {
    isDemoSessionActive = false;
  }
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function getRefreshToken(): string | null {
  return null;
}

export function setDemoSessionMode(isDemo: boolean) {
  isDemoSessionActive = isDemo;
  if (isDemo) {
    inMemoryAccessToken = null;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  // Obtain fresh Firebase ID token if a Firebase user is signed in
  let activeToken = inMemoryAccessToken;
  if (!isDemoSessionActive && auth.currentUser) {
    try {
      activeToken = await auth.currentUser.getIdToken();
      inMemoryAccessToken = activeToken;
    } catch {
      // Fallback to existing in-memory token if offline
    }
  }

  if (activeToken && !isDemoSessionActive) {
    headers['Authorization'] = `Bearer ${activeToken}`;
  } else if (isDemoSessionActive) {
    headers['X-AgriVerse-Demo-Mode'] = 'true';
  }

  const response = await fetch(`/api/v1${endpoint}`, {
    ...options,
    headers,
  });

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    throw new Error(payload.error?.message || `API request failed (${response.status})`);
  }

  return payload.data as T;
}
