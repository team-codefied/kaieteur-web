import { For, Show, createSignal, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Portal } from '@solidjs/web';
import BadgeCheck from '@lucide/solid/icons/badge-check';
import LoaderCircle from '@lucide/solid/icons/loader-circle';
import Search from '@lucide/solid/icons/search';
import X from '@lucide/solid/icons/x';
import CircleAlert from '@lucide/solid/icons/circle-exclamation-point';
import RefreshCw from '@lucide/solid/icons/refresh-cw';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import Camera from '@lucide/solid/icons/camera';
import Images from '@lucide/solid/icons/images';
import { answerSource, sourceAsk } from '../lib/images.ts';
import { mediaUrl } from '../lib/config.ts';
import { tap, toasts } from '../lib/ui.ts';

/**
 * The Kaieteur lockup from the design: the round emblem plus the gold "KAIETEUR / EL DORADO" wordmark
 * with the tagline. `bar` sits the two side by side (top bar); `stack` puts the emblem above the
 * wordmark and fills the width of its container (welcome, sign-up and onboarding headers).
 * The wordmark artwork is dark gold, made for light backgrounds.
 */
export function Logo(props: { variant?: 'bar' | 'stack'; emblem?: number; class?: string }) {
  if (props.variant === 'stack') {
    return (
      <span role="img" aria-label="Kaieteur El Dorado" class={`flex flex-col items-center ${props.class ?? ''}`}>
        <img src="/media/emblem.png" alt="" width="460" height="460" class="aspect-square drop-shadow-[0_6px_10px_rgb(0_0_0/0.12)]" style={{ width: `${props.emblem ?? 73}%` }} />
        <img src="/media/wordmark.webp" alt="" width="640" height="247" class="mt-[2%] w-full" />
      </span>
    );
  }
  return (
    <span role="img" aria-label="Kaieteur El Dorado" class={`flex min-w-0 items-center gap-[1.2vw] ${props.class ?? ''}`}>
      <img src="/media/emblem-192.webp" alt="" width="52" height="52" class="size-[clamp(2.6rem,13vw,3.9rem)] shrink-0" />
      <img src="/media/wordmark.webp" alt="" width="640" height="247" class="w-[clamp(5.5rem,28vw,8.5rem)] min-w-0" />
    </span>
  );
}

export function Avatar(props: { src?: string; name?: string; size?: number; ring?: boolean; class?: string; online?: boolean }) {
  const s = () => props.size ?? 44;
  const initials = () => (props.name ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span class={`avatar relative inline-block shrink-0 ${props.class ?? ''}`} style={{ width: `${s()}px`, height: `${s()}px` }}>
      <Show
        when={props.src}
        fallback={<span class="grid size-full place-items-center rounded-full bg-forest-100 text-sm font-semibold text-forest-800">{initials()}</span>}
      >
        <img src={mediaUrl(props.src)} alt="" loading="lazy" class={`size-full rounded-full object-cover ${props.ring ? 'ring-2 ring-white' : ''}`} />
      </Show>
      <Show when={props.online}><span class="absolute bottom-0 right-0 size-3 rounded-full border-2 border-white bg-emerald-500" /></Show>
    </span>
  );
}

export const Verified = () => <BadgeCheck size={16} class="inline shrink-0 fill-forest-700 text-white" aria-label="Verified" />;

export function Spinner(props: { size?: number; class?: string }) {
  return <LoaderCircle size={props.size ?? 22} class={`animate-spin text-forest-700 ${props.class ?? ''}`} aria-label="Loading" />;
}

export function Tabs<T extends string>(props: { items: { id: T; label: string; icon?: JSX.Element; badge?: number }[]; value: T; onChange: (v: T) => void; class?: string }) {
  return (
    <div role="tablist" class={`flex gap-1.5 overflow-x-auto rounded-full bg-[#ecefea] p-[0.22rem] scrollbar-none ${props.class ?? ''}`}>
      <For each={props.items}>
        {(it) => (
          <button
            type="button" role="tab" aria-selected={props.value === it.id ? 'true' : 'false'}
            class={`press flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-[0.62rem] text-[0.95rem] transition ${props.value === it.id ? 'bg-forest-800 font-medium text-white' : 'text-ink-700'}`}
            onClick={() => { tap(); props.onChange(it.id); }}
          >
            {it.icon}{it.label}
            <Show when={it.badge}><span class={`rounded-full px-1.5 text-[0.65rem] ${props.value === it.id ? 'bg-white/20' : 'bg-forest-700 text-white'}`}>{it.badge}</span></Show>
          </button>
        )}
      </For>
    </div>
  );
}

