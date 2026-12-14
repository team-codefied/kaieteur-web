import { For, Show, createSignal } from 'solid-js';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import Users from '@lucide/solid/icons/users';
import Lock from '@lucide/solid/icons/lock';
import Globe from '@lucide/solid/icons/globe';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import MapPin from '@lucide/solid/icons/map-pin';
import Share2 from '@lucide/solid/icons/share-2';
import Plus from '@lucide/solid/icons/plus';
import Monitor from '@lucide/solid/icons/monitor';
import ImagePlus from '@lucide/solid/icons/image-plus';
import Ticket from '@lucide/solid/icons/ticket';
import Info from '@lucide/solid/icons/info';
import MessageCircle from '@lucide/solid/icons/message-circle';
import Mail from '@lucide/solid/icons/mail';
import UserRound from '@lucide/solid/icons/user-round';
import SlidersHorizontal from '@lucide/solid/icons/sliders-horizontal';
import Ticket2 from '@lucide/solid/icons/ticket';
import Clock from '@lucide/solid/icons/clock';
import Camera from '@lucide/solid/icons/camera';
import Leaf from '@lucide/solid/icons/leaf';
import Mountain from '@lucide/solid/icons/mountain';
import Plane from '@lucide/solid/icons/plane';
import LayoutGrid from '@lucide/solid/icons/layout-grid';
import GraduationCap from '@lucide/solid/icons/graduation-cap';
import Presentation from '@lucide/solid/icons/presentation';
import Footprints from '@lucide/solid/icons/footprints';
import {
  EVENT_TYPES, APP_LIMITS, compact, formatDate, formatDateRange, formatMoney, isValid, validateEvent,
  type CommunityView, type EventInput, type EventView, type FeedPost, type PublicUser, type Community,
} from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { shareLink, toast } from '../lib/ui.ts';
import { pickAndUpload } from '../lib/images.ts';
import { AppHeader, HeaderIcon, PageTitle, SectionHead } from '../components/chrome.tsx';
import { Async, Avatar, Chips, Empty, Field, SearchField, SkeletonRows, Spinner, Tabs, Toggle } from '../components/ui.tsx';
import { CommunityRow, EventRow, Faces, JoinButton, PostCard, RsvpButton } from '../components/cards.tsx';

const C_TABS = [
  { id: 'discover', label: 'Discover', icon: <Users size={15} /> },
  { id: 'mine', label: 'My Communities', icon: <UserRound size={15} /> },
  { id: 'invites', label: 'Invites', icon: <Mail size={15} /> },
] as const;

const C_CATS = [
  { id: 'All', label: 'All' },
  { id: 'Travel Destinations', label: 'Travel', icon: <Plane size={14} /> },
  { id: 'Photography', label: 'Photography', icon: <Camera size={14} /> },
  { id: 'Nature & Outdoors', label: 'Nature', icon: <Leaf size={14} /> },
  { id: 'Hiking & Adventure', label: 'Adventure', icon: <Footprints size={14} /> },
];
type CTab = (typeof C_TABS)[number]['id'];

