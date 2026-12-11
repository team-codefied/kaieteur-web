import type { Money } from './types.ts';

const SYMBOL: Record<Money['currency'], string> = { GBP: '£', USD: '$', GYD: 'G$' };

export function formatMoney(m: Money, opts: { freeLabel?: string } = {}): string {
  if (m.amount === 0) return opts.freeLabel ?? 'Free';
  const n = Number.isInteger(m.amount) ? m.amount.toLocaleString('en-GB') : m.amount.toFixed(2);
  return `${SYMBOL[m.currency]}${n}`;
}

/** 12400 → "12.4K", 1200000 → "1.2M" */
export function compact(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1e6) return `${+(n / 1e3).toFixed(n < 1e4 ? 1 : 1)}K`.replace('.0K', 'K');
  return `${+(n / 1e6).toFixed(1)}M`.replace('.0M', 'M');
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function dayMonth(iso: string): { day: string; month: string } {
  const d = new Date(iso);
  return { day: String(d.getUTCDate()).padStart(2, '0'), month: MONTHS[d.getUTCMonth()].toUpperCase() };
}

/** "12 – 16 Nov 2026", "28 Nov – 2 Dec 2026", or a single date. */
export function formatDateRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const sameDay = s.toISOString().slice(0, 10) === e.toISOString().slice(0, 10);
  if (sameDay) return formatDate(startIso);
  const sameMonth = s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear();
  if (sameMonth) return `${s.getUTCDate()} – ${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]} ${e.getUTCFullYear()}`;
  return `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]} – ${formatDate(endIso)}`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'Just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return formatDate(iso);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function newId(prefix = ''): string {
  const rnd = globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  return prefix ? `${prefix}_${rnd}` : rnd;
}
