import { Capacitor } from '@capacitor/core';

const OVERRIDE_KEY = 'kaieteur:api-url';

export const isNative = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform(); // 'android' | 'ios' | 'web'

export const SITE_URL = (import.meta.env.PUBLIC_SITE_URL || 'http://localhost:4321').replace(/\/$/, '');
export const APP_VERSION = '0.1.0 (beta)';

function autoApiUrl() {
  if (platform === 'android') return 'http://10.0.2.2:8787'; // Android emulator → host machine
  if (platform === 'ios') return 'http://localhost:8787';
  return `${location.protocol === 'https:' ? 'https' : 'http'}://${location.hostname}:8787`;
}

/** API base URL: runtime override (Settings) → build-time env → auto-detect. */
export function apiUrl(): string {
  const saved = localStorage.getItem(OVERRIDE_KEY);
  const o = saved && /^https?:\/\/[^\s]+$/.test(saved) ? saved : null; // ignore anything malformed
  return (o || import.meta.env.PUBLIC_API_URL || autoApiUrl()).replace(/\/$/, '');
}

export function setApiUrlOverride(url: string | null) {
  if (url) localStorage.setItem(OVERRIDE_KEY, url.replace(/\/$/, ''));
  else localStorage.removeItem(OVERRIDE_KEY);
}

export const hasApiOverride = () => !!localStorage.getItem(OVERRIDE_KEY);

/** Seed images ship inside the app; uploaded images live on the API server. */
export function mediaUrl(path?: string | null): string {
  if (!path) return '/media/emblem-192.webp';
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  if (path.startsWith('/uploads/')) return apiUrl() + path;
  return path;
}
