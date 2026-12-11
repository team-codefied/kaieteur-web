// Server-side data access for Astro pages. Calls the demo API and falls back to
// the bundled seed if it is unreachable, so pages always render.
import { filterArticles, filterCommunities, filterEvents, paginate, popularArticles, PLATFORM_STATS_FALLBACK } from './fallback.ts';
import { serverApi } from './api.ts';
import type { Article, Community, KEvent, Paged, PlatformStats } from '@kaieteur/shared';
import { buildSeed } from '@kaieteur/shared/seed';

let seed: ReturnType<typeof buildSeed> | null = null;
const fallbackSeed = () => (seed ??= buildSeed());

export let apiOnline = true;

async function attempt<T>(fn: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    const v = await fn();
    apiOnline = true;
    return v;
  } catch (e) {
    apiOnline = false;
    console.warn('[web] API unavailable, using bundled seed:', (e as Error).message);
    return fallback();
  }
}

export const getStats = () => attempt<PlatformStats>(() => serverApi.stats(), () => PLATFORM_STATS_FALLBACK);

export const getEvents = (q: Parameters<typeof serverApi.events.list>[0] = {}) =>
  attempt<Paged<KEvent>>(
    () => serverApi.events.list(q),
    () => paginate(filterEvents(fallbackSeed().events, { ...q, types: q?.types, countries: q?.countries } as never), q?.page, q?.pageSize ?? 12),
  );

export const getCommunities = (q: Parameters<typeof serverApi.communities.list>[0] = {}) =>
  attempt<Paged<Community>>(
    () => serverApi.communities.list(q),
    () => {
      let items = filterCommunities(fallbackSeed().communities, q as never);
      if (q?.featured) items = items.filter((c) => c.featured);
      if (q?.trending) items = items.filter((c) => c.trending);
      return paginate(items, q?.page, q?.pageSize ?? 12);
    },
  );

export const getArticles = (q: Parameters<typeof serverApi.articles.list>[0] = {}) =>
  attempt<Paged<Article>>(
    () => serverApi.articles.list(q),
    () => paginate(filterArticles(fallbackSeed().articles, q as never), q?.page, q?.pageSize ?? 6),
  );

export const getFeaturedArticle = () =>
  attempt<Article | null>(() => serverApi.articles.featured(), () => fallbackSeed().articles.find((a) => a.featured) ?? null);

export const getPopularArticles = () =>
  attempt<Article[]>(() => serverApi.articles.popular(), () => popularArticles(fallbackSeed().articles));

export const getArticleCategories = () =>
  attempt(() => serverApi.articles.categories(), () => {
    const all = fallbackSeed().articles;
    return [...new Set(all.map((a) => a.category))].map((category) => ({ category, count: all.filter((a) => a.category === category).length }));
  });

export const getCommunityCategories = () =>
  attempt(() => serverApi.communities.categories(), () => {
    const all = fallbackSeed().communities.filter((c) => c.status === 'active');
    return [...new Set(all.map((c) => c.category))].map((category) => ({ category, count: all.filter((c) => c.category === category).length }));
  });

export const getEventCountries = () =>
  attempt(() => serverApi.events.countries(), () => {
    const all = filterEvents(fallbackSeed().events, {});
    return [...new Set(all.map((e) => e.location.country))].map((country) => ({ country, count: all.filter((e) => e.location.country === country).length }));
  });

/** Detail lookups return null on 404, and fall back to the seed only when the API is down. */
async function detail<T>(fn: () => Promise<T>, fallback: () => T | null): Promise<T | null> {
  try {
    return await fn();
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status && status >= 400 && status < 500) return null;
    return fallback();
  }
}

export const getEvent = (slug: string) =>
  detail(() => serverApi.events.get(slug), () => {
    const s = fallbackSeed();
    const event = s.events.find((e) => e.slug === slug && e.status === 'published');
    if (!event) return null;
    const o = s.users.find((u) => u.id === event.organizerId) ?? null;
    return { event: { ...event, rsvp: null, mine: false }, organizer: o, community: s.communities.find((c) => c.id === event.communityId) ?? null, attendees: s.users.slice(3, 9) };
  });

export const getCommunity = (slug: string) =>
  detail(() => serverApi.communities.get(slug), () => {
    const s = fallbackSeed();
    const community = s.communities.find((c) => c.slug === slug && c.status === 'active');
    if (!community) return null;
    return {
      community: { ...community, joined: false, requested: false },
      events: filterEvents(s.events, {}).filter((e) => e.communityId === community.id).map((e) => ({ ...e, rsvp: null, mine: false })),
      members: s.users.slice(3, 11),
    };
  });

export const getArticle = (slug: string) =>
  detail(() => serverApi.articles.get(slug), () => {
    const all = fallbackSeed().articles;
    const article = all.find((a) => a.slug === slug);
    return article ? { article, related: all.filter((a) => a.category === article.category && a.id !== article.id).slice(0, 3) } : null;
  });
