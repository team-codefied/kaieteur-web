import { For, Show, createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import House from '@lucide/solid/icons/house';
import Compass from '@lucide/solid/icons/compass';
import Plus from '@lucide/solid/icons/plus';
import Users from '@lucide/solid/icons/users';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import User from '@lucide/solid/icons/user';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Settings from '@lucide/solid/icons/settings';
import Search from '@lucide/solid/icons/search';
import Bell from '@lucide/solid/icons/bell';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import MessageCircleMore from '@lucide/solid/icons/message-circle-more';
import ImagePlus from '@lucide/solid/icons/image-plus';
import CalendarPlus from '@lucide/solid/icons/calendar-plus';
import Map from '@lucide/solid/icons/map';
import Megaphone from '@lucide/solid/icons/megaphone';
import CircleDashed from '@lucide/solid/icons/circle-dashed';
import { back, navigate, route } from '../lib/router.ts';
import { counts, me } from '../lib/session.ts';
import { tap } from '../lib/ui.ts';
import { Avatar, Logo, Sheet } from './ui.tsx';

export function HeaderIcon(props: { label: string; onClick: () => void; children: JSX.Element; dot?: number }) {
  return (
    <button type="button" class="press relative grid size-[2.7rem] shrink-0 place-items-center rounded-full border border-black/[0.05] bg-white/70 text-ink-900 backdrop-blur" aria-label={props.dot ? `${props.label} (${props.dot} new)` : props.label} onClick={() => { tap(); props.onClick(); }}>
      {props.children}
      <Show when={props.dot}><span class="absolute right-[0.55rem] top-[0.5rem] size-[0.5rem] rounded-full bg-red-500" /></Show>
    </button>
  );
}

/** Top bar: logo (or back) on the left, quick actions on the right. */
export function AppHeader(props: { back?: boolean | string; actions?: JSX.Element; plain?: boolean; transparent?: boolean }) {
  return (
    <header class={`sticky top-0 z-30 flex items-center gap-2 px-[1.15rem] pb-1 pt-safe ${props.transparent ? '' : 'bg-paper/90 backdrop-blur-md'}`}>
      <Show when={props.back}>
        <HeaderIcon label="Back" onClick={() => back(typeof props.back === 'string' ? props.back : '/')}><ChevronLeft size={22} /></HeaderIcon>
      </Show>
      <a href="#/" class="min-w-0" aria-label="Kaieteur home" onClick={(e) => { e.preventDefault(); navigate('/'); }}><Logo /></a>
      <div class="ml-auto flex shrink-0 items-center gap-1.5">
        {props.actions ?? (props.plain ? null : <DefaultActions />)}
      </div>
    </header>
  );
}

export function DefaultActions(props: { messages?: boolean; avatar?: boolean }) {
  return (
    <>
      <HeaderIcon label="Search" onClick={() => navigate('/search')}><Search size={17} /></HeaderIcon>
      <Show when={props.messages}>
        <HeaderIcon label="Messages" dot={counts().messages} onClick={() => navigate('/messages')}><MessageCircleMore size={17} /></HeaderIcon>
      </Show>
      <HeaderIcon label="Notifications" dot={counts().notifications} onClick={() => navigate('/notifications')}><Bell size={17} /></HeaderIcon>
      <Show when={props.avatar !== false}>
        <button type="button" class="press rounded-full" aria-label="Your profile" onClick={() => navigate('/profile')}>
          <Avatar src={me()?.avatar} name={me()?.name} size={34} />
        </button>
      </Show>
    </>
  );
}

export function PageTitle(props: { title: string; text?: string; right?: JSX.Element }) {
  return (
    <div class="flex items-end justify-between gap-3 px-[1.15rem] pb-3.5 pt-1">
      <div class="min-w-0">
        <h1 class="text-[1.95rem] leading-[1.05] text-ink-900">{props.title}</h1>
        <Show when={props.text}><p class="mt-1 text-[0.9rem] leading-snug text-ink-500">{props.text}</p></Show>
      </div>
      {props.right}
    </div>
  );
}

export function SectionHead(props: { title: string; text?: string; href?: string; action?: string }) {
  return (
    <div class="mb-2.5 mt-5 flex items-end justify-between gap-3 px-[1.15rem]">
      <div>
        <h2 class="text-[1.3rem] leading-tight text-ink-900">{props.title}</h2>
        <Show when={props.text}><p class="text-[0.85rem] text-ink-500">{props.text}</p></Show>
      </div>
      <Show when={props.href}>
        <a href={`#${props.href}`} class="shrink-0 text-[0.85rem] text-ink-700">{props.action ?? 'See All'} ›</a>
      </Show>
    </div>
  );
}

/** Speech bubble with a dash, as drawn in the design's Messages tab (lucide has no such icon). */
function MessageCircleMinus(props: { size?: number; 'stroke-width'?: number }) {
  return (
    <svg width={props.size ?? 24} height={props.size ?? 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={props['stroke-width'] ?? 2} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /><path d="M8.5 12h7" />
    </svg>
  );
}

/** Active Explore tab: a solid disc with the needle cut out. */
function CompassSolid() {
  return (
    <svg width="27" height="27" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.5 5.5-2.6 6.4-6.4 2.6 2.6-6.4z" />
    </svg>
  );
}

/** Active Events tab: a solid calendar with the date grid cut out, as in the design. */
function CalendarSolid() {
  return (
    <svg width="27" height="27" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fill-rule="evenodd" d="M7.5 2a1 1 0 0 1 1 1v1h7V3a1 1 0 1 1 2 0v1H18a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h.5V3a1 1 0 0 1 1-1zM5 10v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8H5z" />
      <rect x="7" y="12" width="2" height="2" rx=".5" /><rect x="11" y="12" width="2" height="2" rx=".5" /><rect x="15" y="12" width="2" height="2" rx=".5" />
      <rect x="7" y="15.5" width="2" height="2" rx=".5" /><rect x="11" y="15.5" width="2" height="2" rx=".5" />
    </svg>
  );
}

/** Selected Home tab: a solid house with the doorway cut out, as in the design. */
function HouseSolid() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9.6 21.9v-6.400a1.500 1.500 0 0 1 1.500-1.500h1.800a1.500 1.500 0 0 1 1.500 1.500v6.400z" fill="#fff" stroke="none" />
    </svg>
  );
}