export function Communities() {
  const [tab, setTab] = createSignal<CTab>('discover');
  const [q, setQ] = createSignal('');
  const [term, setTerm] = createSignal('');
  const [cat, setCat] = createSignal('All');
  let t: ReturnType<typeof setTimeout>;
  const list = useData<CommunityView[]>(async () => {
    if (tab() === 'mine') return api().me.communities();
    if (tab() === 'invites') return api().me.invites();
    return (await api().communities.list({ q: term() || undefined, category: cat() === 'All' ? undefined : cat(), sort: 'popular', pageSize: 30 })).items;
  }, () => [tab(), term(), cat()]);
  return (
    <div class="pb-6">
      <AppHeader />
      <PageTitle title="Communities" text="Join like-minded explorers, share knowledge and be part of a global community." />
      <div class="space-y-3 px-[1.15rem]">
        <Tabs items={C_TABS.map((x) => ({ ...x }))} value={tab()} onChange={setTab} />
        <Show when={tab() === 'discover'}>
          <SearchField value={q()} onInput={(v) => { setQ(v); clearTimeout(t); t = setTimeout(() => setTerm(v.trim()), 300); }} placeholder="Search communities..." />
        </Show>
      </div>
      <Async data={list.data()} loading={list.loading()} error={list.error()} retry={() => list.reload()} skeleton={<SkeletonRows image count={5} />}>
        {(items: CommunityView[]) => (
          <Show when={items.length} fallback={
            <Empty icon={<Users size={28} />}
              title={tab() === 'mine' ? 'No communities yet' : tab() === 'invites' ? 'No invites' : 'No communities found'}
              text={tab() === 'mine' ? 'Join a community to see it here.' : tab() === 'invites' ? 'Invitations to private communities will show up here.' : 'Try a different search.'}
              action={tab() !== 'discover' ? <button type="button" class="btn-primary btn-sm" onClick={() => setTab('discover')}>Discover communities</button> : undefined} />
          }>
            <Show when={tab() === 'discover' && !term()}>
              <FeaturedCommunity c={items.find((c) => c.featured) ?? items[0]} />
              <div class="px-[1.15rem] pt-3"><Chips items={C_CATS} value={cat()} onChange={setCat} /></div>
              <SectionHead title="Popular Communities" href="/communities" />
            </Show>
            <div class="divide-y divide-[#eceae4] px-[1.15rem]"><For each={items}>{(c) => <CommunityRow community={c} />}</For></div>
          </Show>
        )}
      </Async>
    </div>
  );
}

/** Big featured card at the top of Discover, as in the design. */
function FeaturedCommunity(props: { c: CommunityView }) {
  const c = () => props.c;
  return (
    <div class="relative mx-[1.15rem] mt-3.5 h-[11.2rem] overflow-hidden rounded-[1.1rem] text-white">
      <img src={mediaUrl(c().image)} alt="" class="absolute inset-0 size-full object-cover" />
      <span class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
      <span class="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[0.8rem] font-medium text-ink-900">Featured</span>
      <div class="absolute inset-x-0 bottom-0 p-3.5">
        <button type="button" class="block text-left" onClick={() => navigate(`/communities/${c().slug}`)}>
          <h2 class="text-[1.45rem] leading-tight">{c().name}</h2>
          <p class="mt-0.5 line-clamp-3 max-w-[78%] text-[0.85rem] leading-snug text-white/90">{c().description}</p>
        </button>
        <div class="mt-2 flex items-center justify-between">
          <span class="flex items-center gap-2 text-[0.8rem]"><Faces n={4} big /> {compact(c().memberCount)} members</span>
          <JoinButton community={c()} light label="Join Community" />
        </div>
      </div>
    </div>
  );
}

type CommunityData = { community: CommunityView; events: EventView[]; members: PublicUser[] };

