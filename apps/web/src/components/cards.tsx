// Card components shared by Astro pages (rendered to static HTML) and Solid islands.
import { For, Show } from 'solid-js';
import { ArrowRight, CalendarDays, Clock, Heart, MapPin, Users, ChevronRight } from '@lucide/solid';
import { EVENT_TYPES, compact, dayMonth, formatDate, formatDateRange, formatMoney, type Article, type Community, type KEvent } from '@kaieteur/shared';
import { isFav } from '../lib/favourites.ts';

const AVATARS = ['sophie', 'liam', 'amara', 'noah', 'isabella', 'lucas'].map((n) => `/media/av-${n}.webp`);

export function AvatarStack(props: { seed?: number; count?: number; extra?: string; size?: 'sm' | 'md' }) {
  const n = () => props.count ?? 4;
  const start = () => (props.seed ?? 0) % AVATARS.length;
  const pics = () => Array.from({ length: n() }, (_, i) => AVATARS[(start() + i) % AVATARS.length]);
  const sz = () => (props.size === 'sm' ? 'size-7' : 'size-8');
  return (
    <div class="flex items-center">
      <div class="flex -space-x-2.5">
        <For each={pics()}>
          {(src) => <img src={src} alt="" width="32" height="32" loading="lazy" class={`${sz()} rounded-full border-2 border-white object-cover`} />}
        </For>
      </div>
      <Show when={props.extra}>
        <span class="ml-2 text-[0.8rem] font-medium text-ink-700">{props.extra}</span>
      </Show>
    </div>
  );
}

export function FavButton(props: { id: string; label: string; class?: string }) {
  return (
    <button
      type="button"
      data-fav={props.id}
      aria-pressed={(isFav(props.id)) ? 'true' : 'false'}
      aria-label={`Save ${props.label}`}
      class={`group/fav grid size-9 place-items-center rounded-full bg-black/25 text-white backdrop-blur transition hover:bg-black/40 aria-pressed:bg-white aria-pressed:text-red-500 ${props.class ?? ''}`}
    >
      <Heart size={18} class="group-aria-pressed/fav:fill-current" />
    </button>
  );
}

const hash = (s: string) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);

export function EventCardFeatured(props: { event: KEvent; large?: boolean }) {
  const e = () => props.event;
  return (
    <article class={`card card-hover group relative flex flex-col overflow-hidden ${props.large ? 'md:col-span-2' : ''}`}>
      <div class={`relative overflow-hidden ${props.large ? 'aspect-[2.3/1]' : 'aspect-[2/1]'}`}>
        <img src={e().image} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        <div class="absolute inset-x-0 top-0 flex items-start justify-between p-3.5">
          <Show when={e().badge} fallback={<span />}>
            <span class="rounded-full bg-forest-900/90 px-3 py-1 text-xs font-medium text-white">{e().badge}</span>
          </Show>
          <FavButton id={`event:${e().id}`} label={e().title} />
        </div>
        <div class="absolute inset-x-0 bottom-0 flex flex-wrap gap-x-4 gap-y-1 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-8 text-[0.78rem] text-white">
          <span class="flex items-center gap-1.5"><CalendarDays size={14} /> {formatDateRange(e().startDate, e().endDate)}</span>
          <span class="flex items-center gap-1.5"><MapPin size={14} /> {e().location.name}{e().online ? '' : `, ${e().location.country}`}</span>
          <span class="flex items-center gap-1.5"><Users size={14} /> {e().goingCount} going</span>
        </div>
      </div>
      <div class="flex flex-1 flex-col p-5">
        <h3 class="text-[1.35rem] leading-snug text-forest-900">
          <a href={`/trips-events/${e().slug}`} class="after:absolute after:inset-0 after:content-['']">{e().title}</a>
        </h3>
        <p class="mt-2 line-clamp-2 text-sm text-ink-700">{e().summary}</p>
        <div class="mt-auto flex items-end justify-between gap-3 pt-5">
          <AvatarStack seed={hash(e().id)} extra={`+${Math.max(0, e().goingCount - 4)}`} />
          <span class="font-display text-2xl text-forest-900">{formatMoney(e().price)}</span>
        </div>
        <span class="btn-primary btn-sm relative z-[1] mt-4 w-full pointer-events-none">
          View Details <ArrowRight size={16} />
        </span>
      </div>
    </article>
  );
}

