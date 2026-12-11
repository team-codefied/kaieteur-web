/** API base URL: build-time env, else the current host on port 8787 (the demo API). */
export function apiUrl(): string {
  const env = import.meta.env.PUBLIC_API_URL;
  return (env || `${location.protocol}//${location.hostname}:8787`).replace(/\/$/, '');
}

export const SITE_URL = (import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321').replace(/\/$/, '');
export const ADMIN_VERSION = '0.1.0 (beta)';

/** Seed images are served with the dashboard; uploaded images live on the API server. */
export function mediaUrl(path?: string | null): string {
  if (!path) return '/media/emblem-192.webp';
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  if (path.startsWith('/uploads/')) return apiUrl() + path;
  return path;
}