export function CommunityDetail() {
  const slug = here().params.slug;
  const data = useData(() => api().communities.get(slug));
  const [tab, setTab] = createSignal<'posts' | 'events' | 'about'>('posts');
  const posts = useData(async () => (data.data() ? api().membership.posts(data.data()!.community.id) : []), () => data.data()?.community.id);
  return (
    <div class="min-h-dvh pb-10">
      <Async data={data.data()} loading={data.loading()} error={data.error()} retry={() => data.reload()}>
        {(d: CommunityData) => (
          <>
            <div class="relative h-60">
              <img src={mediaUrl(d.community.image)} alt="" class="absolute inset-0 size-full object-cover" />
              <span class="absolute inset-0 bg-gradient-to-t from-black/70 to-black/20" />
              <div class="absolute inset-x-0 top-0 flex justify-between px-4 pt-safe">
                <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white/85 shadow" aria-label="Back" onClick={() => back('/communities')}><ChevronLeft size={22} /></button>
                <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white/85 shadow" aria-label="Share" onClick={() => shareLink(d.community.name, `/communities/${d.community.slug}`, d.community.tagline)}><Share2 size={19} /></button>
              </div>
              <div class="absolute inset-x-0 bottom-0 p-4 text-white">
                <p class="flex items-center gap-1.5 text-xs uppercase tracking-wider text-gold-300">{d.community.privacy === 'private' ? <Lock size={12} /> : <Globe size={12} />} {d.community.privacy} · {d.community.category}</p>
                <h1 class="mt-1 text-[2.1rem] leading-tight">{d.community.name}</h1>
              </div>
            </div>
            <div class="flex items-center gap-3 px-4 py-4">
              <Faces />
              <p class="flex-1 text-sm text-ink-700"><b>{compact(d.community.memberCount)}</b> members · {compact(d.community.postCount)} posts</p>
              <JoinButton community={d.community} onChange={(c) => data.mutate({ ...d, community: c })} />
            </div>
            <div class="px-4"><Tabs items={[{ id: 'posts', label: 'Posts' }, { id: 'events', label: 'Events' }, { id: 'about', label: 'About' }]} value={tab()} onChange={setTab} /></div>
            <Show when={tab() === 'posts'}>
              <Show when={d.community.privacy === 'public' || d.community.joined} fallback={<Empty icon={<Lock size={28} />} title="This community is private" text="Request to join to see posts from members." />}>
                <Async data={posts.data()} loading={posts.loading()} error={posts.error()} retry={() => posts.reload()}>
                  {(ps: FeedPost[]) => (
                    <Show when={ps.length} fallback={<Empty icon={<MessageCircle size={28} />} title="No posts yet" text="Members haven't posted here yet." />}>
                      <div class="space-y-4 pt-4"><For each={ps}>{(p) => <PostCard post={p} />}</For></div>
                    </Show>
                  )}
                </Async>
              </Show>
            </Show>
            <Show when={tab() === 'events'}>
              <Show when={d.events.length} fallback={<Empty icon={<CalendarDays size={28} />} title="No upcoming events" />}>
                <div class="divide-y divide-line px-4 pt-2"><For each={d.events}>{(e) => <EventRow event={e} />}</For></div>
              </Show>
            </Show>
            <Show when={tab() === 'about'}>
              <div class="px-4 pt-4">
                <p class="font-display text-xl text-forest-900">{d.community.tagline}</p>
                <p class="selectable mt-2 leading-relaxed text-ink-700">{d.community.description}</p>
                <h2 class="mt-6 font-sans text-sm font-semibold text-ink-700">Members</h2>
                <div class="mt-2 grid grid-cols-4 gap-3">
                  <For each={d.members.slice(0, 8)}>
                    {(m) => (
                      <button type="button" class="flex flex-col items-center gap-1" onClick={() => navigate(`/u/${m.username}`)}>
                        <Avatar src={m.avatar} name={m.name} size={52} /><span class="w-full truncate text-center text-xs">{m.name.split(' ')[0]}</span>
                      </button>
                    )}
                  </For>
                </div>
              </div>
            </Show>
          </>
        )}
      </Async>
    </div>
  );
}

const E_TABS = [
  { id: 'discover', label: 'Discover', icon: <CalendarDays size={14} /> },
  { id: 'mine', label: 'My Events', icon: <Ticket2 size={14} /> },
  { id: 'going', label: 'Going', icon: <Users size={14} /> },
  { id: 'past', label: 'Past Events', icon: <Clock size={14} /> },
] as const;

