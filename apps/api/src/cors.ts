// Allowed browser origins for the API, from API_CORS_ORIGINS.

/**
 * Turns "https://a.com, https://b.com/\nhttps://*.vercel.app" into a clean list: separated by commas, spaces or
 * new lines, trailing slashes removed, blanks and duplicates dropped.
 */
export function parseCorsOrigins(raw: string | undefined): string[] {
  const list = (raw ?? '').split(/[\s,]+/).map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean);
  return [...new Set(list)];
}

const escape = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');

/**
 * Builds the origin check for hono's cors(). An empty list (or "*") allows every site. Entries may use a
 * wildcard for one subdomain level, for example "https://*.vercel.app".
 */
export function corsOrigin(origins: string[] | undefined): string | ((origin: string) => string | null) {
  const list = (origins ?? []).filter(Boolean);
  if (!list.length || list.includes('*')) return '*';
  const exact = new Set(list.filter((o) => !o.includes('*')));
  const patterns = list.filter((o) => o.includes('*')).map((o) => new RegExp('^' + o.split('*').map(escape).join('[^./]+') + '$', 'i'));
  return (origin) => (exact.has(origin.replace(/\/+$/, '')) || patterns.some((p) => p.test(origin)) ? origin : null);
}
