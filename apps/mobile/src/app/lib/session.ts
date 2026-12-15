import { createSignal } from 'solid-js';
import { resetHistory } from './router.ts';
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
/** True while a sign-out is under way: the app shows a cover so nothing can be tapped or flicker with stale data. */
const [signingOut, setSigningOut] = createSignal(false);
/** True for the moment between "server says you're out" and the signed-out screen: the signed-in screens are removed first. */
const [sessionEnding, setSessionEnding] = createSignal(false);
export { me, token, counts, signingOut, sessionEnding };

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
      if (currentToken && !signingOut()) void signOut(false);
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

const LOGOUT_TIMEOUT_MS = 6000;

/**
 * Ends the session. With `callServer` the server is asked first (6 s at most) and, if that fails, nothing
 * changes: you stay signed in and get 'failed' back so the caller can say so. A 401 means the server already
 * ended it. Once the server agrees (or `callServer` is false) the signed-in screens are removed, the token and
 * every piece of user state are cleared, and the app goes to the welcome screen with the back history reset.
 */
export async function signOut(callServer = true): Promise<'done' | 'failed' | 'busy'> {
  if (signingOut() || sessionEnding()) return 'busy';
  setSigningOut(true);
  try {
    if (callServer) {
      try {
        await Promise.race([api().auth.logout(), new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), LOGOUT_TIMEOUT_MS))]);
      } catch (e) {
        if (!(e instanceof ApiRequestError && e.status === 401)) return 'failed';
      }
    }
    setSessionEnding(true);
    await new Promise((r) => setTimeout(r, 0)); // let the signed-in screens unmount before their data goes away
    setToken(null);
    setMe(null);
    setCounts({ notifications: 0, messages: 0 });
    try { await Preferences.remove({ key: TOKEN_KEY }); } catch { /* the token is already gone from memory */ }
    resetHistory();
    onSignedOut();
    return 'done';
  } finally {
    setSessionEnding(false);
    setSigningOut(false);
  }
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
