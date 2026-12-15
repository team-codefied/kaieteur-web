import { For, Show, createSignal } from 'solid-js';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Users from '@lucide/solid/icons/users';
import MapPin from '@lucide/solid/icons/map-pin';
import Sparkles from '@lucide/solid/icons/sparkles';
import Save from '@lucide/solid/icons/save';
import Trash2 from '@lucide/solid/icons/trash';
import Info from '@lucide/solid/icons/info';
import ImagePlus from '@lucide/solid/icons/image-plus';
import X from '@lucide/solid/icons/x';
import Megaphone from '@lucide/solid/icons/megaphone';
import CircleCheck from '@lucide/solid/icons/circle-check';
import Share2 from '@lucide/solid/icons/share-2';
import ChevronDown from '@lucide/solid/icons/chevron-down';
import Compass from '@lucide/solid/icons/compass';
import Heart from '@lucide/solid/icons/heart';
import Briefcase from '@lucide/solid/icons/briefcase-business';
import ListIcon from '@lucide/solid/icons/list';
import Check from '@lucide/solid/icons/check';
import Plus from '@lucide/solid/icons/plus';
import ArrowRight from '@lucide/solid/icons/arrow-right';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import CircleHelp from '@lucide/solid/icons/circle-question-mark';
import MousePointer2 from '@lucide/solid/icons/mouse-pointer-2';
import Pencil from '@lucide/solid/icons/pencil';
import Globe from '@lucide/solid/icons/globe';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import ThumbsUp from '@lucide/solid/icons/thumbs-up';
import MessageCircle from '@lucide/solid/icons/message-circle';
import ImageIcon from '@lucide/solid/icons/image';
import {
  APP_LIMITS, INTERESTS, formatDateRange, isValid, validateAd, validateTripRequest,
  type Ad, type AdInput, type Destination, type Experience, type Trip, type TripDay, type TripRequest,
} from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api, me } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { pickAndUpload } from '../lib/images.ts';
import { shareLink, tap, toast } from '../lib/ui.ts';
import { HeaderIcon, SectionHead } from '../components/chrome.tsx';
import { Async, Avatar, Field, Logo, Sheet, SkeletonRows, Spinner, useConfirm } from '../components/ui.tsx';
import { DestinationCard, ExperienceCard } from '../components/cards.tsx';

type Plan = Awaited<ReturnType<ReturnType<typeof api>['trips']['generate']>>;
const iso = (d: Date) => d.toISOString().slice(0, 10);

function DayList(props: { days: TripDay[] }) {
  return (
    <ol class="relative space-y-4 border-l-2 border-dashed border-forest-700/25 pl-5">
      <For each={props.days}>
        {(d) => (
          <li class="relative">
            <span class="absolute -left-[1.95rem] top-3 grid size-7 place-items-center rounded-full bg-forest-700 text-xs font-semibold text-white">{d.day}</span>
            <div class="flex gap-3 rounded-2xl bg-white p-3 shadow-[var(--shadow-card)]">
              <img src={mediaUrl(d.image)} alt="" loading="lazy" class="size-20 shrink-0 rounded-xl object-cover" />
              <div class="min-w-0">
                <p class="text-xs font-medium uppercase tracking-wide text-gold-600">Day {d.day}</p>
                <p class="font-medium text-ink-900">{d.title}</p>
                <p class="mt-0.5 text-sm leading-snug text-ink-500">{d.description}</p>
              </div>
            </div>
          </li>
        )}
      </For>
    </ol>
  );
}

