import { createSignal, untrack } from 'solid-js';
import type { Role } from '@kaieteur/shared';

export interface Route {
  name: string;
  path: string;
  query: URLSearchParams;
}

/** Sidebar modules. `min` is the lowest role that can open the module (the API enforces the same rule). */
export const MODULES = [
  { name: 'overview', path: '/', label: 'Dashboard', min: 'moderator' },
  { name: 'users', path: '/users', label: 'Users', min: 'admin' },
  { name: 'content', path: '/content', label: 'Posts & Content', min: 'moderator' },
  { name: 'streams', path: '/streams', label: 'Live Streams', min: 'admin' },
  { name: 'communities', path: '/communities', label: 'Communities', min: 'moderator' },
  { name: 'events', path: '/events', label: 'Events', min: 'moderator' },
  { name: 'marketplace', path: '/marketplace', label: 'Marketplace', min: 'admin' },
  { name: 'orders', path: '/orders', label: 'Orders', min: 'admin' },
  { name: 'analytics', path: '/analytics', label: 'Reports & Analytics', min: 'admin' },
  { name: 'monetization', path: '/monetization', label: 'Monetization', min: 'admin' },
  { name: 'moderation', path: '/moderation', label: 'Moderation', min: 'moderator' },
  { name: 'notifications', path: '/notifications', label: 'Notifications', min: 'moderator' },
  { name: 'settings', path: '/settings', label: 'Settings', min: 'moderator' },
  { name: 'help', path: '/help', label: 'Help & Support', min: 'moderator' },
] as const satisfies readonly { name: string; path: string; label: string; min: Role }[];

export type ModuleName = (typeof MODULES)[number]['name'];

const RANK: Record<Role, number> = { member: 0, creator: 1, moderator: 2, admin: 3, owner: 4 };
export const atLeast = (role: Role | undefined, min: Role) => !!role && RANK[role] >= RANK[min];
export const canOpen = (role: Role | undefined, name: string) => {
  const m = MODULES.find((x) => x.name === name);
  return !!m && atLeast(role, m.min);
};

function parse(): Route {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path = '/', qs = ''] = raw.split('?');
  if (path === '/login') return { name: 'login', path, query: new URLSearchParams(qs) };
  const m = MODULES.find((x) => x.path === path);
  return { name: m?.name ?? 'not-found', path, query: new URLSearchParams(qs) };
}

const [route, setRoute] = createSignal(parse());
/** Bumps on every real navigation (not on in-screen query updates), so screens re-mount only then. */
const [visit, setVisit] = createSignal(0);
export { route, visit };
export const here = () => untrack(route);

window.addEventListener('hashchange', () => {
  setRoute(parse());
  setVisit((n) => n + 1);
});

export function navigate(to: string, opts: { replace?: boolean } = {}) {
  if (opts.replace) {
    history.replaceState(null, '', `#${to}`);
    setRoute(parse());
    setVisit((n) => n + 1);
  } else location.hash = to;
}

/** Updates one query parameter (e.g. the selected row) without adding a history entry. */
export function setQuery(key: string, value: string | null) {
  const r = here();
  const q = new URLSearchParams(r.query);
  if (value == null || value === '') q.delete(key);
  else q.set(key, value);
  const s = q.toString();
  history.replaceState(null, '', `#${r.path}${s ? `?${s}` : ''}`);
  setRoute(parse());
}