const E_CATS = [
  { id: '', label: 'All Events', icon: <LayoutGrid size={14} /> },
  { id: 'nature', label: 'Outdoor', icon: <Mountain size={14} /> },
  { id: 'workshop', label: 'Workshops', icon: <GraduationCap size={14} /> },
  { id: 'meetup', label: 'Meetups', icon: <Users size={14} /> },
  { id: 'online', label: 'Webinars', icon: <Presentation size={14} /> },
];
type ETab = (typeof E_TABS)[number]['id'];

export function Events() {
  const [tab, setTab] = createSignal<ETab>('discover');
  const [type, setType] = createSignal('');
  const list = useData<EventView[]>(async () => {
    if (tab() === 'discover') {
      const all = (await api().events.list({ types: type() && type() !== 'online' ? [type()] : undefined, sort: 'soonest', pageSize: 30 })).items;
      return type() === 'online' ? all.filter((e) => e.online) : all;
    }
    return api().me.events(tab() as 'going' | 'mine' | 'past');
  }, () => [tab(), type()]);
  return (
    <div class="pb-6">
      <AppHeader />
      <PageTitle title="Events" text="Join events, meet fellow explorers and create unforgettable experiences." right={
        <button type="button" class="btn-primary btn-sm shrink-0 !px-3.5" onClick={() => navigate('/events/new')}><Plus size={15} /> Create Event</button>
      } />
      <div class="space-y-3 px-[1.15rem]">
        <Tabs items={E_TABS.map((x) => ({ ...x }))} value={tab()} onChange={setTab} />
        <Show when={tab() === 'discover'}>
          <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1"><SearchField value="" onInput={(v) => v && navigate(`/search?q=${encodeURIComponent(v)}`)} placeholder="Search events, locations or interests..." /></div>
            <HeaderIcon label="Filters" onClick={() => toast('Pick a category below to filter events.', 'info')}><SlidersHorizontal size={16} /></HeaderIcon>
          </div>
        </Show>
      </div>
      <Async data={list.data()} loading={list.loading()} error={list.error()} retry={() => list.reload()} skeleton={<SkeletonRows image count={5} />}>
        {(items: EventView[]) => (
          <Show when={items.length} fallback={
            <Empty icon={<Ticket size={28} />}
              title={tab() === 'going' ? 'No plans yet' : tab() === 'mine' ? 'You aren\'t hosting anything' : tab() === 'past' ? 'No past events' : 'No events found'}
              text={tab() === 'mine' ? 'Host a trip, meetup or workshop for the community.' : 'Browse upcoming trips and events.'}
              action={tab() === 'mine' ? <button type="button" class="btn-primary btn-sm" onClick={() => navigate('/events/new')}>Create an event</button>
                : tab() !== 'discover' ? <button type="button" class="btn-primary btn-sm" onClick={() => setTab('discover')}>Discover events</button> : undefined} />
          }>
            <Show when={tab() === 'discover'}>
              <FeaturedEvent e={items.find((e) => e.featured) ?? items[0]} />
              <div class="px-[1.15rem] pt-3"><Chips items={E_CATS} value={type()} onChange={setType} /></div>
              <SectionHead title="Upcoming Events" href="/events" />
            </Show>
            <div class="divide-y divide-[#eceae4] px-[1.15rem]"><For each={items}>{(e) => <EventRow event={e} />}</For></div>
          </Show>
        )}
      </Async>
    </div>
  );
}