export function EventCardCompact(props: { event: KEvent }) {
  const e = () => props.event;
  return (
    <article class="card card-hover group relative flex flex-col overflow-hidden">
      <div class="relative aspect-[16/10] overflow-hidden">
        <img src={e().image} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        <FavButton id={`event:${e().id}`} label={e().title} class="absolute right-3 top-3 z-[2]" />
      </div>
      <div class="flex flex-1 flex-col gap-1.5 p-4 text-[0.8rem] text-ink-700">
        <h3 class="font-sans text-[0.95rem] font-semibold text-ink-900">
          <a href={`/trips-events/${e().slug}`} class="after:absolute after:inset-0 after:content-['']">{e().title}</a>
        </h3>
        <span class="flex items-center gap-2"><CalendarDays size={14} class="text-forest-700" /> {formatDate(e().startDate)}</span>
        <span class="flex items-center gap-2"><MapPin size={14} class="text-forest-700" /> {e().location.name}{e().online ? '' : `, ${e().location.country}`}</span>
        <div class="mt-1 flex items-center justify-between">
          <span class="flex items-center gap-2"><Users size={14} class="text-forest-700" /> {e().goingCount} Going</span>
          <span class="text-base font-semibold text-forest-900">{formatMoney(e().price)}</span>
        </div>
      </div>
    </article>
  );
}

/** Dark-band carousel card (landing) and date-badge card (communities). */
export function EventCardDated(props: { event: KEvent }) {
  const e = () => props.event;
  const d = () => dayMonth(e().startDate);
  return (
    <article class="card card-hover group relative flex flex-col overflow-hidden">
      <div class="relative aspect-[16/9] overflow-hidden">
        <img src={e().image} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        <span class="absolute left-3 top-3 flex w-12 flex-col items-center rounded-lg bg-white py-1.5 leading-none text-forest-900 shadow">
          <span class="font-display text-xl">{d().day}</span>
          <span class="text-[0.62rem] font-semibold tracking-wider">{d().month}</span>
        </span>
      </div>
      <div class="flex flex-1 flex-col gap-1.5 p-4">
        <h3 class="font-sans text-[0.95rem] font-semibold text-ink-900">
          <a href={`/trips-events/${e().slug}`} class="after:absolute after:inset-0 after:content-['']">{e().title}</a>
        </h3>
        <span class="flex items-center gap-1.5 text-[0.8rem] text-ink-500"><MapPin size={14} class="text-gold-600" /> {e().location.name}, {e().location.country}</span>
        <div class="mt-2 flex items-center justify-between">
          <AvatarStack seed={hash(e().id)} count={3} size="sm" extra={`${e().goingCount} Going`} />
          <span class="grid size-8 place-items-center rounded-full bg-cream-100 text-forest-900 transition group-hover:bg-forest-900 group-hover:text-white"><ChevronRight size={16} /></span>
        </div>
      </div>
    </article>
  );
}

/** Landing-page carousel card on the dark band. */
export function EventCardDark(props: { event: KEvent }) {
  const e = () => props.event;
  const tag = () => e().badge ?? EVENT_TYPES.find((t) => t.id === e().type)?.label ?? 'Event';
  return (
    <article class="card card-hover group relative flex h-full flex-col overflow-hidden p-2">
      <div class="relative aspect-[16/9] overflow-hidden rounded-[var(--radius-card)]">
        <img src={e().image} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        <span class="absolute left-3 top-3 rounded-full bg-forest-900/90 px-3 py-1 text-xs font-medium text-white">{tag()}</span>
      </div>
      <div class="flex flex-1 flex-col px-3 pb-2 pt-4">
        <h3 class="font-sans text-[1.02rem] font-semibold leading-snug text-ink-900">
          <a href={`/trips-events/${e().slug}`} class="after:absolute after:inset-0 after:content-['']">{e().title}</a>
        </h3>
        <p class="mt-1 text-[0.88rem] text-ink-700">{e().online ? 'Online' : e().location.country}</p>
        <div class="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line pt-3 text-[0.8rem] text-ink-700">
          <span class="flex items-center gap-1.5"><CalendarDays size={15} /> {formatDate(e().startDate)}</span>
          <span class="flex items-center gap-1.5"><Users size={15} /> {e().goingCount} Going</span>
        </div>
      </div>
    </article>
  );
}

