import { createSignal } from 'solid-js';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { isNative, SITE_URL } from './config.ts';

export type Toast = { id: number; text: string; tone: 'ok' | 'error' | 'info' };
const [toasts, setToasts] = createSignal<Toast[]>([]);
export { toasts };

let n = 0;
export function toast(text: string, tone: Toast['tone'] = 'ok') {
  const t = { id: ++n, text, tone };
  setToasts((l) => [...l, t]);
  setTimeout(() => setToasts((l) => l.filter((x) => x.id !== t.id)), 3200);
}

export function tap() {
  if (isNative) void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}

/** Native share sheet; falls back to Web Share or copying the link.
 *  `path` must be a page the website actually has (posts and profiles have no public web page yet, so they share /download). */
export async function shareLink(title: string, path: string, text?: string) {
  const url = `${SITE_URL}${path}`;
  try {
    if (isNative || (await Share.canShare()).value) {
      await Share.share({ title, text, url, dialogTitle: 'Share with friends' });
      return true;
    }
  } catch (e) {
    if ((e as Error)?.message?.toLowerCase().includes('cancel')) return false;
  }
  try {
    await navigator.clipboard.writeText(url);
    toast('Link copied to clipboard.');
    return true;
  } catch {
    toast('Sharing isn\'t available on this device.', 'error');
    return false;
  }
}

export function openExternal(url: string) {
  window.open(url, '_blank', 'noopener');
}