export function Trips() {
  const start = new Date(Date.now() + 14 * 864e5);
  let values: TripRequest = { destination: here().query.get('destination') ?? '', startDate: iso(start), endDate: iso(new Date(+start + 4 * 864e5)), travellers: 2, interests: ['Nature', 'Adventure'] };
  const [v, setV] = createSignal(values);
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [plan, setPlan] = createSignal<Plan | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [saving, setSaving] = createSignal(false);
  const saved = useData(() => api().trips.list());
  const set = (k: keyof TripRequest, val: unknown) => { values = { ...values, [k]: val }; setV(values); if (Object.keys(errors()).length) setErrors(validateTripRequest(values)); };

  async function generate(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    const errs = validateTripRequest(values);
    setErrors(errs);
    if (!isValid(errs)) return;
    setBusy(true);
    try {
      setPlan(await api().trips.generate(values));
      requestAnimationFrame(() => document.getElementById('plan')?.scrollIntoView({ behavior: 'smooth' }));
    } catch (er) { setErrors(fieldErrors(er)); toast(errorMessage(er), 'error'); } finally { setBusy(false); }
  }
  async function save() {
    const p = plan();
    if (!p || saving()) return;
    setSaving(true);
    try {
      const t = await api().trips.save({ ...values, title: p.title, days: p.days });
      toast('Trip saved.');
      navigate(`/trips/${t.id}`);
    } catch (er) { toast(errorMessage(er), 'error'); } finally { setSaving(false); }
  }
  const inv = (k: string) => (errors()[k] ? 'true' : 'false');
  const [tab, setTab] = createSignal<'plan' | 'itineraries' | 'saved' | 'mine'>('plan');
  const [sheet, setSheet] = createSignal<'' | 'dates' | 'travellers' | 'interests'>('');
  const explore = useData(() => api().explore());
  const savedItems = useData(() => (tab() === 'saved' ? api().me.saved() : Promise.resolve(null)), () => tab());
  const short = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const days = (): TripDay[] => plan()?.days ?? saved.data()?.[0]?.days ?? [];
  const recs = () => plan()?.recommendations ?? explore.data()?.experiences ?? [];
  const TABS = [
    { id: 'plan', label: 'Plan Trip', icon: <MapPin size={14} /> },
    { id: 'itineraries', label: 'Itineraries', icon: <ListIcon size={14} /> },
    { id: 'saved', label: 'Saved Trips', icon: <Heart size={14} /> },
    { id: 'mine', label: 'My Trips', icon: <Briefcase size={14} /> },
  ] as const;

  const TripList = (p: { list: Trip[] }) => (
    <div class="space-y-2.5 px-[1.15rem] pt-3">
      <For each={p.list}>
        {(t) => (
          <button type="button" class="press flex w-full items-center gap-3 rounded-[1rem] border border-[#eeece6] bg-white p-2.5 text-left" onClick={() => navigate(`/trips/${t.id}`)}>
            <img src={mediaUrl(t.days[0]?.image)} alt="" class="size-[3.6rem] rounded-[0.8rem] object-cover" />
            <span class="min-w-0"><span class="block truncate text-[1rem] font-semibold">{t.title}</span><span class="text-[0.8rem] text-ink-500">{formatDateRange(t.startDate, t.endDate)} · {t.days.length} days</span></span>
          </button>
        )}
      </For>
    </div>
  );

  return (
    <div class="pb-6">
      <div class="relative h-[18rem] overflow-hidden text-white">
        <img src="/media/c-adventure-mountains.webp" alt="" class="absolute inset-0 size-full object-cover" />
        <span class="absolute inset-0 bg-gradient-to-b from-white/85 via-black/10 via-[38%] to-black/65" />
        <div class="absolute inset-x-0 top-0 flex items-center justify-between px-[1.15rem] pt-safe">
          <Logo />
          <button type="button" class="press rounded-full" aria-label="Your profile" onClick={() => navigate('/profile')}><Avatar src={me()?.avatar} name={me()?.name} size={34} /></button>
        </div>
        <span class="pointer-events-none absolute bottom-[6.2rem] right-[1.4rem] -rotate-6 font-script text-[1.5rem] leading-[1.05] text-white/95">Plan.<br />Explore.<br />Belong.</span>
        <div class="absolute bottom-[4.4rem] left-[1.15rem]">
          <h1 class="text-[2.1rem] leading-none">Trip Planner</h1>
          <p class="mt-1 text-[0.95rem] text-white/90">Plan your next adventure, your way.</p>
        </div>
      </div>
      <div class="relative -mt-9 rounded-t-[1.9rem] bg-paper pb-1 pt-3">
        <div class="mx-[1.15rem]"><div role="tablist" class="flex gap-1 rounded-full bg-[#ecefea] p-[0.22rem]">
          <For each={TABS}>{(t) => <button type="button" role="tab" aria-selected={tab() === t.id ? 'true' : 'false'} class={`press flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full px-1.5 py-[0.6rem] text-[0.82rem] ${tab() === t.id ? 'bg-forest-800 font-medium text-white' : 'text-ink-700'}`} onClick={() => { tap(); setTab(t.id); }}>{t.icon}{t.label}</button>}</For>
        </div></div>

        <Show when={tab() === 'plan'}>
          <form class="mx-[1.15rem] mt-3 rounded-[1.1rem] border border-[#eeece6] bg-white/80 p-3" onSubmit={generate} novalidate>
            <div class="grid grid-cols-2 gap-2.5">
              <label class="block rounded-[0.85rem] border border-[#e3e1db] px-3 py-2">
                <span class="block text-[0.7rem] text-ink-500">Where do you want to go?</span>
                <span class="flex items-center gap-1.5"><MapPin size={14} class="shrink-0 text-forest-800" />
                  <input class="w-full min-w-0 bg-transparent text-[0.9rem] font-medium outline-none placeholder:font-normal placeholder:text-ink-500/70" value={v().destination} placeholder="Kaieteur Falls, Guyana" aria-label="Destination" aria-invalid={inv('destination')} onInput={(e) => set('destination', e.currentTarget.value)} />
                  <Show when={v().destination}><button type="button" class="shrink-0 text-ink-500" aria-label="Clear destination" onClick={() => set('destination', '')}><X size={14} /></button></Show>
                </span>
              </label>
              <button type="button" class="press block rounded-[0.85rem] border border-[#e3e1db] px-3 py-2 text-left" onClick={() => setSheet('dates')}>
                <span class="block text-[0.7rem] text-ink-500">Travel Dates</span>
                <span class="flex items-center gap-1.5"><CalendarDays size={14} class="shrink-0 text-forest-800" /><span class="truncate text-[0.82rem] font-medium">{short(v().startDate)} – {short(v().endDate)}</span></span>
              </button>
              <button type="button" class="press block rounded-[0.85rem] border border-[#e3e1db] px-3 py-2 text-left" onClick={() => setSheet('travellers')}>
                <span class="block text-[0.7rem] text-ink-500">Travelers</span>
                <span class="flex items-center gap-1.5"><Users size={14} class="shrink-0 text-forest-800" /><span class="flex-1 text-[0.9rem] font-medium">{v().travellers} Adult{v().travellers > 1 ? 's' : ''}</span><ChevronDown size={14} /></span>
              </button>
              <button type="button" class="press block rounded-[0.85rem] border border-[#e3e1db] px-3 py-2 text-left" onClick={() => setSheet('interests')}>
                <span class="block text-[0.7rem] text-ink-500">Interests (Optional)</span>
                <span class="flex items-center gap-1.5"><Compass size={14} class="shrink-0 text-forest-800" /><span class="min-w-0 flex-1 truncate text-[0.82rem] font-medium">{v().interests.join(', ') || 'Choose'}</span><ChevronDown size={14} /></span>
              </button>
            </div>
            <For each={Object.values(errors())}>{(m) => <p class="field-error" role="alert">{m}</p>}</For>
            <button type="submit" class="press mt-3 flex h-[2.9rem] w-full items-center justify-center gap-2 rounded-full bg-forest-800 text-[1rem] font-medium text-white shadow-[0_10px_22px_-12px_rgb(13_67_53/0.9)] disabled:opacity-70" disabled={busy()}>{busy() ? <Spinner size={18} class="text-white" /> : <><Sparkles size={15} /> Generate My Trip</>}</button>
            <p class="mt-2 flex items-start justify-center gap-1.5 text-center text-[0.72rem] leading-snug text-ink-500"><Info size={12} class="mt-px shrink-0" /> Beta: itineraries are built from templates using our destination data, not a live AI model.</p>
          </form>

          <Show when={plan()}>
            <div class="flex items-center justify-end gap-2 px-[1.15rem] pt-3">
              <button type="button" class="press rounded-full border border-[#d9d7d0] bg-white px-4 py-2 text-[0.88rem]" onClick={() => setPlan(null)}>Start over</button>
              <button type="button" class="press inline-flex items-center gap-1.5 rounded-full bg-forest-800 px-4 py-2 text-[0.88rem] text-white disabled:opacity-60" disabled={saving()} onClick={save}>{saving() ? <Spinner size={14} class="text-white" /> : <><Save size={14} /> Save trip</>}</button>
            </div>
          </Show>
          <div id="plan"><SectionHead title="Your Trip Itinerary" text="A day-by-day plan for an unforgettable experience." href="/trips" action="View All" /></div>
          <Show when={days().length} fallback={<p class="px-[1.15rem] text-[0.88rem] text-ink-500">Generate a trip above to see your day-by-day plan here.</p>}>
            <div class="flex gap-2.5 overflow-x-auto px-[1.15rem] scrollbar-none">
              <For each={days()}>{(d) => (
                <div class="w-[8.3rem] shrink-0 overflow-hidden rounded-[0.9rem] border border-[#eeece6] bg-white">
                  <img src={mediaUrl(d.image)} alt="" loading="lazy" class="h-[5.4rem] w-full object-cover" />
                  <div class="p-2"><p class="text-[0.68rem] text-ink-500">Day {d.day}</p><p class="line-clamp-2 text-[0.85rem] font-semibold leading-tight">{d.title}</p><p class="mt-0.5 line-clamp-2 text-[0.7rem] leading-snug text-ink-500">{d.description}</p></div>
                </div>
              )}</For>
            </div>
          </Show>
          <SectionHead title="Recommended for Your Trip" text="Handpicked experiences, stays and tips." href="/explore" action="See All" />
          <div class="flex gap-2.5 overflow-x-auto px-[1.15rem] scrollbar-none"><For each={recs().slice(0, 6)}>{(x) => <ExperienceCard x={x} />}</For></div>
          <div class="mx-[1.15rem] mt-4 flex items-center gap-3 rounded-[1rem] bg-forest-800 p-3 text-white">
            <span class="grid size-9 place-items-center rounded-full bg-white/15"><MapPin size={18} /></span>
            <div class="min-w-0 flex-1"><p class="font-display text-[1.05rem] leading-tight">Travel Smarter</p><p class="text-[0.75rem] text-white/75">Get offline maps, packing lists and travel tips.</p></div>
            <button type="button" class="press shrink-0 rounded-full bg-white/90 px-3 py-1.5 text-[0.8rem] font-medium text-forest-900" onClick={() => navigate('/more')}>View Travel Tools</button>
          </div>
        </Show>

        <Show when={tab() === 'itineraries'}>
          <Async data={saved.data()} loading={saved.loading()} error={saved.error()} retry={() => saved.reload()} skeleton={<SkeletonRows image count={2} />}>
            {(list: Trip[]) => (
              <Show when={list.length || plan()} fallback={<p class="px-[1.15rem] pt-4 text-[0.9rem] text-ink-500">Your day-by-day plans appear here once you generate and save a trip.</p>}>
                <Show when={plan()}><div class="px-[1.15rem] pt-4"><h2 class="text-[1.2rem]">{plan()!.title}</h2><div class="mt-3"><DayList days={plan()!.days} /></div></div></Show>
                <TripList list={list} />
              </Show>
            )}
          </Async>
        </Show>
        <Show when={tab() === 'saved'}>
          <Async data={savedItems.data() ?? undefined} loading={savedItems.loading()} error={savedItems.error()} retry={() => savedItems.reload()}>
            {(sv: { destinations: Destination[]; experiences: Experience[] }) => (
              <Show when={sv.destinations.length || sv.experiences.length} fallback={<p class="px-[1.15rem] pt-4 text-[0.9rem] text-ink-500">Tap the heart on a place or experience in Explore to save it for a trip.</p>}>
                <div class="flex flex-wrap gap-2.5 px-[1.15rem] pt-4"><For each={sv.destinations}>{(d) => <DestinationCard d={{ ...d, saved: true }} />}</For><For each={sv.experiences}>{(x) => <ExperienceCard x={{ ...x, saved: true }} />}</For></div>
              </Show>
            )}
          </Async>
        </Show>
        <Show when={tab() === 'mine'}>
          <Async data={saved.data()} loading={saved.loading()} error={saved.error()} retry={() => saved.reload()} skeleton={<SkeletonRows image count={2} />}>
            {(list: Trip[]) => <Show when={list.length} fallback={<p class="px-[1.15rem] pt-4 text-[0.9rem] text-ink-500">Trips you save appear here.</p>}><TripList list={list} /></Show>}
          </Async>
        </Show>
      </div>

      <Sheet open={sheet() === 'dates'} onClose={() => setSheet('')} title="Travel dates">
        <div class="grid grid-cols-2 gap-3 px-4 pb-6">
          <Field label="From" error={errors().startDate}><input class="field px-3 text-sm" type="date" min={iso(new Date())} value={v().startDate} aria-invalid={inv('startDate')} onInput={(e) => set('startDate', e.currentTarget.value)} /></Field>
          <Field label="To" error={errors().endDate}><input class="field px-3 text-sm" type="date" min={v().startDate} value={v().endDate} aria-invalid={inv('endDate')} onInput={(e) => set('endDate', e.currentTarget.value)} /></Field>
          <button type="button" class="btn-primary col-span-2" onClick={() => setSheet('')}>Done</button>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'travellers'} onClose={() => setSheet('')} title="Travellers">
        <div class="px-4 pb-6">
          <div class="flex items-center gap-3">
            <button type="button" class="grid size-11 place-items-center rounded-full bg-forest-100 text-xl text-forest-800" aria-label="Fewer travellers" onClick={() => set('travellers', Math.max(1, v().travellers - 1))}>−</button>
            <span class="flex flex-1 items-center justify-center gap-2 text-lg"><Users size={18} /> {v().travellers}</span>
            <button type="button" class="grid size-11 place-items-center rounded-full bg-forest-100 text-xl text-forest-800" aria-label="More travellers" onClick={() => set('travellers', Math.min(APP_LIMITS.travellers, v().travellers + 1))}>+</button>
          </div>
          <Show when={errors().travellers}><p class="field-error">{errors().travellers}</p></Show>
          <button type="button" class="btn-primary mt-4 w-full" onClick={() => setSheet('')}>Done</button>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'interests'} onClose={() => setSheet('')} title="Interests">
        <div class="px-4 pb-6">
          <div class="flex flex-wrap gap-2"><For each={INTERESTS}>{(i) => <button type="button" class="chip" aria-pressed={v().interests.includes(i.id) ? 'true' : 'false'} onClick={() => { tap(); set('interests', v().interests.includes(i.id) ? v().interests.filter((x) => x !== i.id) : [...v().interests, i.id]); }}>{i.id}</button>}</For></div>
          <button type="button" class="btn-primary mt-4 w-full" onClick={() => setSheet('')}>Done</button>
        </div>
      </Sheet>
    </div>
  );
}