/** Selected Messages tab: the speech bubble itself is filled, with a white dash. Nothing sits behind it. */
function MessagesSolid() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
      <path d="M8 12h8" stroke="#fff" stroke-width="2" />
    </svg>
  );
}

type NavId = 'home' | 'explore' | 'messages' | 'profile' | 'notifications' | 'communities' | 'events' | 'trips' | 'ads' | 'settings' | 'more';

const NAV_ITEMS: Record<NavId, { label: string; href: string; icon: (a: boolean) => JSX.Element }> = {
  home: { label: 'Home', href: '/', icon: (a) => (a ? <HouseSolid /> : <House size={23} stroke-width={1.7} />) },
  explore: { label: 'Explore', href: '/explore', icon: (a) => (a ? <CompassSolid /> : <Compass size={23} stroke-width={1.7} />) },
  messages: { label: 'Messages', href: '/messages', icon: (a) => (a ? <MessagesSolid /> : <MessageCircleMinus size={23} stroke-width={1.7} />) },
  profile: { label: 'Profile', href: '/profile', icon: (a) => <User size={23} fill={a ? 'currentColor' : 'none'} stroke-width={1.7} /> },
  notifications: { label: 'Notifications', href: '/notifications', icon: (a) => <Bell size={23} fill={a ? 'currentColor' : 'none'} stroke-width={1.7} /> },
  communities: { label: 'Communities', href: '/communities', icon: (a) => <Users size={23} fill={a ? 'currentColor' : 'none'} stroke-width={1.7} /> },
  events: { label: 'Events', href: '/events', icon: (a) => (a ? <CalendarSolid /> : <CalendarDays size={23} stroke-width={1.7} />) },
  trips: { label: 'Trip Planner', href: '/trips', icon: (a) => <Map size={23} fill={a ? 'currentColor' : 'none'} stroke-width={1.7} /> },
  ads: { label: 'Ads', href: '/ads/new', icon: (a) => <Megaphone size={23} fill={a ? 'currentColor' : 'none'} stroke-width={1.7} /> },
  settings: { label: 'Settings', href: '/settings', icon: (a) => <Settings size={23} stroke-width={a ? 2.3 : 1.7} /> },
  more: { label: 'More', href: '/more', icon: () => <Ellipsis size={23} stroke-width={2.4} /> },
};

