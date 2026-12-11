import { createSignal, For, Show } from 'solid-js';
import Upload from '@lucide/solid/icons/upload';
import Check from '@lucide/solid/icons/check';
import type { AdminUser } from '@kaieteur/shared';
import { api } from '../lib/session.ts';
import { errorMessage } from '../lib/data.ts';
import { mediaUrl } from '../lib/config.ts';
import { Avatar } from './ui.tsx';

/** Photos that ship with the platform, offered as ready-made covers. */
export const STOCK_IMAGES = [
  '/media/welcome-falls.webp', '/media/b-jungle-waterfall.webp', '/media/e-hiking-group.webp', '/media/c-campfire-meetup.webp',
  '/media/e-culture-dinner.webp', '/media/f-local-market.webp', '/media/e-photo-workshop.webp', '/media/c-sea-turtle.webp',
  '/media/e-volunteer-planting.webp', '/media/b-mountain-village.webp', '/media/e-food-market.webp', '/media/splash-falls.webp',
];

const MAX_BYTES = 6 * 1024 * 1024;

/** Pick a stock photo or upload one (sent to the API's /api/uploads). */
export function ImagePicker(props: { value?: string; onChange: (url: string) => void; label?: string }) {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal('');
  let file!: HTMLInputElement;

  async function upload(f: File) {
    setError('');
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setError('Choose a JPG, PNG or WebP image.');
    if (f.size > MAX_BYTES) return setError('That image is too large (max 6 MB).');
    setBusy(true);
    try {
      const dataUrl = await new Promise<string>((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result));
        r.onerror = () => rej(new Error('read'));
        r.readAsDataURL(f);
      });
      const { url } = await api.upload(dataUrl);
      props.onChange(url);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      file.value = '';
    }
  }

  return (
    <div>
      <span class="label">{props.label ?? 'Cover image'}</span>
      <div class="grid grid-cols-6 gap-1.5">
        <For each={STOCK_IMAGES}>
          {(src) => (
            <button type="button" class={`relative aspect-[4/3] overflow-hidden rounded-md ring-2 ${props.value === src ? 'ring-forest-700' : 'ring-transparent hover:ring-line'}`} aria-label="Use this photo" aria-pressed={(props.value === src) ? 'true' : 'false'} onClick={() => props.onChange(src)}>
              <img src={src} alt="" class="size-full object-cover" loading="lazy" />
              <Show when={props.value === src}><span class="absolute right-0.5 top-0.5 grid size-4 place-items-center rounded-full bg-forest-700 text-white"><Check size={11} /></span></Show>
            </button>
          )}
        </For>
      </div>
      <div class="mt-2 flex items-center gap-3">
        <button type="button" class="btn-outline btn-sm" disabled={busy()} onClick={() => file.click()}><Upload size={14} /> {busy() ? 'Uploading…' : 'Upload a photo'}</button>
        <Show when={props.value && !STOCK_IMAGES.includes(props.value)}>
          <img src={mediaUrl(props.value)} alt="Selected" class="h-9 w-12 rounded-md object-cover ring-2 ring-forest-700" />
        </Show>
        <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" class="hidden" onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) void upload(f); }} />
      </div>
      <Show when={error()}><p class="field-error">{error()}</p></Show>
    </div>
  );
}

/** Searchable user chooser (admin only: it uses the users list). */
export function UserPicker(props: { value?: { id: string; name: string; avatar?: string } | null; onChange: (u: AdminUser) => void; error?: string; label: string }) {
  const [results, setResults] = createSignal<AdminUser[]>([]);
  const [open, setOpen] = createSignal(false);
  const [failed, setFailed] = createSignal('');
  let timer: ReturnType<typeof setTimeout> | undefined;
  const search = (term: string) => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        setFailed('');
        const r = await api.admin.users.list({ q: term, status: 'active', pageSize: 6 });
        setResults(r.items);
        setOpen(true);
      } catch (e) {
        setFailed(errorMessage(e));
      }
    }, 250);
  };
  return (
    <div class="relative">
      <span class="label">{props.label}</span>
      <Show when={props.value}>
        {(u) => (
          <div class="mb-1.5 flex items-center gap-2 rounded-lg bg-cream-50 px-2 py-1.5 text-[0.86rem]"><Avatar src={u().avatar} name={u().name} size={24} /> {u().name}</div>
        )}
      </Show>
      <input type="search" class="field" placeholder="Search people by name or username" aria-invalid={props.error ? 'true' : undefined} onFocus={(e) => search(e.currentTarget.value)} onInput={(e) => search(e.currentTarget.value)} />
      <Show when={open() && results().length}>
        <div class="fixed inset-0 z-[55]" onClick={() => setOpen(false)} />
        <ul class="absolute left-0 right-0 z-[56] mt-1 max-h-56 overflow-y-auto rounded-xl border border-line bg-white py-1 shadow-[var(--shadow-lift)]">
          <For each={results()}>
            {(u) => (
              <li>
                <button type="button" class="flex w-full items-center gap-2 px-3 py-2 text-left text-[0.86rem] hover:bg-cream-50" onClick={() => { props.onChange(u); setOpen(false); }}>
                  <Avatar src={u.avatar} name={u.name} size={26} /> <span class="flex-1">{u.name}</span><span class="text-xs text-ink-500">@{u.username}</span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={props.error || failed()}><p class="field-error">{props.error || failed()}</p></Show>
    </div>
  );
}
