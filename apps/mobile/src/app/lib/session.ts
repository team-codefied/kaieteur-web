import { createSignal } from 'solid-js';
import { Preferences } from '@capacitor/preferences';
import { ApiRequestError, createApiClient, type Me } from '@kaieteur/shared';
import { apiUrl } from './config.ts';

const TOKEN_KEY = 'kaieteur.token';

const [token, setTokenSignal] = createSignal<string | null>(null);
/**
 * The API client reads this plain variable, not the signal. Solid 2 batches signal writes, so a
 * request made in the same tick as setToken() would still see the old value and go out without
 * the Authorization header (that 401 used to sign people out on app launch).
 */
let currentToken: string | null = null;
function setToken(t: string | null) {
  currentToken = t;
  setTokenSignal(t);
}
const [me, setMe] = createSignal<Me | null>(null);
const [counts, setCounts] = createSignal({ notifications: 0, messages: 0 });
export { me, token, counts };

let onSignedOut: () => void = () => {};
export const whenSignedOut = (fn: () => void) => (onSignedOut = fn);

let clientBase = '';
let client = make();
function make() {
  clientBase = apiUrl();
  return createApiClient({
    baseUrl: clientBase,
    getToken: () => currentToken,
    onUnauthorized: () => {
      if (currentToken) void signOut(false);
    },
    timeoutMs: 15000,
  });
}

/** Always returns a client pointing at the current API URL (it can change in Settings). */
export function api() {
  if (apiUrl() !== clientBase) client = make();
  return client;
}

export async function restoreSession(): Promise<Me | null> {
  const { value } = await Preferences.get({ key: TOKEN_KEY });
  if (!value) return null;
  setToken(value);
  try {
    const { user } = await api().auth.me();
    setMe(user);
    void refreshCounts();
    return user;
  } catch (e) {
    if (e instanceof ApiRequestError && e.status === 401) {
      await Preferences.remove({ key: TOKEN_KEY });
      setToken(null);
      return null;
    }
    throw e; // network error: let the caller show an offline state
  }
}

export async function signedIn(t: string, user: Me) {
  setToken(t);
  setMe(user);
  await Preferences.set({ key: TOKEN_KEY, value: t });
  void refreshCounts();
}

export async function signOut(callServer = true) {
  if (callServer) await api().auth.logout().catch(() => {});
  setToken(null);
  setMe(null);
  await Preferences.remove({ key: TOKEN_KEY });
  onSignedOut();
}

export const updateMe = (u: Me) => setMe(u);

export async function refreshCounts() {
  if (!currentToken) return;
  try {
    setCounts(await api().me.counts());
  } catch {
    /* badge counts are best-effort */
  }
}
