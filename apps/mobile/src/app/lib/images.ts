import { createSignal } from 'solid-js';
import { Camera, MediaTypeSelection, type MediaResult } from '@capacitor/camera';
import { APP_LIMITS } from '@kaieteur/shared';
import { isNative } from './config.ts';
import { api } from './session.ts';

/** Downscale to keep uploads small (max 1600px, JPEG 85%). */
async function shrink(dataUrl: string, max = 1600): Promise<string> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

const blobToDataUrl = (blob: Blob) =>
  new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });

function pickFromBrowser(multiple: boolean, capture: boolean): Promise<string[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.multiple = multiple;
    if (capture) input.setAttribute('capture', 'environment');
    input.onchange = async () => resolve(await Promise.all(Array.from(input.files ?? []).map(blobToDataUrl)));
    input.oncancel = () => resolve([]);
    input.click();
  });
}

async function nativeToDataUrl(m: MediaResult): Promise<string | null> {
  if (m.webPath) return blobToDataUrl(await (await fetch(m.webPath)).blob());
  if (m.thumbnail) return m.thumbnail.startsWith('data:') ? m.thumbnail : `data:image/jpeg;base64,${m.thumbnail}`;
  return null;
}

// "Camera or gallery?" chooser, rendered once by <PhotoSourceSheet/> in the app shell.
type Source = 'camera' | 'gallery';
const [sourceAsk, setSourceAsk] = createSignal<((s: Source | null) => void) | null>(null);
export { sourceAsk };
export const answerSource = (s: Source | null) => { sourceAsk()?.(s); setSourceAsk(null); };
const askSource = () => new Promise<Source | null>((resolve) => setSourceAsk(() => resolve));

/** Lets the user choose photos (camera or gallery), uploads them and returns server paths. */
export async function pickAndUpload(opts: { multiple?: boolean; source?: Source | 'prompt' } = {}): Promise<string[]> {
  const source = opts.source === 'prompt' || !opts.source ? await askSource() : opts.source;
  if (!source) return [];
  let raw: string[] = [];
  if (isNative) {
    if (source === 'camera') {
      const r = await Camera.takePhoto({ quality: 85, targetWidth: 1600, targetHeight: 1600, correctOrientation: true });
      const d = await nativeToDataUrl(r);
      if (d) raw = [d];
    } else {
      const r = await Camera.chooseFromGallery({ mediaType: MediaTypeSelection.Photo, allowMultipleSelection: !!opts.multiple, limit: opts.multiple ? APP_LIMITS.postMedia : 1 });
      raw = (await Promise.all(r.results.map(nativeToDataUrl))).filter((x): x is string => !!x);
    }
  } else {
    raw = await pickFromBrowser(!!opts.multiple && source === 'gallery', source === 'camera');
  }
  const out: string[] = [];
  for (const r of raw) {
    const { url } = await api().upload(await shrink(r));
    out.push(url);
  }
  return out;
}