export function TripDetail() {
  const id = here().params.id;
  const trip = useData(() => api().trips.get(id));
  const confirm = useConfirm();
  async function remove() {
    if (!(await confirm.ask('Delete this trip?', 'The itinerary will be removed from My Trips.', 'Delete trip'))) return;
    try { await api().trips.remove(id); toast('Trip deleted.'); back('/trips'); } catch (e) { toast(errorMessage(e), 'error'); }
  }
  return (
    <div class="min-h-dvh pb-10">
      <Async data={trip.data()} loading={trip.loading()} error={trip.error()} retry={() => trip.reload()}>
        {(t: Trip) => (
          <>
            <div class="relative h-60">
              <img src={mediaUrl(t.days[0]?.image)} alt="" class="absolute inset-0 size-full object-cover" />
              <span class="absolute inset-0 bg-gradient-to-t from-black/75 to-black/20" />
              <div class="absolute inset-x-0 top-0 flex justify-between px-4 pt-safe">
                <HeaderIcon label="Back" onClick={() => back('/trips')}><ChevronLeft size={22} /></HeaderIcon>
                <div class="flex gap-2">
                  <HeaderIcon label="Share" onClick={() => shareLink(t.title, '/trips-events', `My Kaieteur trip: ${t.title}`)}><Share2 size={19} /></HeaderIcon>
                  <HeaderIcon label="Delete trip" onClick={remove}><Trash2 size={19} /></HeaderIcon>
                </div>
              </div>
              <div class="absolute inset-x-0 bottom-0 p-4 text-white">
                <h1 class="text-[2rem] leading-tight">{t.title}</h1>
                <p class="mt-1 flex items-center gap-1.5 text-sm text-white/85"><CalendarDays size={15} /> {formatDateRange(t.startDate, t.endDate)} · <Users size={15} /> {t.travellers}</p>
              </div>
            </div>
            <div class="px-4 pt-6"><DayList days={t.days} /></div>
            {confirm.view()}
          </>
        )}
      </Async>
    </div>
  );
}

