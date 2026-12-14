import { createSignal, For, onCleanup, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import Radio from '@lucide/solid/icons/radio';
import Receipt from '@lucide/solid/icons/receipt';
import Bell from '@lucide/solid/icons/bell';
import CircleHelp from '@lucide/solid/icons/circle-question-mark';
import Menu from '@lucide/solid/icons/menu';
import Search from '@lucide/solid/icons/search';
import ChevronDown from '@lucide/solid/icons/chevron-down';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import LogOut from '@lucide/solid/icons/log-out';
import ExternalLink from '@lucide/solid/icons/external-link';
import UserCog from '@lucide/solid/icons/user-cog';
import X from '@lucide/solid/icons/x';
import type { SearchHit } from '@kaieteur/shared';
import { MODULES, canOpen, navigate, route, type ModuleName } from '../lib/router.ts';
import { api, me, signOut } from '../lib/session.ts';
import { SITE_URL } from '../lib/config.ts';
import { cap, setDateFormat } from '../lib/format.ts';
import { Avatar, Logo, Thumb } from './ui.tsx';
import { BarsSolid, BellSolid, CalendarSolid, CartSolid, DollarSolid, FileSolid, GearSolid, HomeSolid, PeopleSolid, ShieldSolid } from './icons.tsx';

const ICONS: Record<ModuleName, (p: { size: number }) => JSX.Element> = {
  overview: HomeSolid, users: PeopleSolid, content: FileSolid, streams: Radio, communities: PeopleSolid, events: CalendarSolid, marketplace: CartSolid,
  orders: Receipt, analytics: BarsSolid, monetization: DollarSolid, moderation: ShieldSolid, notifications: BellSolid, settings: GearSolid, help: CircleHelp,
};

export const [unread, setUnread] = createSignal(0);

/** Loads platform preferences that change how the dashboard displays data. */
export async function loadPlatformPrefs() {
  try {
    setDateFormat((await api.admin.settings.get()).dateFormat);
  } catch {
    /* keep the default format */
  }
}

/** Reloads the unread count for the sidebar badge and bell (best-effort). */
export async function refreshUnread() {
  try {
    const r = await api.admin.notifications.list({ type: 'unread', pageSize: 1 });
    setUnread(r.counts.unread ?? 0);
  } catch {
    /* the badge keeps its last value */
  }
}

export function roleLabel(role?: string) {
  return role === 'owner' ? 'Owner & Administrator' : role === 'admin' ? 'Administrator' : role === 'moderator' ? 'Moderator' : cap(role ?? '');
}

function NavList(props: { onPick?: () => void }) {
  const items = () => MODULES.filter((m) => canOpen(me()?.role, m.name));
  return (
    <nav aria-label="Dashboard" class="space-y-0.5 px-3">
      <For each={items()}>
        {(m) => {
          const Icon = ICONS[m.name];
          const active = () => route().name === m.name;
          return (
            <a
              href={`#${m.path}`}
              onClick={() => props.onPick?.()}
              aria-current={active() ? 'page' : undefined}
              class={`relative flex items-center gap-3 rounded-lg px-3 py-[0.53rem] text-[0.92rem] transition ${active() ? 'bg-forest-600/60 text-white' : 'text-white/85 hover:bg-white/8 hover:text-white'}`}
            >
              <Show when={active()}><span class="absolute -left-3 top-1.5 bottom-1.5 w-1 rounded-r bg-gold-400" /></Show>
              <Icon size={19} />
              <span class="flex-1">{m.label}</span>
              <Show when={m.name === 'notifications' && unread() > 0}>
                <span class="min-w-6 rounded-full bg-red-600 px-1.5 text-center text-xs font-semibold text-white">{unread() > 99 ? '99+' : unread()}</span>
              </Show>
            </a>
          );
        }}
      </For>
    </nav>
  );
}

function SidebarBody(props: { onPick?: () => void }) {
  return (
    <div class="flex h-full flex-col bg-forest-950 bg-[radial-gradient(120%_60%_at_0%_0%,#0d4335_0%,transparent_60%)] text-white">
      <a href="#/" class="block px-4 pb-5 pt-5" onClick={() => props.onPick?.()} aria-label="Kaieteur dashboard home"><Logo light /></a>
      <div class="min-h-0 shrink overflow-y-auto pb-2"><NavList onPick={props.onPick} /></div>
      <div class="relative mx-3 mb-3 mt-auto hidden max-h-64 min-h-36 flex-1 overflow-hidden rounded-2xl lg:block [@media(max-height:930px)]:hidden">
        <img src="/media/b-jungle-waterfall.webp" alt="" class="absolute inset-0 size-full object-cover" />
        <div class="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/40 to-transparent" />
        <div class="absolute bottom-4 left-4 right-4 text-white/90">
          <p class="text-[0.9rem] font-medium leading-6 tracking-[0.22em]">PEOPLE<br />PLACES<br />PURPOSE</p>
          <span class="my-2 block h-0.5 w-7 bg-gold-400 [@media(max-height:1070px)]:hidden" />
          <p class="text-[0.66rem] leading-4 tracking-[0.2em] [@media(max-height:1070px)]:hidden">A STRONGER<br />TOMORROW TOGETHER</p>
        </div>
      </div>
    </div>
  );
}

export function Sidebar(props: { open: boolean; hidden: boolean; onClose: () => void }) {
  return (
    <>
      <Show when={!props.hidden}><aside class="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block"><SidebarBody /></aside></Show>
      <Show when={props.open}>
        <div class="fixed inset-0 z-40 lg:hidden">
          <div class="absolute inset-0 bg-forest-950/50" style={{ animation: 'fade-in 150ms' }} onClick={props.onClose} />
          <div class="absolute inset-y-0 left-0 w-64 shadow-2xl" style={{ animation: 'slide-in 180ms ease-out' }}>
            <SidebarBody onPick={props.onClose} />
            <button type="button" class="absolute right-2 top-2 grid size-9 place-items-center rounded-lg text-white/80 hover:bg-white/10" aria-label="Close menu" onClick={props.onClose}><X size={18} /></button>
          </div>
        </div>
      </Show>
    </>
  );
}

const GROUPS = [
  { key: 'users', label: 'Users', path: '/users' },
  { key: 'posts', label: 'Posts', path: '/content' },
  { key: 'communities', label: 'Communities', path: '/communities' },
  { key: 'events', label: 'Events', path: '/events' },
  { key: 'listings', label: 'Marketplace', path: '/marketplace' },
] as const;

function GlobalSearch() {
  const [q, setQ] = createSignal('');
  const [res, setRes] = createSignal<Record<string, SearchHit[]> | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let seq = 0;
  onCleanup(() => clearTimeout(timer));
  const run = (v: string) => {
    clearTimeout(timer);
    setQ(v);
    if (v.trim().length < 2) return setRes(null);
    timer = setTimeout(async () => {
      const my = ++seq;
      setBusy(true);
      setFailed(false);
      try {
        const r = await api.admin.search(v.trim());
        if (my === seq) setRes(r);
      } catch {
        if (my === seq) setFailed(true);
      } finally {
        if (my === seq) setBusy(false);
      }
    }, 250);
  };
  const total = () => Object.values(res() ?? {}).reduce((n, l) => n + l.length, 0);
  const go = (path: string, id: string, title: string) => {
    setRes(null);
    setQ('');
    navigate(path === '/marketplace' ? `${path}?q=${encodeURIComponent(title)}` : `${path}?id=${encodeURIComponent(id)}`);
  };
  return (
    <div class="relative w-full max-w-xl">
      <Search size={17} class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500" />
      <input
        type="search"
        value={q()}
        class="w-full rounded-xl border border-transparent bg-cream-200/60 py-2.5 pl-10 pr-3 text-[0.88rem] outline-none transition focus:border-forest-600/40 focus:bg-white"
        placeholder="Search users, posts, communities, events…"
        aria-label="Search the dashboard"
        onInput={(e) => run(e.currentTarget.value)}
        onKeyDown={(e) => e.key === 'Escape' && (setRes(null), setQ(''))}
      />
      <Show when={q().trim().length >= 2 && (res() || busy() || failed())}>
        <div class="fixed inset-0 z-30" onClick={() => { setRes(null); setQ(''); }} />
        <div class="absolute left-0 right-0 z-40 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-line bg-white py-2 shadow-[var(--shadow-lift)]">
          <Show when={!failed()} fallback={<p class="px-4 py-3 text-sm text-red-600">Search isn't available right now.</p>}>
            <Show when={res() && total() > 0} fallback={<p class="px-4 py-3 text-sm text-ink-500">{busy() ? 'Searching…' : `No results for “${q()}”.`}</p>}>
              <For each={GROUPS.filter((g) => (res()?.[g.key] ?? []).length)}>
                {(g) => (
                  <div class="py-1">
                    <p class="px-4 pb-1 pt-1 text-[0.7rem] font-semibold uppercase tracking-wider text-ink-500">{g.label}</p>
                    <For each={res()![g.key]}>
                      {(h) => (
                        <button type="button" class="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-cream-50" onClick={() => go(g.path, h.id, h.title)}>
                          <Show when={g.key === 'users'} fallback={<Thumb src={h.image} class="h-8 w-10" />}><Avatar src={h.image} name={h.title} size={32} /></Show>
                          <span class="min-w-0 flex-1"><span class="block truncate text-[0.86rem] font-medium">{h.title}</span><span class="block truncate text-xs text-ink-500">{h.subtitle}</span></span>
                        </button>
                      )}
                    </For>
                  </div>
                )}
              </For>
            </Show>
          </Show>
        </div>
      </Show>
    </div>
  );
}

function ProfileMenu() {
  const [open, setOpen] = createSignal(false);
  return (
    <div class="relative">
      <button type="button" class="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-cream-200/60" aria-haspopup="menu" aria-expanded={(open()) ? 'true' : 'false'} onClick={() => setOpen(!open())}>
        <Avatar src={me()?.avatar} name={me()?.name} size={40} />
        <span class="hidden text-left md:block">
          <span class="block text-[0.92rem] font-semibold leading-tight">{me()?.name}</span>
          <span class="block text-xs text-ink-500">{roleLabel(me()?.role)}</span>
        </span>
        <ChevronDown size={16} class="text-ink-700" />
      </button>
      <Show when={open()}>
        <div class="fixed inset-0 z-30" onClick={() => setOpen(false)} />
        <div role="menu" class="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-[var(--shadow-lift)]">
          <div class="border-b border-line px-4 py-3">
            <p class="font-semibold">{me()?.name}</p>
            <p class="truncate text-xs text-ink-500">{me()?.email}</p>
          </div>
          <button type="button" role="menuitem" class="flex w-full items-center gap-2 px-4 py-2.5 text-[0.86rem] hover:bg-cream-50" onClick={() => { setOpen(false); navigate('/settings?section=account'); }}><UserCog size={16} /> Your account</button>
          <a role="menuitem" href={SITE_URL} target="_blank" rel="noopener" class="flex w-full items-center gap-2 px-4 py-2.5 text-[0.86rem] hover:bg-cream-50" onClick={() => setOpen(false)}><ExternalLink size={16} /> Open the website</a>
          <button type="button" role="menuitem" class="flex w-full items-center gap-2 border-t border-line px-4 py-2.5 text-[0.86rem] text-red-600 hover:bg-cream-50" onClick={() => { setOpen(false); void signOut(); }}><LogOut size={16} /> Sign out</button>
        </div>
      </Show>
    </div>
  );
}

export function Topbar(props: { onMenu: () => void }) {
  return (
    <header class="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line/70 bg-cream-100/90 px-4 backdrop-blur md:px-6">
      <button type="button" class="grid size-10 shrink-0 place-items-center rounded-lg text-ink-900 hover:bg-cream-200" aria-label="Toggle menu" onClick={props.onMenu}><Menu size={22} /></button>
      <GlobalSearch />
      <div class="ml-auto flex items-center gap-2">
        <a href="#/notifications" class="relative grid size-10 place-items-center rounded-lg text-ink-900 hover:bg-cream-200" aria-label={`Notifications${unread() ? `, ${unread()} unread` : ''}`}>
          <Bell size={21} />
          <Show when={unread() > 0}><span class="absolute right-2 top-2 size-2.5 rounded-full border-2 border-cream-100 bg-red-600" /></Show>
        </a>
        <ProfileMenu />
      </div>
    </header>
  );
}

/** Page title block with breadcrumb and the photo banner from the mockups. */
export function PageHeader(props: { title: string; subtitle: string; crumb?: string; actions?: JSX.Element; slogan?: string }) {
  return (
    <div class="relative -mx-4 -mt-5 mb-4 px-4 pb-1 pt-5 md:-mx-6 md:px-6">
      <div class="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
        <img src="/media/welcome-falls.webp" alt="" class="banner-photo absolute right-0 top-0 h-full w-[60%] object-cover object-[50%_42%]" />
        <div class="absolute inset-y-0 right-0 w-[30%] bg-gradient-to-l from-forest-950/80 via-forest-950/35 to-transparent" />
      </div>
      <div class="relative flex min-h-[7rem] flex-wrap items-end justify-between gap-4">
        <div class="min-w-0">
          <Show when={props.crumb}>
            <p class="mb-2 flex items-center gap-1.5 text-[0.82rem] text-ink-500"><a href="#/" class="hover:text-ink-900">Dashboard</a><ChevronRight size={14} /><span class="text-ink-900">{props.crumb}</span></p>
          </Show>
          <h1 class="font-sans text-[2.1rem] font-bold leading-tight tracking-tight text-ink-900">{props.title}</h1>
          <p class="mt-1 text-[0.98rem] text-ink-700">{props.subtitle}</p>
        </div>
        <div class="flex flex-col items-end gap-3">
          <p class="hidden text-right text-[0.8rem] font-medium leading-5 tracking-[0.24em] text-white drop-shadow lg:block">{props.slogan ?? 'REAL PEOPLE · REAL PLACES'}<br />A BRIGHTER TOMORROW</p>
          <Show when={props.actions}><div class="flex flex-wrap justify-end gap-2">{props.actions}</div></Show>
        </div>
      </div>
    </div>
  );
}