function FeaturedEvent(props: { e: EventView }) {
  const e = () => props.e;
  return (
    <div class="relative mx-[1.15rem] mt-3.5 h-[11.4rem] overflow-hidden rounded-[1.1rem] text-white">
      <img src={mediaUrl(e().image)} alt="" class="absolute inset-0 size-full object-cover" />
      <span class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
      <span class="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[0.8rem] font-medium text-ink-900">Featured Event</span>
      <div class="absolute inset-x-0 bottom-0 p-3.5">
        <h2 class="max-w-[75%] text-[1.5rem] leading-[1.05]">{e().title}</h2>
        <p class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.8rem] text-white/90">
          <span class="flex items-center gap-1"><CalendarDays size={12} /> {formatDate(e().startDate)}</span>
          <span class="flex items-center gap-1"><MapPin size={12} /> {e().online ? 'Online' : `${e().location.name}, ${e().location.country}`}</span>
          <span class="flex items-center gap-1"><Users size={12} /> {e().goingCount} going</span>
        </p>
        <div class="mt-1.5 flex items-end justify-between gap-3">
          <p class="line-clamp-2 flex-1 text-[0.8rem] leading-snug text-white/85">{e().summary}</p>
          <button type="button" class="press shrink-0 rounded-full border border-white/70 bg-black/25 px-3.5 py-1.5 text-[0.85rem] backdrop-blur" onClick={() => navigate(`/events/${e().slug}`)}>View Details</button>
        </div>
      </div>
    </div>
  );
}

type EventData = { event: EventView; organizer: PublicUser | null; community: Community | null; attendees: PublicUser[] };