export function CommunityCard(props: { community: Community; variant?: 'popular' | 'trending'; joined?: boolean }) {
  const c = () => props.community;
  const big = () => props.variant !== 'trending';
  return (
    <article class="card card-hover group flex h-full flex-col overflow-hidden">
      <a href={`/communities/${c().slug}`} class={`relative block overflow-hidden ${big() ? 'aspect-[16/10]' : 'aspect-[2/1]'}`} tabindex="-1" aria-hidden="true">
        <img src={c().image} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        <span class="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-forest-900/85 px-3 py-1 text-[0.72rem] font-medium text-white backdrop-blur">
          <Users size={13} /> {compact(c().memberCount)} Members
        </span>
      </a>
      <div class="flex flex-1 flex-col p-4">
        <h3 class={big() ? 'text-xl text-forest-900' : 'font-sans text-[0.95rem] font-semibold text-ink-900'}>
          <a href={`/communities/${c().slug}`} class="hover:underline">{c().name}</a>
        </h3>
        <p class="mt-1.5 line-clamp-2 text-[0.8rem] text-ink-500">{c().description}</p>
        <Show when={big()}>
          <div class="mt-3"><AvatarStack seed={hash(c().id)} size="sm" extra={`+${compact(c().memberCount)}`} /></div>
        </Show>
        <div class="mt-auto pt-4">
          <button
            type="button"
            data-join={c().id}
            data-join-name={c().name}
            data-join-slug={c().slug}
            aria-pressed={(!!props.joined) ? 'true' : 'false'}
            class="group/join btn-primary btn-sm w-full aria-pressed:bg-forest-100 aria-pressed:text-forest-900 aria-pressed:shadow-none"
          >
            <span class="group-aria-pressed/join:hidden">{big() ? 'Join Community' : 'Join'}</span>
            <span class="hidden group-aria-pressed/join:inline">Interested ✓</span>
            <ArrowRight size={15} class="group-aria-pressed/join:hidden" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ArticleCard(props: { article: Article; variant?: 'grid' | 'tall' }) {
  const a = () => props.article;
  return (
    <article class="card card-hover group relative flex h-full flex-col overflow-hidden">
      <div class={`overflow-hidden ${props.variant === 'tall' ? 'aspect-[16/9]' : 'aspect-[16/7]'}`}>
        <img src={a().image} alt="" loading="lazy" class="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />
      </div>
      <div class="flex flex-1 flex-col p-5">
        <span class="eyebrow-gold text-[0.65rem]">{a().category}</span>
        <h3 class="mt-2 text-xl leading-snug text-forest-900">
          <a href={`/blog/${a().slug}`} class="after:absolute after:inset-0 after:content-['']">{a().title}</a>
        </h3>
        <p class="mt-2 line-clamp-2 text-sm text-ink-500">{a().excerpt}</p>
        <div class="mt-auto flex items-center justify-between gap-3 pt-5 text-xs text-ink-500">
          <span class="flex items-center gap-2">
            <img src={a().author.avatar} alt="" width="28" height="28" loading="lazy" class="size-7 rounded-full object-cover" />
            By {a().author.name}
          </span>
          <span class="flex items-center gap-3">
            <span class="hidden items-center gap-1 sm:flex"><CalendarDays size={13} /> {formatDate(a().publishedAt)}</span>
            <span class="flex items-center gap-1"><Clock size={13} /> {a().readMinutes} min read</span>
          </span>
        </div>
      </div>
    </article>
  );
}
