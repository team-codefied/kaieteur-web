const nf = new Intl.NumberFormat('en-US');
export const num = (n: number) => nf.format(n);
export const compact = (n: number) => (Math.abs(n) >= 10000 ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : nf.format(n));
/** 856, 1.2K, 12.4K */
export const short = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
/** A calendar day given as YYYY-MM-DD, without time-zone shifts. */
export const ymd = (d: string) => date(`${d}T12:00:00`);
export const money = (n: number, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
type DateFormat = 'MMM D, YYYY' | 'D MMM YYYY' | 'YYYY-MM-DD';
let dateFormat: DateFormat = 'MMM D, YYYY';
/** Applies the platform's date format setting (loaded at sign-in and when Settings are saved). */
export const setDateFormat = (f: DateFormat) => (dateFormat = f);

export function date(iso: string): string {
  const d = new Date(iso);
  if (dateFormat === 'YYYY-MM-DD') return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (dateFormat === 'D MMM YYYY') return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
export const time = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const dateTime = (iso: string) => `${date(iso)}, ${time(iso)}`;
export const shortDay = (ymd: string) => new Date(`${ymd}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function ago(iso: string): string {
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 0) {
    const m = Math.round(-s / 60);
    if (m < 60) return `in ${m} min`;
    const h = Math.round(m / 60);
    if (h < 24) return `in ${h} hour${h === 1 ? '' : 's'}`;
    const d = Math.round(h / 24);
    return `in ${d} day${d === 1 ? '' : 's'}`;
  }
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  return date(iso);
}

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ');
export const today = () => new Date().toISOString().slice(0, 10);
export const daysAgo = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

/** "Georgetown, Guyana" without repeating the country when the location already names it. */
export function place(location?: string, country?: string): string {
  const l = (location ?? '').trim();
  const c = (country ?? '').trim();
  if (!l) return c || 'No location';
  return !c || l.toLowerCase().includes(c.toLowerCase()) ? l : `${l}, ${c}`;
}
