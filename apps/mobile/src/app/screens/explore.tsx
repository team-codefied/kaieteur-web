import { For, Show, createSignal, untrack } from 'solid-js';
import MapPin from '@lucide/solid/icons/map-pin';
import Star from '@lucide/solid/icons/star';
import SearchIcon from '@lucide/solid/icons/search';
import Compass from '@lucide/solid/icons/compass';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import Map from '@lucide/solid/icons/map';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Mountain from '@lucide/solid/icons/mountain';
import Footprints from '@lucide/solid/icons/footprints';
import Users from '@lucide/solid/icons/users';
import ArrowRight from '@lucide/solid/icons/arrow-right';
import SlidersHorizontal from '@lucide/solid/icons/sliders-horizontal';
import { compact, type Destination, type EventView, type Experience, type FeedPost, type PersonView } from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api } from '../lib/session.ts';
import { useData } from '../lib/data.ts';
import { AppHeader, HeaderIcon, SectionHead } from '../components/chrome.tsx';
import { Async, Avatar, Chips, Empty, SearchField, SkeletonRows, Spinner } from '../components/ui.tsx';
import { DestinationCard, EventRow, ExperienceCard, PersonRow, PostCard, SaveHeart } from '../components/cards.tsx';

type ExploreData = Awaited<ReturnType<ReturnType<typeof api>['explore']>>;

const X_CHIPS = [
  { id: 'all', label: 'All', icon: undefined },
  { id: 'places', label: 'Places', icon: <Mountain size={14} /> },
  { id: 'experiences', label: 'Experiences', icon: <Footprints size={14} /> },
  { id: 'people', label: 'People', icon: <Users size={14} /> },
  { id: 'events', label: 'Events', icon: <CalendarDays size={14} /> },
];
type XChip = 'all' | 'places' | 'experiences' | 'people' | 'events';