export function EventDetail() {
  const slug = here().params.slug;
  const data = useData(() => api().events.get(slug));
  return (
    <div class="min-h-dvh pb-28">
      <Async data={data.data()} loading={data.loading()} error={data.error()} retry={() => data.reload()}>
        {(d: EventData) => (
          <>
            <div class="relative h-[40dvh]">
              <img src={mediaUrl(d.event.image)} alt="" class="absolute inset-0 size-full object-cover" />
              <span class="absolute inset-0 bg-gradient-to-t from-black/70 to-black/20" />
              <div class="absolute inset-x-0 top-0 flex justify-between px-4 pt-safe">
                <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white/85 shadow" aria-label="Back" onClick={() => back('/events')}><ChevronLeft size={22} /></button>
                <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white/85 shadow" aria-label="Share" onClick={() => shareLink(d.event.title, `/trips-events/${d.event.slug}`, d.event.summary)}><Share2 size={19} /></button>
              </div>
              <div class="absolute inset-x-0 bottom-0 p-4 text-white">
                <Show when={d.event.status === 'pending'}><span class="mb-2 inline-block rounded-full bg-gold-400 px-3 py-1 text-xs font-medium text-forest-950">Awaiting moderator review</span></Show>
                <p class="text-xs uppercase tracking-wider text-gold-300">{EVENT_TYPES.find((t) => t.id === d.event.type)?.label}</p>
                <h1 class="mt-1 text-[2rem] leading-tight">{d.event.title}</h1>
              </div>
            </div>
            <div class="space-y-3 px-4 pt-4 text-sm text-ink-700">
              <p class="flex items-center gap-2"><CalendarDays size={18} class="text-forest-700" /> {formatDateRange(d.event.startDate, d.event.endDate)} · {new Date(d.event.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              <p class="flex items-center gap-2">{d.event.online ? <Monitor size={18} class="text-forest-700" /> : <MapPin size={18} class="text-forest-700" />} {d.event.online ? 'Online event' : `${d.event.location.name}, ${d.event.location.country}`}</p>
              <p class="flex items-center gap-2"><Users size={18} class="text-forest-700" /> {d.event.goingCount} going · {Math.max(0, d.event.capacity - d.event.goingCount) === 1 ? "1 spot left" : `${Math.max(0, d.event.capacity - d.event.goingCount)} spots left`}</p>
              <p class="flex items-center gap-2"><Ticket size={18} class="text-forest-700" /> {formatMoney(d.event.price)}<Show when={d.event.price.amount > 0}><span class="text-xs text-ink-500">(paid on the day; no in-app payment in the beta)</span></Show></p>
            </div>
            <Show when={d.organizer}>
              <button type="button" class="mx-4 mt-5 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-[var(--shadow-card)]" onClick={() => navigate(`/u/${d.organizer!.username}`)}>
                <Avatar src={d.organizer!.avatar} name={d.organizer!.name} size={46} />
                <span><span class="block text-xs text-ink-500">Hosted by</span><span class="font-medium">{d.organizer!.name}</span></span>
              </button>
            </Show>
            <div class="px-4 pt-5">
              <h2 class="text-xl text-forest-900">About</h2>
              <p class="selectable mt-2 whitespace-pre-line leading-relaxed text-ink-700">{d.event.description}</p>
            </div>
            <Show when={d.attendees.length}>
              <div class="px-4 pt-5">
                <h2 class="text-xl text-forest-900">Who's going</h2>
                <div class="mt-3 flex -space-x-2"><For each={d.attendees.slice(0, 8)}>{(a) => <Avatar src={a.avatar} name={a.name} size={40} ring />}</For></div>
              </div>
            </Show>
            <Show when={d.community}>
              <button type="button" class="mx-4 mt-5 flex w-[calc(100%-2rem)] items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-[var(--shadow-card)]" onClick={() => navigate(`/communities/${d.community!.slug}`)}>
                <img src={mediaUrl(d.community!.image)} alt="" class="size-12 rounded-xl object-cover" />
                <span><span class="block text-xs text-ink-500">Community</span><span class="font-medium">{d.community!.name}</span></span>
              </button>
            </Show>
            <div class="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-cream-50/95 px-4 pb-safe pt-3 backdrop-blur">
              <div class="flex-1 pb-3"><p class="text-xs text-ink-500">Price</p><p class="font-display text-2xl text-forest-900">{formatMoney(d.event.price)}</p></div>
              <div class="pb-3"><RsvpButton event={d.event} onChange={(e) => data.mutate({ ...d, event: e })} /></div>
            </div>
          </>
        )}
      </Async>
    </div>
  );
}

export function EventNew() {
  const tomorrow = () => { const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0); return d.toISOString().slice(0, 16); };
  let values: EventInput & { startLocal: string; endLocal: string } = { title: '', description: '', type: '', startLocal: tomorrow(), endLocal: '', locationName: '', country: 'Guyana', online: false, price: 0, capacity: 20, image: '' };
  const [v, setV] = createSignal(values);
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [submitted, setSubmitted] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [uploading, setUploading] = createSignal(false);
  const toInput = (x: typeof values): EventInput => ({
    ...x, startDate: x.startLocal ? new Date(x.startLocal).toISOString() : '', endDate: x.endLocal ? new Date(x.endLocal).toISOString() : undefined,
  });
  const set = (k: keyof typeof values, val: unknown) => {
    values = { ...values, [k]: val };
    setV(values);
    if (submitted()) setErrors(validateEvent(toInput(values)));
  };
  async function cover() {
    try {
      setUploading(true);
      const [url] = await pickAndUpload({ source: 'gallery' });
      if (url) set('image', url);
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setUploading(false); }
  }
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    setSubmitted(true);
    const input = toInput(values);
    const errs = validateEvent(input);
    setErrors(errs);
    if (!isValid(errs)) { toast('Please fix the highlighted fields.', 'error'); return; }
    setBusy(true);
    try {
      const ev = await api().createEvent(input);
      toast('Event submitted. A moderator will review it before it goes live.');
      navigate(`/events/${ev.slug}`, { replace: true });
    } catch (er) {
      setErrors(fieldErrors(er));
      toast(errorMessage(er), 'error');
    } finally { setBusy(false); }
  }
  const inv = (k: string) => (errors()[k] ? 'true' : 'false');
  return (
    <div class="min-h-dvh pb-10">
      <AppHeader back="/events" plain actions={<span />} />
      <PageTitle title="Create Event" text="Host a trip, meetup or workshop." />
      <form class="space-y-4 px-4" onSubmit={submit} novalidate>
        <button type="button" class="relative grid h-44 w-full place-items-center overflow-hidden rounded-3xl border-2 border-dashed border-forest-700/30 bg-white text-forest-700" onClick={cover} disabled={uploading()}>
          <Show when={v().image} fallback={<span class="flex flex-col items-center gap-2 text-sm">{uploading() ? <Spinner /> : <ImagePlus size={30} />} Add a cover photo (optional)</span>}>
            <img src={mediaUrl(v().image)} alt="Event cover" class="absolute inset-0 size-full object-cover" />
            <span class="absolute bottom-3 right-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Change</span>
          </Show>
        </button>
        <Field label="Title" error={errors().title} count={[v().title!.length, APP_LIMITS.eventTitle]}>
          <input class="field" value={v().title} aria-invalid={inv('title')} placeholder="e.g. Sunrise hike to Kaieteur" onInput={(e) => set('title', e.currentTarget.value)} />
        </Field>
        <Field label="Type" error={errors().type}>
          <select class="field" aria-invalid={inv('type')} onChange={(e) => set('type', e.currentTarget.value)}>
            <option value="" selected={!v().type}>Choose a type</option>
            <For each={EVENT_TYPES}>{(t) => <option value={t.id} selected={v().type === t.id}>{t.label}</option>}</For>
          </select>
        </Field>
        <div class="grid grid-cols-2 gap-3">
          <Field label="Starts" error={errors().startDate}><input class="field px-3 text-sm" type="datetime-local" value={v().startLocal} aria-invalid={inv('startDate')} onInput={(e) => set('startLocal', e.currentTarget.value)} /></Field>
          <Field label="Ends (optional)" error={errors().endDate}><input class="field px-3 text-sm" type="datetime-local" value={v().endLocal} aria-invalid={inv('endDate')} onInput={(e) => set('endLocal', e.currentTarget.value)} /></Field>
        </div>
        <div class="flex items-center justify-between rounded-2xl bg-white px-4 py-3">
          <span class="flex items-center gap-2 text-sm"><Monitor size={18} /> Online event</span>
          <Toggle checked={!!v().online} onChange={(x) => set('online', x)} label="Online event" />
        </div>
        <Show when={!v().online}>
          <div class="grid grid-cols-[1.4fr_1fr] gap-3">
            <Field label="Location" error={errors().locationName}><input class="field" value={v().locationName} aria-invalid={inv('locationName')} placeholder="Venue or place" onInput={(e) => set('locationName', e.currentTarget.value)} /></Field>
            <Field label="Country" error={errors().country}><input class="field" value={v().country} aria-invalid={inv('country')} onInput={(e) => set('country', e.currentTarget.value)} /></Field>
          </div>
        </Show>
        <div class="grid grid-cols-2 gap-3">
          <Field label="Price (£, 0 = free)" error={errors().price}><input class="field" type="number" inputmode="decimal" min="0" value={v().price} aria-invalid={inv('price')} onInput={(e) => set('price', e.currentTarget.valueAsNumber)} /></Field>
          <Field label="Capacity" error={errors().capacity}><input class="field" type="number" inputmode="numeric" min="2" value={v().capacity} aria-invalid={inv('capacity')} onInput={(e) => set('capacity', e.currentTarget.valueAsNumber)} /></Field>
        </div>
        <Field label="Description" error={errors().description} count={[v().description!.length, APP_LIMITS.eventDescription]}>
          <textarea class="field min-h-32" value={v().description} aria-invalid={inv('description')} placeholder="What will people do? What should they bring?" onInput={(e) => set('description', e.currentTarget.value)} />
        </Field>
        <p class="flex gap-2 rounded-2xl bg-sand-200/60 p-3 text-xs text-ink-700"><Info size={16} class="shrink-0" /> New events are reviewed by a moderator before they appear publicly. Ticket payments aren't available in the beta.</p>
        <button type="submit" class="btn-primary w-full py-4" disabled={busy()}>{busy() ? <Spinner size={18} class="text-white" /> : 'Submit for review'}</button>
      </form>
    </div>
  );
}