export function Chips<T extends string>(props: { items: { id: T; label: string; icon?: JSX.Element }[]; value: T; onChange: (v: T) => void; class?: string }) {
  return (
    <div class={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none ${props.class ?? ''}`}>
      <For each={props.items}>
        {(it) => (
          <button type="button" class="chip" aria-pressed={props.value === it.id ? 'true' : 'false'} onClick={() => { tap(); props.onChange(it.id); }}>
            {it.icon}{it.label}
          </button>
        )}
      </For>
    </div>
  );
}

export function SearchField(props: { value: string; onInput: (v: string) => void; placeholder: string; autofocus?: boolean; onSubmit?: () => void; label?: string }) {
  let el!: HTMLInputElement;
  onSettled(() => { if (props.autofocus) el.focus(); });
  return (
    <form role="search" class="relative" onSubmit={(e) => { e.preventDefault(); el.blur(); props.onSubmit?.(); }}>
      <Search size={16} class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-500" />
      <input
        ref={el} type="search" enterkeyhint="search" value={props.value} placeholder={props.placeholder} aria-label={props.label ?? props.placeholder}
        class="w-full rounded-full border border-[#e3e1db] bg-white/70 py-[0.72rem] pl-10 pr-10 text-[0.95rem] outline-none placeholder:text-ink-500/80 focus:border-forest-600"
        onInput={(e) => props.onInput(e.currentTarget.value)}
      />
      <Show when={props.value}>
        <button type="button" class="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-500" aria-label="Clear search" onClick={() => { props.onInput(''); el.focus(); }}>
          <X size={16} />
        </button>
      </Show>
    </form>
  );
}

export function Empty(props: { icon: JSX.Element; title: string; text?: string; action?: JSX.Element }) {
  return (
    <div class="flex flex-col items-center px-6 py-12 text-center fade-enter">
      <span class="grid size-16 place-items-center rounded-full bg-forest-100 text-forest-700">{props.icon}</span>
      <h3 class="mt-4 text-xl text-forest-900">{props.title}</h3>
      <Show when={props.text}><p class="mt-1.5 max-w-xs text-sm text-ink-500">{props.text}</p></Show>
      <Show when={props.action}><div class="mt-5">{props.action}</div></Show>
    </div>
  );
}

export function ErrorBox(props: { message: string; onRetry?: () => void }) {
  return (
    <div class="mx-4 my-6 flex flex-col items-center rounded-3xl bg-white p-6 text-center shadow-[var(--shadow-card)] fade-enter" role="alert">
      <CircleAlert size={32} class="text-red-500" />
      <p class="mt-3 text-sm text-ink-700">{props.message}</p>
      <Show when={props.onRetry}>
        <button type="button" class="btn-soft btn-sm mt-4" onClick={() => props.onRetry?.()}><RefreshCw size={15} /> Try again</button>
      </Show>
    </div>
  );
}

/** Loading → error → content, in one place. */
export function Async<T>(props: { data: T | undefined; loading: boolean; error: string | null; retry: () => void; skeleton?: JSX.Element; children: (d: T) => JSX.Element }) {
  return (
    <Show when={!props.error} fallback={<ErrorBox message={props.error!} onRetry={props.retry} />}>
      <Show when={props.data !== undefined && !(props.loading && props.data === undefined)} fallback={props.skeleton ?? <div class="grid place-items-center py-16"><Spinner /></div>}>
        {props.children(props.data as T)}
      </Show>
    </Show>
  );
}

export function SkeletonRows(props: { count?: number; avatar?: boolean; image?: boolean }) {
  return (
    <div class="space-y-3 px-4 py-2" aria-hidden="true">
      <For each={Array.from({ length: props.count ?? 5 })}>
        {() => (
          <div class="flex items-center gap-3">
            <Show when={props.avatar !== false}><div class={`skeleton shrink-0 ${props.image ? 'h-20 w-24 rounded-2xl' : 'size-12 rounded-full'}`} /></Show>
            <div class="flex-1 space-y-2"><div class="skeleton h-3.5 w-2/3 rounded-full" /><div class="skeleton h-3 w-1/2 rounded-full" /></div>
          </div>
        )}
      </For>
    </div>
  );
}

export function Toggle(props: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button" role="switch" aria-checked={props.checked ? 'true' : 'false'} aria-label={props.label} disabled={props.disabled}
      class={`relative h-7 w-12 shrink-0 rounded-full transition ${props.checked ? 'bg-forest-700' : 'bg-ink-500/30'} disabled:opacity-50`}
      onClick={() => { tap(); props.onChange(!props.checked); }}
    >
      <span class={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${props.checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  );
}

export function Row(props: { icon?: JSX.Element; title: string; text?: string; value?: string; onClick?: () => void; danger?: boolean; right?: JSX.Element }) {
  return (
    <button type="button" class="press flex w-full items-center gap-3 px-3 py-[0.38rem] text-left" onClick={() => props.onClick?.()}>
      <Show when={props.icon}><span class={props.danger ? 'text-red-600' : 'text-forest-800'}>{props.icon}</span></Show>
      <span class="min-w-0 flex-1">
        <span class={`block text-[0.95rem] font-medium ${props.danger ? 'text-red-600' : 'text-ink-900'}`}>{props.title}</span>
        <Show when={props.text}><span class="block truncate text-[0.78rem] text-ink-500">{props.text}</span></Show>
      </span>
      <Show when={props.value}><span class="text-[0.85rem] text-ink-500">{props.value}</span></Show>
      {props.right ?? <ChevronRight size={16} class="shrink-0 text-ink-500" />}
    </button>
  );
}

export function Group(props: { title?: string; children: JSX.Element }) {
  return (
    <section class="mt-3.5">
      <Show when={props.title}><h2 class="mb-1 px-1 text-[1.1rem] text-ink-900">{props.title}</h2></Show>
      <div class="divide-y divide-[#eceae4] overflow-hidden rounded-[1.1rem] border border-[#eceae4] bg-white/80">{props.children}</div>
    </section>
  );
}

export function Field(props: { label: string; error?: string; hint?: string; children: JSX.Element; count?: [number, number] }) {
  return (
    <div>
      <span class="label">{props.label}</span>
      {props.children}
      <div class="flex justify-between gap-3">
        <Show when={props.error} fallback={<span class="mt-1.5 text-xs text-ink-500">{props.hint}</span>}><p class="field-error" role="alert">{props.error}</p></Show>
        <Show when={props.count}><span class={`mt-1.5 text-xs ${props.count![0] > props.count![1] ? 'text-red-600' : 'text-ink-500'}`}>{props.count![0]}/{props.count![1]}</span></Show>
      </div>
    </div>
  );
}

/** Bottom sheet rendered in a portal (above the bottom nav). */
export function Sheet(props: { open: boolean; onClose: () => void; title?: string; children: JSX.Element; full?: boolean }) {
  return (
    <Show when={props.open}>
      <Portal>
        <div class="fixed inset-0 z-[80] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={props.title ?? 'Sheet'}>
          <div class="absolute inset-0 bg-forest-950/45 fade-enter" onClick={() => props.onClose()} />
          <div class={`sheet-enter relative flex flex-col rounded-t-[1.75rem] bg-cream-50 pb-safe shadow-2xl ${props.full ? 'h-[88dvh]' : 'max-h-[85dvh]'}`}>
            <div class="mx-auto mt-2.5 h-1.5 w-11 rounded-full bg-ink-500/25" />
            <Show when={props.title}>
              <div class="flex items-center justify-between px-5 pb-2 pt-3">
                <h2 class="text-2xl text-forest-900">{props.title}</h2>
                <button type="button" class="grid size-9 place-items-center rounded-full bg-white shadow" aria-label="Close" onClick={() => props.onClose()}><X size={18} /></button>
              </div>
            </Show>
            <div class="min-h-0 flex-1 overflow-y-auto">{props.children}</div>
          </div>
        </div>
      </Portal>
    </Show>
  );
}

export function Toasts() {
  return (
    <div class="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),0.75rem)] z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <For each={toasts()}>
        {(t) => (
          <div class={`fade-enter pointer-events-auto max-w-sm rounded-2xl px-4 py-3 text-sm shadow-lg ${t.tone === 'error' ? 'bg-red-600 text-white' : t.tone === 'info' ? 'bg-ink-900 text-white' : 'bg-forest-800 text-white'}`} role={t.tone === 'error' ? 'alert' : 'status'}>
            {t.text}
          </div>
        )}
      </For>
    </div>
  );
}

/** Two-step confirm used for destructive actions. */
export function useConfirm() {
  const [state, setState] = createSignal<{ title: string; text: string; action: string; resolve: (ok: boolean) => void } | null>(null);
  const ask = (title: string, text: string, action = 'Confirm') => new Promise<boolean>((resolve) => setState({ title, text, action, resolve }));
  const close = (ok: boolean) => { state()?.resolve(ok); setState(null); };
  const view = () => (
    <Sheet open={!!state()} onClose={() => close(false)}>
      <div class="px-6 pb-6 pt-4 text-center">
        <h2 class="text-2xl text-forest-900">{state()?.title}</h2>
        <p class="mt-2 text-sm text-ink-700">{state()?.text}</p>
        <div class="mt-6 grid gap-2">
          <button type="button" class="btn bg-red-600 text-white" onClick={() => close(true)}>{state()?.action}</button>
          <button type="button" class="btn-soft" onClick={() => close(false)}>Cancel</button>
        </div>
      </div>
    </Sheet>
  );
  return { ask, view };
}

export function PhotoSourceSheet() {
  return (
    <Sheet open={!!sourceAsk()} onClose={() => answerSource(null)} title="Add a photo">
      <div class="grid grid-cols-2 gap-3 px-4 pb-6">
        <button type="button" class="press flex flex-col items-center gap-2 rounded-2xl bg-white py-6 text-forest-900 shadow-[var(--shadow-card)]" onClick={() => answerSource('camera')}><Camera size={28} class="text-forest-700" /> Take photo</button>
        <button type="button" class="press flex flex-col items-center gap-2 rounded-2xl bg-white py-6 text-forest-900 shadow-[var(--shadow-card)]" onClick={() => answerSource('gallery')}><Images size={28} class="text-forest-700" /> From gallery</button>
      </div>
    </Sheet>
  );
}