// ── Ads ─────────────────────────────────────────────────────────────────
const GOALS = [
  { id: 'app-installs', label: 'Get App Installs', text: 'Grow your user base', icon: <Users size={17} /> },
  { id: 'website-traffic', label: 'Increase Website Traffic', text: 'Drive visitors to your site', icon: <MousePointer2 size={17} /> },
  { id: 'event-signups', label: 'Boost Event Signups', text: 'Get more people to join', icon: <CalendarDays size={17} /> },
  { id: 'community-growth', label: 'Grow Community', text: 'Increase community members', icon: <Users size={17} /> },
];
const SAMPLE_AD_IMAGE = '/media/splash-falls.webp';
const STEPS = ['Ad Setup', 'Audience', 'Budget', 'Review'];
const LOCATIONS = ['Guyana', 'United Kingdom', 'United States', 'Canada', 'Brazil', 'Caribbean', 'Europe'];

function AdPreview(props: { v: AdInput; platform: string }) {
  const install = () => props.v.goal === 'app-installs';
  const img = () => props.v.media?.[0];
  return (
    <div class="rounded-[1rem] border border-[#eeece6] bg-white pb-2">
      <p class="px-3 pt-3 text-[1.05rem] font-semibold">Ad Preview</p>
      <p class="mx-3 mt-2 flex items-center gap-1.5 rounded-[0.6rem] border border-[#e3e1db] px-2 py-1.5 text-[0.74rem] text-ink-900">
        <svg viewBox="0 0 36 20" class="h-3 w-5 shrink-0" fill="none" stroke="#0866ff" stroke-width="4.2" stroke-linecap="round" aria-hidden="true"><path d="M18 10C14 3 8 2 5 4c-3 2-3 10 0 12s9 1 13-6zm0 0c4 7 10 8 13 6 3-2 3-10 0-12s-9-1-13 6z" /></svg>
        <span class="min-w-0 flex-1 truncate">{props.platform}</span><ChevronDown size={13} />
      </p>
      <div class="mx-2 mt-2 rounded-[0.7rem] border border-[#eeece6]">
        <div class="flex items-center gap-1.5 p-2">
          <img src="/media/emblem-192.webp" alt="" class="size-7 rounded-full" />
          <p class="min-w-0 flex-1 text-[0.78rem] font-semibold leading-tight">Kaieteur<span class="flex items-center gap-1 text-[0.62rem] font-normal text-ink-500">Sponsored · <Globe size={9} /></span></p>
          <Ellipsis size={14} class="text-ink-500" />
        </div>
        <p class="line-clamp-4 px-2 pb-2 text-[0.68rem] leading-snug text-ink-700">{props.v.primaryText || 'Your primary text appears here.'}</p>
        <Show when={img()} fallback={<div class="grid aspect-[4/5] place-items-center bg-[#eceeea] text-ink-500"><ImagePlus size={22} /></div>}>
          <div class="relative aspect-[4/5] overflow-hidden">
            <img src={mediaUrl(img()!)} alt="" class="size-full object-cover" />
            <Show when={img() === SAMPLE_AD_IMAGE}>
              <p class="absolute left-2.5 top-[42%] font-script text-[1.35rem] leading-[1.05] text-white drop-shadow-[0_1px_4px_rgb(0_0_0/0.6)]">Plan<br />Explore<br />Belong</p>
              <img src="/media/emblem-192.webp" alt="" class="absolute bottom-2 left-2 size-9 rounded-full" />
            </Show>
          </div>
        </Show>
        <div class="flex items-center gap-2 bg-[#f1f2ee] p-2">
          <div class="min-w-0 flex-1">
            <p class="truncate text-[0.55rem] uppercase text-ink-500">{install() ? 'App Store' : 'kaieteur.com'}</p>
            <p class="truncate text-[0.74rem] font-semibold leading-tight">{install() ? 'Kaieteur – Travel & Explore' : props.v.headline || 'Your headline'}</p>
            <Show when={install()}><p class="truncate text-[0.58rem] text-ink-500">Plan your next adventure</p></Show>
          </div>
          <span class="shrink-0 rounded-[0.4rem] bg-[#dfe2dc] px-2 py-1 text-[0.7rem] font-semibold">{install() ? 'Install' : 'Learn more'}</span>
        </div>
        <div class="flex justify-between px-3 py-1.5 text-[0.62rem] text-ink-700">
          <span class="flex items-center gap-1"><ThumbsUp size={11} />Like</span><span class="flex items-center gap-1"><MessageCircle size={11} />Comment</span><span class="flex items-center gap-1"><Share2 size={11} />Share</span>
        </div>
      </div>
    </div>
  );
}

