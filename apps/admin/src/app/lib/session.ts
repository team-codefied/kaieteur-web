import { createSignal } from 'solid-js';
import { ApiRequestError, createApiClient, type Me } from '@kaieteur/shared';
import { apiUrl } from './config.ts';
import { atLeast } from './router.ts';

const TOKEN_KEY = 'kaieteur.admin.token';

const [me, setMe] = createSignal<Me | null>(null);
export { me };

/**
 * The client reads this plain variable rather than a signal: Solid batches signal writes, so a
 * request made in the same tick as a token change would otherwise send the old token.
 */
let token: string | null = localStorage.getItem(TOKEN_KEY);
let onSignedOut: (reason?: string) => void = () => {};
export const whenSignedOut = (fn: (reason?: string) => void) => (onSignedOut = fn);

export const api = createApiClient({
  baseUrl: apiUrl(),
  getToken: () => token,
  onUnauthorized: () => {
    if (token) signOut(false, 'Your session has ended. Please sign in again.');
  },
  timeoutMs: 15000,
});

function setToken(t: string | null) {
  token = t;
  if (t) localStorage.setItem(TOKEN_KEY, t);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Loads the signed-in staff member. Network errors are thrown so the caller can show an offline state. */
export async function restore(): Promise<Me | null> {
  if (!token) return null;
  try {
    const { user } = await api.auth.me();
    if (!atLeast(user.role, 'moderator')) {
      setToken(null);
      return null;
    }
    setMe(user);
    return user;
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 401) {
      setToken(null);
      return null;
    }
    throw e;
  }
}

export async function signIn(email: string, password: string): Promise<Me> {
  const res = await api.auth.login(email, password);
  if (!atLeast(res.user.role, 'moderator')) {
    token = res.token;
    await api.auth.logout().catch(() => {});
    token = null;
    throw new ApiRequestError('This account doesn\'t have access to the dashboard. Staff accounts only.', 403);
  }
  setToken(res.token);
  setMe(res.user);
  return res.user;
}

export async function signOut(callServer = true, reason?: string) {
  if (callServer && token) await api.auth.logout().catch(() => {});
  setToken(null);
  setMe(null);
  onSignedOut(reason);
}

export const updateMe = (u: Me) => setMe(u);
