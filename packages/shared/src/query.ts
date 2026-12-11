// Pure search / filter / sort / paginate helpers. The API uses them, and so can
// clients for instant filtering. Unit-tested in query.test.ts.

import type { Article, Community, KEvent, Paged } from './types.ts';

export function paginate<T>(all: T[], page = 1, pageSize = 10): Paged<T> {
  const size = Math.max(1, Math.min(100, Math.floor(pageSize) || 10));
  const pages = Math.max(1, Math.ceil(all.length / size));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  return { items: all.slice((p - 1) * size, p * size), total: all.length, page: p, pageSize: size, pages };
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Every whitespace-separated term must appear somewhere in the haystack fields. */
export function matchesQuery(q: string | undefined, ...fields: (string | undefined | string[])[]): boolean {
  if (!q || !q.trim()) return true;
  const hay = norm(fields.flat().filter(Boolean).join(' '));
  return norm(q).split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
}

// ── Communities ──────────────────────────────────────────────────────────
export interface CommunityQuery {
  q?: string;
  category?: string;
  sort?: 'popular' | 'newest' | 'name';
  status?: string;
}

export function filterCommunities(list: Community[], f: CommunityQuery): Community[] {
  const out = list.filter(
    (c) =>
      (f.status ? c.status === f.status : c.status === 'active') &&
      (!f.category || f.category === 'All' || c.category === f.category) &&
      matchesQuery(f.q, c.name, c.tagline, c.description, c.category),
  );
  const sort = f.sort ?? 'popular';
  return out.sort((a, b) =>
    sort === 'name' ? a.name.localeCompare(b.name)
    : sort === 'newest' ? b.createdAt.localeCompare(a.createdAt)
    : b.memberCount - a.memberCount,
  );
}

// ── Events & trips ───────────────────────────────────────────────────────
export interface EventQuery {
  q?: string;
  types?: string[];
  countries?: string[];
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  kind?: 'trip' | 'event';
  featured?: boolean;
  includePast?: boolean;
  sort?: 'date' | 'price-asc' | 'price-desc' | 'popular';
  /** Reference "now" (tests). */
  now?: Date;
}

export function filterEvents(list: KEvent[], f: EventQuery): KEvent[] {
  const now = f.now ?? new Date();
  const from = f.from ? new Date(f.from) : null;
  const to = f.to ? new Date(`${f.to.slice(0, 10)}T23:59:59.999Z`) : null;
  const out = list.filter((e) => {
    if (e.status !== 'published') return false;
    const start = new Date(e.startDate);
    const end = new Date(e.endDate);
    if (!f.includePast && end < now) return false;
    if (f.types?.length && !f.types.includes(e.type)) return false;
    if (f.countries?.length && !f.countries.includes(e.location.country)) return false;
    // Overlap between the event and the requested window.
    if (from && end < from) return false;
    if (to && start > to) return false;
    if (f.minPrice != null && e.price.amount < f.minPrice) return false;
    if (f.maxPrice != null && e.price.amount > f.maxPrice) return false;
    if (f.kind && e.kind !== f.kind) return false;
    if (f.featured && !e.featured) return false;
    return matchesQuery(f.q, e.title, e.summary, e.location.name, e.location.country, e.location.region, e.tags);
  });
  const sort = f.sort ?? 'date';
  return out.sort((a, b) =>
    sort === 'price-asc' ? a.price.amount - b.price.amount
    : sort === 'price-desc' ? b.price.amount - a.price.amount
    : sort === 'popular' ? b.goingCount - a.goingCount
    : a.startDate.localeCompare(b.startDate),
  );
}

// ── Articles ─────────────────────────────────────────────────────────────
export interface ArticleQuery {
  q?: string;
  category?: string;
  excludeFeatured?: boolean;
}

export function filterArticles(list: Article[], f: ArticleQuery): Article[] {
  return list
    .filter(
      (a) =>
        (!f.category || f.category === 'All' || a.category === f.category) &&
        (!f.excludeFeatured || !a.featured) &&
        matchesQuery(f.q, a.title, a.excerpt, a.category, a.author.name),
    )
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function popularArticles(list: Article[], n = 4): Article[] {
  return [...list].sort((a, b) => b.views - a.views).slice(0, n);
}

export function countBy<T>(list: T[], key: (t: T) => string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of list) out[key(t)] = (out[key(t)] ?? 0) + 1;
  return out;
}