export function AdNew() {
  const [step, setStep] = createSignal(1);
  let values: AdInput & { audience: Required<NonNullable<AdInput['audience']>>; budget: Required<NonNullable<AdInput['budget']>> } = {
    goal: 'app-installs', format: 'image', media: [SAMPLE_AD_IMAGE],
    primaryText: 'Discover breathtaking destinations, plan your next adventure and connect with a global community of explorers 🌎✨',
    headline: 'Plan. Explore. Belong.', description: 'Join Kaieteur and turn travel dreams into unforgettable experiences.',
    audience: { locations: ['Guyana'], interests: [], ageMin: 18, ageMax: 65 }, budget: { daily: 10, days: 7 },
  };
  const [v, setV] = createSignal(values);
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [busy, setBusy] = createSignal(false);
  const [uploading, setUploading] = createSignal(false);
  const [done, setDone] = createSignal<Ad | null>(null);
  const [help, setHelp] = createSignal(false);
  const [platform, setPlatform] = createSignal('Facebook & Instagram');
  const check = (st: number) => { let e: Record<string, string> = {}; for (let i = 1; i <= Math.min(st, 3); i++) e = { ...e, ...validateAd(values, i) }; return e; };
  const set = (patch: Partial<typeof values>) => { values = { ...values, ...patch }; setV(values); if (Object.keys(errors()).length) setErrors(check(step())); };
  const aud = (patch: Partial<typeof values.audience>) => set({ audience: { ...values.audience, ...patch } });
  const bud = (patch: Partial<typeof values.budget>) => set({ budget: { ...values.budget, ...patch } });

  async function addImage() {
    if (uploading()) return;
    setUploading(true);
    try {
      const urls = await pickAndUpload({ source: 'gallery' });
      if (urls.length) { const next = [...(values.media ?? []), ...urls]; set({ media: values.format === 'carousel' ? next.slice(0, 5) : next.slice(-1) }); }
    } catch (e) { if (!String((e as Error)?.message).toLowerCase().includes('cancel')) toast(errorMessage(e), 'error'); } finally { setUploading(false); }
  }
  async function nextStep() {
    const errs = step() === 4 ? check(3) : validateAd(values, step());
    setErrors(errs);
    if (!isValid(errs)) { if (step() === 4) setStep(1); return; }
    if (step() < 4) { setStep(step() + 1); setErrors({}); window.scrollTo(0, 0); return; }
    if (busy()) return;
    setBusy(true);
    try { setDone(await api().ads.create(values)); } catch (e) { setErrors(fieldErrors(e)); toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  }
  const total = () => (v().budget.daily || 0) * (v().budget.days || 0);
  const count = (s: string | undefined, max: number) => <span class="mt-0.5 block text-right text-[0.65rem] text-ink-500">{(s ?? '').length}/{max}</span>;
  const box = 'w-full rounded-[0.7rem] border border-[#e3e1db] bg-white/70 px-2.5 py-2 text-[0.82rem] leading-snug outline-none focus:border-forest-600';

  return (
    <div class="min-h-dvh pb-4">
      <Show when={!done()} fallback={
        <div class="flex min-h-dvh flex-col items-center justify-center px-6 text-center screen-enter">
          <span class="grid size-20 place-items-center rounded-full bg-forest-700 text-white"><CircleCheck size={40} /></span>
          <h1 class="mt-5 text-4xl text-forest-900">Ad submitted</h1>
          <p class="mt-2 text-ink-500">“{done()!.headline}” is in review. In the beta, ads are not charged and do not run publicly. Our team uses submissions to test the ad review flow.</p>
          <button type="button" class="btn-primary mt-8 w-full" onClick={() => navigate('/', { replace: true })}>Back to feed</button>
        </div>
      }>
        <header class="sticky top-0 z-30 flex items-center gap-1.5 bg-paper/90 px-[1.15rem] pb-1 pt-safe backdrop-blur">
          <button type="button" class="press -ml-1 p-1" aria-label="Back" onClick={() => (step() > 1 ? setStep(step() - 1) : back('/'))}><ChevronLeft size={22} /></button>
          <Logo />
          <button type="button" class="press ml-auto flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-white/70 px-3.5 py-[0.55rem] text-[0.92rem]" onClick={() => setHelp(true)}>Help <CircleHelp size={15} /></button>
        </header>
        <div class="px-[1.15rem]">
          <h1 class="text-[1.95rem] leading-tight text-ink-900">Create Ad</h1>
          <p class="mt-0.5 text-[0.9rem] text-ink-500">Reach more explorers and grow your community</p>
          <ol class="mt-3 flex items-start" aria-label="Progress">
            <For each={STEPS}>{(label, i) => (
              <li class="relative flex flex-1 flex-col items-center" aria-current={step() === i() + 1 ? 'step' : undefined}>
                <Show when={i() > 0}><span class={`absolute right-1/2 top-[0.85rem] h-px w-full ${step() > i() ? 'bg-forest-800' : 'bg-[#d9d7d0]'}`} /></Show>
                <span class={`relative z-10 grid size-[1.7rem] place-items-center rounded-full border text-[0.85rem] ${step() >= i() + 1 ? 'border-forest-800 bg-forest-800 text-white' : 'border-[#d9d7d0] bg-paper text-ink-500'}`}>{i() + 1}</span>
                <span class={`mt-1 text-[0.72rem] ${step() === i() + 1 ? 'text-ink-900' : 'text-ink-500'}`}>{label}</span>
              </li>
            )}</For>
          </ol>
        </div>

        <div class="mt-3 px-[1.15rem]">
          <Show when={step() === 1}>
            <div class="grid grid-cols-[1.18fr_1fr] gap-2.5">
              <div class="min-w-0">
                <h2 class="text-[1.15rem] leading-tight">Choose Your Goal</h2>
                <p class="text-[0.75rem] text-ink-500">What do you want to achieve with this ad?</p>
                <div class="mt-2 grid grid-cols-2 gap-1.5">
                  <For each={GOALS}>{(g) => (
                    <button type="button" class={`press relative rounded-[0.7rem] border p-2 text-left ${v().goal === g.id ? 'border-forest-800 bg-forest-100/60' : 'border-[#e3e1db] bg-white/70'}`} aria-pressed={v().goal === g.id ? 'true' : 'false'} onClick={() => set({ goal: g.id as AdInput['goal'] })}>
                      <span class="text-forest-800">{g.icon}</span>
                      <span class="mt-1 block text-[0.72rem] font-semibold leading-tight">{g.label}</span>
                      <span class="block text-[0.6rem] leading-tight text-ink-500">{g.text}</span>
                      <Show when={v().goal === g.id}><span class="absolute right-1.5 top-1.5 grid size-[0.95rem] place-items-center rounded-full bg-forest-800 text-white"><Check size={9} /></span></Show>
                    </button>
                  )}</For>
                </div>
                <Show when={errors().goal}><p class="field-error">{errors().goal}</p></Show>

                <h2 class="mt-3.5 text-[1.15rem] leading-tight">Ad Creative</h2>
                <p class="text-[0.75rem] text-ink-500">Choose media and write your ad text</p>
                <div class="mt-2 flex gap-1.5">
                  <button type="button" class={`press flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[0.72rem] ${v().format === 'image' ? 'bg-forest-800 text-white' : 'bg-white/70 text-ink-900 ring-1 ring-[#e3e1db]'}`} onClick={() => set({ format: 'image' })}><ImagePlus size={12} /> Image</button>
                  <button type="button" disabled class="flex items-center gap-1 rounded-full bg-white/50 px-2.5 py-1.5 text-[0.72rem] text-ink-500 ring-1 ring-[#e3e1db]" title="Video ads aren't available in the beta">Video</button>
                  <button type="button" class={`press flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[0.72rem] ${v().format === 'carousel' ? 'bg-forest-800 text-white' : 'bg-white/70 text-ink-900 ring-1 ring-[#e3e1db]'}`} onClick={() => set({ format: 'carousel' })}>Carousel</button>
                </div>
                <div class="mt-2 grid grid-cols-2 gap-1.5">
                  <For each={v().media}>{(m, i) => (
                    <div class="relative aspect-[4/3] overflow-hidden rounded-[0.7rem]"><img src={mediaUrl(m)} alt="" class="size-full object-cover" />
                      <button type="button" class="press absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[0.66rem] font-medium shadow" aria-label="Replace image" onClick={addImage}><Pencil size={10} /> Edit</button>
                      <button type="button" class="press absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-black/45 text-white" aria-label="Remove image" onClick={() => set({ media: v().media!.filter((_, j) => j !== i()) })}><X size={11} /></button>
                    </div>
                  )}</For>
                  <Show when={v().format !== 'carousel' || (v().media?.length ?? 0) < 5}>
                    <button type="button" class="press grid aspect-[4/3] place-items-center rounded-[0.7rem] border border-dashed border-[#c9c7c0] text-center text-[0.68rem] text-ink-900" onClick={addImage}>{uploading() ? <Spinner /> : <span><Plus size={16} class="mx-auto" />Add More Media</span>}</button>
                  </Show>
                </div>
                <Show when={errors().media}><p class="field-error">{errors().media}</p></Show>

                <label class="mt-2.5 block text-[0.78rem] font-medium">Primary Text
                  <textarea class={`${box} mt-1 block h-[6.4rem] resize-none font-normal`} maxlength={125} value={v().primaryText} placeholder="What do you want people to know?" aria-invalid={errors().primaryText ? 'true' : 'false'} onInput={(e) => set({ primaryText: e.currentTarget.value })} />
                </label>{count(v().primaryText, 125)}
                <Show when={errors().primaryText}><p class="field-error">{errors().primaryText}</p></Show>
                <label class="block text-[0.78rem] font-medium">Headline
                  <input class={`${box} mt-1 block font-normal`} maxlength={40} value={v().headline} placeholder="Short and clear" aria-invalid={errors().headline ? 'true' : 'false'} onInput={(e) => set({ headline: e.currentTarget.value })} />
                </label>{count(v().headline, 40)}
                <Show when={errors().headline}><p class="field-error">{errors().headline}</p></Show>
                <label class="block text-[0.78rem] font-medium">Description <span class="font-normal text-ink-500">(Optional)</span>
                  <textarea class={`${box} mt-1 block h-[4.4rem] resize-none font-normal`} maxlength={72} value={v().description} onInput={(e) => set({ description: e.currentTarget.value })} />
                </label>{count(v().description, 72)}
              </div>
              <div class="min-w-0">
                <AdPreview v={v()} platform={platform()} />
                <button type="button" class="press mt-2 flex w-full items-center gap-2 rounded-[0.8rem] border border-[#eeece6] bg-white p-2.5 text-left text-[0.78rem]" onClick={() => setPlatform(platform() === 'Instagram' ? 'Facebook & Instagram' : 'Instagram')}>
                  <span class="flex-1">Preview on {platform() === 'Instagram' ? 'Facebook & Instagram' : 'Instagram'}</span><ChevronRight size={14} />
                </button>
              </div>
            </div>
          </Show>

          <Show when={step() === 2}>
            <h2 class="text-[1.15rem]">Choose Your Audience</h2>
            <p class="mb-2 text-[0.8rem] text-ink-500">Who should see this ad?</p>
            <Field label="Locations" error={errors().locations}>
              <div class="flex flex-wrap gap-2"><For each={LOCATIONS}>{(l) => <button type="button" class="chip" aria-pressed={v().audience.locations.includes(l) ? 'true' : 'false'} onClick={() => aud({ locations: v().audience.locations.includes(l) ? v().audience.locations.filter((x) => x !== l) : [...v().audience.locations, l] })}>{l}</button>}</For></div>
            </Field>
            <div class="mt-3"><Field label="Age range" error={errors().age}>
              <div class="grid grid-cols-2 gap-3">
                <input class="field" type="number" inputmode="numeric" min="13" max="99" aria-label="Minimum age" value={v().audience.ageMin} onInput={(e) => aud({ ageMin: e.currentTarget.valueAsNumber })} />
                <input class="field" type="number" inputmode="numeric" min="13" max="99" aria-label="Maximum age" value={v().audience.ageMax} onInput={(e) => aud({ ageMax: e.currentTarget.valueAsNumber })} />
              </div>
            </Field></div>
            <div class="mt-3"><Field label="Interests (optional)">
              <div class="flex flex-wrap gap-2"><For each={INTERESTS}>{(i) => <button type="button" class="chip" aria-pressed={v().audience.interests.includes(i.id) ? 'true' : 'false'} onClick={() => aud({ interests: v().audience.interests.includes(i.id) ? v().audience.interests.filter((x) => x !== i.id) : [...v().audience.interests, i.id] })}>{i.id}</button>}</For></div>
            </Field></div>
          </Show>

          <Show when={step() === 3}>
            <h2 class="text-[1.15rem]">Set Your Budget</h2>
            <p class="mb-2 text-[0.8rem] text-ink-500">Choose how much to spend and for how long.</p>
            <Field label="Daily budget (£)" error={errors().daily}><input class="field" type="number" inputmode="decimal" min="1" max="1000" value={v().budget.daily} aria-invalid={errors().daily ? 'true' : 'false'} onInput={(e) => bud({ daily: e.currentTarget.valueAsNumber })} /></Field>
            <div class="mt-3"><Field label="Duration (days)" error={errors().days}><input class="field" type="number" inputmode="numeric" min="1" max="90" value={v().budget.days} aria-invalid={errors().days ? 'true' : 'false'} onInput={(e) => bud({ days: e.currentTarget.valueAsNumber })} /></Field></div>
            <div class="mt-3 rounded-[1rem] border border-[#eeece6] bg-white p-3">
              <p class="text-[0.8rem] text-ink-500">Estimated total</p>
              <p class="font-display text-[1.8rem] text-forest-900">£{Number.isFinite(total()) ? total().toLocaleString('en-GB') : '0'}</p>
              <p class="mt-1.5 flex gap-2 text-[0.72rem] text-ink-500"><Info size={13} class="shrink-0" /> Beta: no payment is taken. Submitted ads go to review only and won't run publicly.</p>
            </div>
          </Show>

          <Show when={step() === 4}>
            <h2 class="text-[1.15rem]">Review your ad</h2>
            <p class="mb-2 text-[0.8rem] text-ink-500">Check everything before you submit it for review.</p>
            <div class="grid grid-cols-[1fr_1fr] gap-2.5">
              <div class="space-y-1.5 rounded-[1rem] border border-[#eeece6] bg-white p-3 text-[0.8rem]">
                <p><span class="text-ink-500">Goal</span><br />{GOALS.find((g) => g.id === v().goal)?.label}</p>
                <p><span class="text-ink-500">Audience</span><br />{v().audience.locations.join(', ')} · {v().audience.ageMin}–{v().audience.ageMax}</p>
                <p><span class="text-ink-500">Budget</span><br />£{v().budget.daily}/day for {v().budget.days} days</p>
                <p class="font-semibold">Total £{Number.isFinite(total()) ? total().toLocaleString('en-GB') : '0'}</p>
              </div>
              <AdPreview v={v()} platform={platform()} />
            </div>
            <p class="mt-2 flex gap-2 text-[0.72rem] text-ink-500"><Info size={13} class="shrink-0" /> Beta: no payment is taken and ads don't run publicly.</p>
          </Show>

          <button type="button" class="press mt-4 flex h-[3.1rem] w-full items-center justify-center gap-2 rounded-full bg-forest-800 text-[1.02rem] font-medium text-white shadow-[0_10px_22px_-12px_rgb(13_67_53/0.9)] disabled:opacity-70" disabled={busy() || uploading()} onClick={nextStep}>
            {busy() ? <Spinner size={18} class="text-white" /> : step() === 4 ? 'Submit for review' : <>Next: {STEPS[step()]} <ArrowRight size={16} /></>}
          </button>
        </div>
        <Sheet open={help()} onClose={() => setHelp(false)} title="Creating an ad">
          <div class="space-y-2 px-4 pb-6 text-[0.92rem] text-ink-700">
            <p>1. Pick a goal and add an image with a short message.</p>
            <p>2. Choose who should see it, then set a daily budget.</p>
            <p>3. Review and submit. During the beta ads are reviewed by our team, are never charged and never run publicly.</p>
          </div>
        </Sheet>
      </Show>
    </div>
  );
}
