import { createSignal, untrack } from 'solid-js';

export interface Route {
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
  name: string;
}

type Def = { name: string; pattern: string; public?: boolean; tab?: Tab; chrome?: 'nav' | 'none' };
export type Tab = 'home' | 'explore' | 'communities' | 'more';

/** Route table. `nav` routes show the bottom navigation. */
export const ROUTES: Def[] = [
  { name: 'welcome', pattern: '/welcome', public: true, chrome: 'none' },
  { name: 'signup', pattern: '/signup', public: true, chrome: 'none' },
  { name: 'signin', pattern: '/signin', public: true, chrome: 'none' },
  { name: 'forgot', pattern: '/forgot', public: true, chrome: 'none' },
  { name: 'interests', pattern: '/onboarding/interests', chrome: 'none' },
  { name: 'people', pattern: '/onboarding/people', chrome: 'none' },
  { name: 'home', pattern: '/', tab: 'home', chrome: 'nav' },
  { name: 'post', pattern: '/post/:id', tab: 'home', chrome: 'none' },
  { name: 'stories', pattern: '/stories/:userId', chrome: 'none' },
  { name: 'create', pattern: '/create', chrome: 'none' },
  { name: 'posted', pattern: '/create/done/:id', chrome: 'none' },
  { name: 'notifications', pattern: '/notifications', tab: 'home', chrome: 'nav' },
  { name: 'explore', pattern: '/explore', tab: 'explore', chrome: 'nav' },
  { name: 'search', pattern: '/search', tab: 'explore', chrome: 'none' },
  { name: 'destination', pattern: '/destination/:slug', tab: 'explore', chrome: 'none' },
  { name: 'experience', pattern: '/experience/:slug', tab: 'explore', chrome: 'none' },
  { name: 'communities', pattern: '/communities', tab: 'communities', chrome: 'nav' },
  { name: 'community', pattern: '/communities/:slug', tab: 'communities', chrome: 'none' },
  { name: 'events', pattern: '/events', tab: 'more', chrome: 'nav' },
  { name: 'event-new', pattern: '/events/new', chrome: 'none' },
  { name: 'event', pattern: '/events/:slug', chrome: 'none' },
  { name: 'messages', pattern: '/messages', tab: 'home', chrome: 'nav' },
  { name: 'thread', pattern: '/messages/:id', chrome: 'none' },
  { name: 'profile', pattern: '/profile', tab: 'more', chrome: 'nav' },
  { name: 'profile-edit', pattern: '/profile/edit', chrome: 'none' },
  { name: 'user', pattern: '/u/:username', chrome: 'none' },
  { name: 'trips', pattern: '/trips', tab: 'more', chrome: 'nav' },
  { name: 'trip', pattern: '/trips/:id', chrome: 'none' },
  { name: 'ad-new', pattern: '/ads/new', chrome: 'nav' },
  { name: 'more', pattern: '/more', tab: 'more', chrome: 'nav' },
  { name: 'saved', pattern: '/saved', tab: 'more', chrome: 'none' },
  { name: 'settings', pattern: '/settings', tab: 'more', chrome: 'nav' },
  { name: 'settings-password', pattern: '/settings/password', chrome: 'none' },
  { name: 'settings-notifications', pattern: '/settings/notifications', chrome: 'none' },
  { name: 'settings-delete', pattern: '/settings/delete', chrome: 'none' },
  { name: 'settings-server', pattern: '/settings/server', public: true, chrome: 'none' },
];

function match(path: string): { def: Def; params: Record<string, string> } | null {
  for (const def of ROUTES) {
    const a = def.pattern.split('/').filter(Boolean);
    const b = path.split('/').filter(Boolean);
    if (a.length !== b.length) continue;
    const params: Record<string, string> = {};
    if (a.every((seg, i) => (seg.startsWith(':') ? ((params[seg.slice(1)] = decodeURIComponent(b[i])), true) : seg === b[i]))) return { def, params };
  }
  return null;
}

function parse(): Route & { def: Def | null } {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  const m = match(path);
  return { path, params: m?.params ?? {}, query: new URLSearchParams(qs), name: m?.def.name ?? 'not-found', def: m?.def ?? null };
}

const [route, setRoute] = createSignal(parse());
export { route };
/** Untracked snapshot of the current route, for reading params once when a screen is created. */
export const here = () => untrack(route);

window.addEventListener('hashchange', () => { setRoute(parse()); window.scrollTo(0, 0); });

let depth = 0; // in-app history depth, so Back never leaves the app
export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const url = `#${to}`;
  if (opts.replace) {
    history.replaceState(null, '', url);
    setRoute(parse());
    window.scrollTo(0, 0);
  } else {
    depth++;
    location.hash = to;
  }
}

/** After signing out: forget how deep the in-app history is, so Back can't walk into signed-in screens. */
export function resetHistory() {
  depth = 0;
}

export function canGoBack() {
  return depth > 0;
}

export function back(fallback = '/') {
  if (depth > 0) {
    depth--;
    history.back();
  } else navigate(fallback, { replace: true });
}

export const isPublic = (r: { def: Def | null }) => !!r.def?.public;