/** The design's bottom bar changes with the section: the last slots show where you are. */
function navFor(name: string): { items: NavId[]; active: NavId } {
  const main: NavId[] = ['home', 'explore', 'messages', 'profile'];
  switch (name) {
    case 'notifications': return { items: ['home', 'explore', 'notifications', 'profile'], active: 'notifications' };
    case 'messages': return { items: main, active: 'messages' };
    case 'explore': return { items: main, active: 'explore' };
    case 'profile': return { items: main, active: 'profile' };
    case 'communities': return { items: ['home', 'explore', 'communities', 'profile'], active: 'communities' };
    case 'events': return { items: ['home', 'explore', 'communities', 'events'], active: 'events' };
    case 'trips': return { items: ['home', 'explore', 'communities', 'events', 'trips'], active: 'trips' };
    case 'ad-new': return { items: ['home', 'explore', 'communities', 'events', 'trips', 'ads'], active: 'ads' };
    case 'settings': return { items: ['home', 'explore', 'communities', 'events', 'trips', 'settings'], active: 'settings' };
    case 'more': return { items: ['home', 'explore', 'communities', 'events', 'more'], active: 'more' };
    default: return { items: main, active: 'home' };
  }
}

export function BottomNav() {
  const [creating, setCreating] = createSignal(false);
  const nav = () => navFor(route().name);
  const item = (id: NavId) => {
    const t = NAV_ITEMS[id];
    const on = () => nav().active === id;
    const dot = () => (id === 'messages' ? counts().messages : id === 'notifications' ? counts().notifications : 0);
    return (
      <a
        href={`#${t.href}`} aria-current={on() ? 'page' : undefined}
        class={`press flex min-w-0 flex-1 flex-col items-center gap-[0.2rem] pt-[0.7rem] leading-[1.3] ${nav().items.length > 5 ? 'text-[0.64rem]' : nav().items.length > 4 ? 'text-[0.72rem]' : 'text-[0.82rem]'} ${on() ? 'font-medium text-forest-800' : 'text-ink-500'}`}
        onClick={(e) => { e.preventDefault(); tap(); if (route().path !== t.href) navigate(t.href); }}
      >
        <span class="relative grid h-[1.7rem] place-items-center">
          {t.icon(on())}
          <Show when={dot() > 0}><span class={`absolute -right-1 top-0 size-[0.55rem] rounded-full ${id === 'notifications' ? 'bg-emerald-600' : 'bg-red-500'}`} aria-label={`${dot()} new`} /></Show>
        </span>
        <span class="max-w-full truncate pb-[0.1rem]">{t.label}</span>
      </a>
    );
  };
  return (
    <>
      <nav class="relative z-40 flex items-start rounded-t-[1.9rem] bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),0.4rem)] shadow-[0_-10px_28px_-14px_rgb(6_36_26/0.28)] backdrop-blur" aria-label="Main">
        <For each={nav().items.slice(0, 2)}>{(id) => item(id)}</For>
        <div class="flex flex-1 justify-center">
          <button type="button" class="press -mt-[1.55rem] grid size-[3.5rem] place-items-center rounded-full bg-forest-800 text-white shadow-[0_8px_18px_-8px_rgb(13_67_53/0.8)] ring-[3px] ring-white" aria-label="Create" onClick={() => { tap(); setCreating(true); }}>
            <Plus size={28} stroke-width={1.8} />
          </button>
        </div>
        <For each={nav().items.slice(2)}>{(id) => item(id)}</For>
        <div class="h-[4.3rem]" />
      </nav>
      <CreateMenu open={creating()} onClose={() => setCreating(false)} />
    </>
  );
}

export function CreateMenu(props: { open: boolean; onClose: () => void }) {
  const go = (to: string) => { props.onClose(); navigate(to); };
  const items = [
    { icon: <ImagePlus size={22} />, title: 'Create Post', text: 'Share photos and stories', to: '/create' },
    { icon: <CircleDashed size={22} />, title: 'Add to Story', text: 'Disappears after 24 hours', to: '/create?story=1' },
    { icon: <CalendarPlus size={22} />, title: 'Create Event', text: 'Host a trip, meetup or workshop', to: '/events/new' },
    { icon: <Map size={22} />, title: 'Plan a Trip', text: 'Build a day-by-day itinerary', to: '/trips' },
    { icon: <Megaphone size={22} />, title: 'Create Ad', text: 'Promote your page or event', to: '/ads/new' },
  ];
  return (
    <Sheet open={props.open} onClose={props.onClose} title="Create">
      <div class="grid gap-2 px-4 pb-6">
        <For each={items}>
          {(it) => (
            <button type="button" class="press flex items-center gap-4 rounded-2xl bg-white p-4 text-left shadow-[var(--shadow-card)]" onClick={() => go(it.to)}>
              <span class="grid size-12 place-items-center rounded-full bg-forest-100 text-forest-800">{it.icon}</span>
              <span><span class="block font-medium text-ink-900">{it.title}</span><span class="text-sm text-ink-500">{it.text}</span></span>
            </button>
          )}
        </For>
      </div>
    </Sheet>
  );
}