export function Explore() {
  const data = useData(() => api().explore());
  const events = useData<EventView[]>(async () => (await api().events.list({ sort: 'soonest', pageSize: 6 })).items);
  const [chip, setChip] = createSignal<XChip>('all');
  const [slide, setSlide] = createSignal(0);
  const show = (k: XChip) => chip() === 'all' || chip() === k;
  return (
    <div class="pb-6">
      <AppHeader actions={<>
        <HeaderIcon label="Places" onClick={() => setChip('places')}><MapPin size={17} /></HeaderIcon>
        <HeaderIcon label="Search and filters" onClick={() => navigate('/search')}><SlidersHorizontal size={17} /></HeaderIcon>
      </>} />
      <div class="px-[1.15rem] pb-1">
        <h1 class="text-[1.95rem] leading-tight text-ink-900">Explore</h1>
        <p class="mt-1 text-[0.9rem] leading-snug text-ink-500">Discover breathtaking places, experiences and stories from a global community.</p>
        <button type="button" class="mt-3.5 flex w-full items-center gap-2.5 rounded-full border border-[#e3e1db] bg-white/70 px-3.5 py-[0.7rem] text-left text-[0.95rem] text-ink-500" onClick={() => navigate('/search')}>
          <SearchIcon size={16} class="text-ink-900" /> Search places, people, experiences...
        </button>
        <div class="mt-3"><Chips items={X_CHIPS} value={chip()} onChange={setChip} /></div>
      </div>
      <Async data={data.data()} loading={data.loading()} error={data.error()} retry={() => data.reload()} skeleton={<SkeletonRows image count={4} />}>
        {(d: ExploreData) => (
          <>
            <Show when={(chip() === 'all' || chip() === 'places') && d.featured[0]}>
              <div class="px-[1.15rem] pt-2.5">
                <div class="relative h-[11.6rem] overflow-hidden rounded-[1.1rem] text-white">
                  <img src={mediaUrl(d.featured[Math.min(slide(), d.featured.length - 1)].image)} alt="" class="absolute inset-0 size-full object-cover" />
                  <span class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
                  <span class="absolute right-3.5 top-3 flex items-center gap-1 text-[0.85rem]"><MapPin size={13} /> {d.featured[Math.min(slide(), d.featured.length - 1)].country}</span>
                  <span class="absolute inset-x-0 bottom-0 p-3.5">
                    <span class="block text-[0.62rem] uppercase tracking-[0.14em] text-white/80">Featured Destination</span>
                    <span class="mt-0.5 block font-display text-[1.7rem] leading-tight">{d.featured[Math.min(slide(), d.featured.length - 1)].name}</span>
                    <span class="block text-[0.85rem] text-white/85">{d.featured[Math.min(slide(), d.featured.length - 1)].description.split('.')[0]}</span>
                    <span class="mt-2.5 flex items-center justify-between">
                      <button type="button" class="press inline-flex items-center gap-1.5 rounded-full border border-white/70 bg-black/20 px-3.5 py-[0.4rem] text-[0.85rem] backdrop-blur" onClick={() => navigate(`/destination/${d.featured[Math.min(slide(), d.featured.length - 1)].slug}`)}>Explore Now <ArrowRight size={13} /></button>
                      <Show when={d.featured.length > 1}>
                        <span class="flex gap-1.5" role="tablist" aria-label="Featured destinations">
                          <For each={d.featured.slice(0, 5)}>{(_, i) => <button type="button" role="tab" aria-label={`Featured ${i() + 1}`} aria-selected={slide() === i() ? 'true' : 'false'} class={`size-[0.42rem] rounded-full ${slide() === i() ? 'bg-white' : 'bg-white/45'}`} onClick={() => setSlide(i())} />}</For>
                        </span>
                      </Show>
                    </span>
                  </span>
                </div>
              </div>
            </Show>
            <Show when={show('places')}>
              <SectionHead title="Trending Destinations" href="/search" />
              <div class="flex gap-[0.6rem] overflow-x-auto px-[1.15rem] scrollbar-none"><For each={d.trending}>{(x) => <DestinationCard d={x} />}</For></div>
            </Show>
            <Show when={show('experiences')}>
              <SectionHead title="Popular Experiences" href="/search" />
              <div class="flex gap-[0.6rem] overflow-x-auto px-[1.15rem] scrollbar-none"><For each={d.experiences}>{(x) => <ExperienceCard x={x} />}</For></div>
            </Show>
            <Show when={show('events') && (events.data()?.length ?? 0) > 0}>
              <SectionHead title="Upcoming Events" href="/events" />
              <div class="divide-y divide-[#eceae4] px-[1.15rem]"><For each={(events.data() ?? []).slice(0, chip() === 'events' ? 6 : 2)}>{(e) => <EventRow event={e} />}</For></div>
            </Show>
            <Show when={show('people') && d.people.length > 0}>
              <SectionHead title="Meet Amazing People" href="/search" />
              <div class="flex gap-3.5 overflow-x-auto px-[1.15rem] scrollbar-none">
                <For each={d.people.slice(0, 8)}>
                  {(p) => (
                    <button type="button" class="flex w-[4.6rem] shrink-0 flex-col items-center" onClick={() => navigate(p.isMe ? '/profile' : `/u/${p.username}`)}>
                      <span class="flex overflow-hidden rounded-full border-2 border-forest-800 leading-none"><Avatar src={p.avatar} name={p.name} size={55} /></span>
                      <span class="mt-1 w-full truncate text-center text-[0.85rem] font-medium text-ink-900">{p.name.split(' ')[0]}</span>
                      <span class="w-full truncate text-center text-[0.66rem] text-ink-500">@{p.username}</span>
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </>
        )}
      </Async>
    </div>
  );
}

type SearchData = Awaited<ReturnType<ReturnType<typeof api>['search']>>;
const S_TABS = ['All', 'Places', 'People', 'Events'] as const;

export function Search() {
  const [q, setQ] = createSignal(here().query.get('q') ?? '');
  const [term, setTerm] = createSignal(untrack(q));
  const [tab, setTab] = createSignal<(typeof S_TABS)[number]>('All');
  let t: ReturnType<typeof setTimeout>;
  const onInput = (v: string) => { setQ(v); clearTimeout(t); t = setTimeout(() => setTerm(v.trim()), 300); };
  const results = useData(() => (term().length >= 2 ? api().search(term()) : Promise.resolve(null as SearchData | null)), () => term());
  const show = (k: string) => tab() === 'All' || tab() === k;
  return (
    <div class="min-h-dvh pb-8">
      <div class="sticky top-0 z-30 flex items-center gap-2 bg-cream-100/95 px-4 pb-3 pt-safe backdrop-blur">
        <button type="button" class="grid size-11 shrink-0 place-items-center rounded-full bg-white shadow" aria-label="Back" onClick={() => back('/explore')}><ChevronLeft size={22} /></button>
        <div class="flex-1"><SearchField value={q()} onInput={onInput} onSubmit={() => setTerm(q().trim())} placeholder="Search destinations, people, events" autofocus /></div>
      </div>
      <div class="flex gap-2 overflow-x-auto px-4 pb-2 scrollbar-none">
        <For each={S_TABS}>{(x) => <button type="button" class="chip" aria-pressed={tab() === x ? 'true' : 'false'} onClick={() => setTab(x)}>{x}</button>}</For>
      </div>
      <Show when={term().length >= 2} fallback={<Empty icon={<Compass size={28} />} title="Search Kaieteur" text="Type at least 2 characters to find places, experiences, people and events." />}>
        <Async data={results.data()} loading={results.loading()} error={results.error()} retry={() => results.reload()} skeleton={<div class="grid place-items-center py-16"><Spinner /></div>}>
          {(r: SearchData | null) => {
            const total = () => (r ? r.destinations.length + r.experiences.length + r.people.length + r.events.length : 0);
            return (
              <Show when={r && total()} fallback={<Empty icon={<SearchIcon size={28} />} title="No results" text={`Nothing matched “${term()}”. Try a different word.`} />}>
                <Show when={show('Places') && (r!.destinations.length || r!.experiences.length)}>
                  <h2 class="px-4 pt-4 font-sans text-sm font-semibold text-ink-700">Places & experiences</h2>
                  <div class="flex gap-3 overflow-x-auto px-4 pt-2 scrollbar-none">
                    <For each={r!.destinations}>{(d: Destination) => <DestinationCard d={d} />}</For>
                    <For each={r!.experiences}>{(x: Experience) => <ExperienceCard x={x} />}</For>
                  </div>
                </Show>
                <Show when={show('People') && r!.people.length}>
                  <h2 class="px-4 pt-5 font-sans text-sm font-semibold text-ink-700">People</h2>
                  <div class="divide-y divide-line px-4"><For each={r!.people}>{(p: PersonView) => <PersonRow person={p} />}</For></div>
                </Show>
                <Show when={show('Events') && r!.events.length}>
                  <h2 class="px-4 pt-5 font-sans text-sm font-semibold text-ink-700">Events & trips</h2>
                  <div class="divide-y divide-line px-4"><For each={r!.events}>{(e: EventView) => <EventRow event={e} />}</For></div>
                </Show>
              </Show>
            );
          }}
        </Async>
      </Show>
    </div>
  );
}

type DestData = Awaited<ReturnType<ReturnType<typeof api>['destination']>>;

export function DestinationScreen() {
  const slug = here().params.slug;
  const data = useData(() => api().destination(slug));
  return (
    <div class="min-h-dvh pb-10">
      <Async data={data.data()} loading={data.loading()} error={data.error()} retry={() => data.reload()}>
        {(d: DestData) => (
          <>
            <div class="relative h-[44dvh]">
              <img src={mediaUrl(d.destination.image)} alt="" class="absolute inset-0 size-full object-cover" />
              <span class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
              <div class="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-safe">
                <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white/85 text-forest-900 shadow" aria-label="Back" onClick={() => back('/explore')}><ChevronLeft size={22} /></button>
                <SaveHeart kind="destination" id={d.destination.id} saved={!!d.destination.saved} class="mt-2 size-11" />
              </div>
              <div class="absolute inset-x-0 bottom-0 p-5 text-white">
                <h1 class="text-[2.6rem] leading-none">{d.destination.name}</h1>
                <p class="mt-2 flex items-center gap-1.5 text-sm text-white/85"><MapPin size={15} /> {d.destination.region}, {d.destination.country}</p>
                <Show when={d.destination.reviews > 0}><p class="mt-1 flex items-center gap-1.5 text-sm"><Star size={14} class="fill-gold-400 text-gold-400" /> {d.destination.rating.toFixed(1)} · {compact(d.destination.reviews)} reviews</p></Show>
              </div>
            </div>
            <div class="px-4 pt-5">
              <p class="selectable leading-relaxed text-ink-700">{d.destination.description}</p>
              <div class="mt-3 flex flex-wrap gap-2"><For each={d.destination.tags}>{(t) => <span class="rounded-full bg-forest-100 px-3 py-1 text-xs text-forest-800">{t}</span>}</For></div>
              <button type="button" class="btn-primary mt-5 w-full" onClick={() => navigate(`/trips?destination=${encodeURIComponent(d.destination.name)}`)}><CalendarDays size={18} /> Plan a trip here</button>
            </div>
            <Show when={d.experiences.length}>
              <SectionHead title="Experiences" />
              <div class="flex gap-3 overflow-x-auto px-4 scrollbar-none"><For each={d.experiences}>{(x) => <ExperienceCard x={x} />}</For></div>
            </Show>
            <Show when={d.events.length}>
              <SectionHead title="Upcoming Trips & Events" />
              <div class="divide-y divide-line px-4"><For each={d.events}>{(e) => <EventRow event={e} />}</For></div>
            </Show>
            <SectionHead title="From the Community" />
            <Show when={d.posts.length} fallback={<p class="px-4 text-sm text-ink-500">No posts about {d.destination.name} yet.</p>}>
              <div class="space-y-4"><For each={d.posts}>{(p: FeedPost) => <PostCard post={p} />}</For></div>
            </Show>
          </>
        )}
      </Async>
    </div>
  );
}

/** One experience, laid out like a destination. Built from the public lists, so it needs no extra endpoint. */
export function ExperienceScreen() {
  const slug = here().params.slug;
  const data = useData(async () => {
    const [experiences, destinations, saved] = await Promise.all([api().destinations.experiences(), api().destinations.list(), api().explore()]);
    const experience = experiences.find((x) => x.slug === slug);
    if (!experience) throw new Error('That experience is no longer available.');
    return {
      experience: { ...experience, saved: !!saved.experiences.find((x) => x.id === experience.id)?.saved },
      destination: destinations.find((d) => d.id === experience.destinationId),
    };
  });
  return (
    <div class="min-h-dvh pb-10">
      <Async data={data.data()} loading={data.loading()} error={data.error()} retry={() => data.reload()}>
        {(d: { experience: Experience & { saved?: boolean }; destination?: Destination }) => (
          <>
            <div class="relative h-[44dvh]">
              <img src={mediaUrl(d.experience.image)} alt="" class="absolute inset-0 size-full object-cover" />
              <span class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
              <div class="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-safe">
                <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white/85 text-forest-900 shadow" aria-label="Back" onClick={() => back('/explore')}><ChevronLeft size={22} /></button>
                <SaveHeart kind="experience" id={d.experience.id} saved={!!d.experience.saved} class="mt-2 size-11" />
              </div>
              <div class="absolute inset-x-0 bottom-0 p-5 text-white">
                <h1 class="text-[2.2rem] leading-none">{d.experience.title}</h1>
                <Show when={d.destination}>{(p) => <p class="mt-2 flex items-center gap-1.5 text-sm text-white/85"><MapPin size={15} /> {p().name}, {p().country}</p>}</Show>
                <Show when={d.experience.rating > 0}><p class="mt-1 flex items-center gap-1.5 text-sm"><Star size={14} class="fill-gold-400 text-gold-400" /> {d.experience.rating.toFixed(1)}<Show when={d.experience.interested > 0}> · {compact(d.experience.interested)} interested</Show></p></Show>
              </div>
            </div>
            <div class="px-4 pt-5">
              <p class="selectable leading-relaxed text-ink-700">{d.experience.description}</p>
              <div class="mt-3 flex flex-wrap gap-2"><For each={d.experience.tags}>{(t) => <span class="rounded-full bg-forest-100 px-3 py-1 text-xs text-forest-800">{t}</span>}</For></div>
              <Show when={d.destination}>
                {(p) => (
                  <>
                    <button type="button" class="btn-primary mt-5 w-full" onClick={() => navigate(`/trips?destination=${encodeURIComponent(p().name)}`)}><CalendarDays size={18} /> Plan a trip here</button>
                    <button type="button" class="btn-ghost mt-2 w-full" onClick={() => navigate(`/destination/${p().slug}`)}><MapPin size={18} /> About {p().name}</button>
                  </>
                )}
              </Show>
            </div>
          </>
        )}
      </Async>
    </div>
  );
}
