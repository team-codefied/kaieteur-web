import { createEffect, createSignal, For, onCleanup, onSettled, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Portal } from '@solidjs/web';
import ArrowUp from '@lucide/solid/icons/arrow-up';
import ArrowDown from '@lucide/solid/icons/arrow-down';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import Search from '@lucide/solid/icons/search';
import X from '@lucide/solid/icons/x';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import CircleAlert from '@lucide/solid/icons/circle-exclamation-point';
import Inbox from '@lucide/solid/icons/inbox';
import RotateCw from '@lucide/solid/icons/rotate-cw';
import Calendar from '@lucide/solid/icons/calendar';
import CheckCircle from '@lucide/solid/icons/circle-check';
import { mediaUrl } from '../lib/config.ts';
import { answerConfirm, confirmState, toasts } from '../lib/ui.ts';
import { cap, daysAgo, num, today, ymd } from '../lib/format.ts';
import { Sparkline } from './charts.tsx';

// ── Identity ──────────────────────────────────────────────────────────
export function Logo(props: { light?: boolean; small?: boolean }) {
  return (
    <span class="flex flex-col items-center text-center">
      <img src="/media/emblem-192.webp" alt="" width="64" height="64" class={props.small ? 'size-10' : 'size-16'} />
      <span class={`mt-1 block font-display leading-none ${props.small ? 'text-xl' : 'text-[1.9rem]'} ${props.light ? 'text-gold-300' : 'text-forest-900'}`}>KAIETEUR</span>
      <span class={`mt-1 block text-[0.62rem] font-medium tracking-[0.3em] ${props.light ? 'text-gold-400' : 'text-gold-600'}`}>EL DORADO</span>
    </span>
  );
}

export function Avatar(props: { src?: string; name?: string; size?: number; class?: string }) {
  const s = () => props.size ?? 36;
  const initials = () => (props.name ?? '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return (
    <span class={`inline-block shrink-0 ${props.class ?? ''}`} style={{ width: `${s()}px`, height: `${s()}px` }}>
      <Show when={props.src} fallback={<span class="grid size-full place-items-center rounded-full bg-forest-100 text-[0.7rem] font-semibold text-forest-800">{initials()}</span>}>
        <img src={mediaUrl(props.src)} alt="" loading="lazy" class="size-full rounded-full object-cover" />
      </Show>
    </span>
  );
}

export function Thumb(props: { src?: string; class?: string; alt?: string }) {
  return (
    <Show when={props.src} fallback={<span class={`grid shrink-0 place-items-center rounded-lg bg-cream-200 text-ink-500 ${props.class ?? 'h-11 w-16'}`}><Inbox size={16} /></span>}>
      <img src={mediaUrl(props.src)} alt={props.alt ?? ''} loading="lazy" class={`shrink-0 rounded-lg object-cover ${props.class ?? 'h-11 w-16'}`} />
    </Show>
  );
}

// ── Status badges ─────────────────────────────────────────────────────
const TONES: Record<string, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  blue: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  gray: 'bg-cream-200/70 text-ink-700 ring-ink-500/10',
  gold: 'bg-sand-200 text-gold-600 ring-gold-500/20',
};
const STATUS_TONE: Record<string, keyof typeof TONES> = {
  active: 'green', published: 'green', resolved: 'green', completed: 'green', paid: 'green', live: 'red', approved: 'green', replied: 'green',
  pending: 'amber', 'under-review': 'blue', scheduled: 'blue', upcoming: 'blue', placed: 'blue', shipped: 'violet', new: 'amber', read: 'gray',
  flagged: 'red', reported: 'red', banned: 'red', removed: 'red', escalated: 'red', rejected: 'red', cancelled: 'gray', refunded: 'gray',
  hidden: 'gray', inactive: 'gray', archived: 'gray', ended: 'gray', dismissed: 'gray', sold: 'violet', featured: 'gold',
  owner: 'gold', admin: 'violet', moderator: 'violet', creator: 'blue', member: 'gray', public: 'green', private: 'gray',
};

export function Badge(props: { value: string; tone?: keyof typeof TONES; label?: string }) {
  const tone = () => TONES[props.tone ?? STATUS_TONE[props.value] ?? 'gray'];
  return <span class={`inline-flex items-center rounded-md px-2 py-0.5 text-[0.72rem] font-medium ring-1 ring-inset whitespace-nowrap ${tone()}`}>{props.label ?? cap(props.value === 'member' ? 'user' : props.value)}</span>;
}

// ── KPI cards ─────────────────────────────────────────────────────────
export function Change(props: { value: number | null | undefined; invert?: boolean; suffix?: string }) {
  return (
    <Show when={props.value != null} fallback={<span class="text-xs text-ink-500">No earlier data</span>}>
      {(() => {
        const v = props.value!;
        const good = props.invert ? v <= 0 : v >= 0;
        return (
          <span class={`inline-flex items-center gap-0.5 text-[0.8rem] font-semibold ${good ? 'text-emerald-700' : 'text-red-600'}`}>
            {v >= 0 ? <ArrowUp size={13} stroke-width={2.5} /> : <ArrowDown size={13} stroke-width={2.5} />}
            {v >= 0 ? '+' : ''}{v}%
            <Show when={props.suffix}><span class="ml-1 font-normal text-ink-500">{props.suffix}</span></Show>
          </span>
        );
      })()}
    </Show>
  );
}

export function Kpi(props: { icon: JSX.Element; label: string; value: number | string; change?: number | null; spark?: number[]; sub?: string; invert?: boolean; tone?: 'red'; valueFirst?: boolean }) {
  const value = () => <p class="whitespace-nowrap text-[1.3rem] font-semibold leading-tight text-ink-900 2xl:text-[1.45rem]">{typeof props.value === 'number' ? num(props.value) : props.value}</p>;
  const label = () => <p class="text-[0.8rem] leading-snug text-ink-700">{props.label}</p>;
  return (
    <div class="panel flex min-w-0 items-start gap-2.5 p-3 2xl:gap-3.5 2xl:p-4">
      <span class={`hidden size-11 shrink-0 place-items-center rounded-full sm:grid 2xl:size-14 ${props.tone === 'red' ? 'bg-red-100/70 text-red-700' : 'bg-sand-200/80 text-forest-800'}`}>{props.icon}</span>
      <div class="min-w-0 flex-1">
        <Show when={props.valueFirst} fallback={<>{label()}{value()}</>}>{value()}{label()}</Show>
        <Show when={props.change != null}>
          <div class="mt-1"><Change value={props.change} invert={props.invert} /></div>
          <Show when={!props.spark}><p class="text-xs text-ink-500">vs last month</p></Show>
        </Show>
        <Show when={props.sub}><p class="text-xs text-ink-500">{props.sub}</p></Show>
        <Show when={props.spark && props.spark.length > 1}><Sparkline values={props.spark!} class="mt-1 h-6 w-full" /></Show>
      </div>
    </div>
  );
}

export function KpiSkeleton(props: { count: number }) {
  return <For each={Array.from({ length: props.count })}>{() => <div class="panel h-[7.2rem] p-4"><div class="skeleton h-full" /></div>}</For>;
}

// ── Panels ────────────────────────────────────────────────────────────
export function Panel(props: { title?: string; action?: JSX.Element; class?: string; children: JSX.Element; pad?: boolean }) {
  return (
    <section class={`panel min-w-0 ${props.pad === false ? '' : 'p-5'} ${props.class ?? ''}`}>
      <Show when={props.title || props.action}>
        <div class={`mb-3 flex items-center justify-between gap-3 ${props.pad === false ? 'px-5 pt-5' : ''}`}>
          <Show when={props.title}><h2 class="font-sans text-[1.02rem] font-semibold text-ink-900">{props.title}</h2></Show>
          {props.action}
        </div>
      </Show>
      {props.children}
    </section>
  );
}

export function LinkButton(props: { onClick: () => void; children: JSX.Element }) {
  return <button type="button" class="text-[0.82rem] font-semibold text-forest-700 hover:underline" onClick={props.onClick}>{props.children}</button>;
}

// ── Tabs & filters ────────────────────────────────────────────────────
export function Tabs(props: { items: { id: string; label: string; count?: number }[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" class="flex min-w-0 flex-wrap gap-1">
      <For each={props.items}>
        {(t) => (
          <button type="button" role="tab" class="tab" aria-selected={(props.value === t.id) ? 'true' : 'false'} onClick={() => props.onChange(t.id)}>
            {t.label}
            <Show when={t.count != null}><span class={`ml-1.5 rounded-full px-1.5 text-[0.7rem] ${props.value === t.id ? 'bg-white/20' : 'bg-cream-200'}`}>{t.count}</span></Show>
          </button>
        )}
      </For>
    </div>
  );
}

export function Select(props: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; class?: string; placeholder?: string }) {
  return (
    <select aria-label={props.label} class={`field w-auto min-w-36 cursor-pointer pr-8 ${props.class ?? ''}`} value={props.value} onChange={(e) => props.onChange(e.currentTarget.value)}>
      <Show when={props.placeholder !== undefined}><option value="">{props.placeholder}</option></Show>
      <For each={props.options}>{(o) => <option value={o.value}>{o.label}</option>}</For>
    </select>
  );
}

export function SearchInput(props: { value: string; onSearch: (v: string) => void; placeholder: string; class?: string }) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));
  return (
    <label class={`relative block ${props.class ?? 'w-full sm:w-72'}`}>
      <Search size={16} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
      <input
        type="search"
        class="field pl-9"
        placeholder={props.placeholder}
        aria-label={props.placeholder}
        value={props.value}
        onInput={(e) => {
          const v = e.currentTarget.value;
          clearTimeout(timer);
          timer = setTimeout(() => props.onSearch(v.trim()), 300);
        }}
      />
    </label>
  );
}

const RANGES = [
  { id: '7', label: 'Last 7 days' },
  { id: '30', label: 'Last 30 days' },
  { id: '90', label: 'Last 90 days' },
];

/** Date range: quick presets plus custom from/to. Emits YYYY-MM-DD strings. */
export function DateRange(props: { from: string; to: string; onChange: (from: string, to: string) => void; allowEmpty?: boolean }) {
  const [open, setOpen] = createSignal(false);
  const [err, setErr] = createSignal('');
  let fromEl!: HTMLInputElement;
  let toEl!: HTMLInputElement;
  const label = () => (props.from || props.to ? `${props.from ? ymd(props.from) : '…'} - ${props.to ? ymd(props.to) : '…'}` : 'Any date');
  return (
    <div class="relative">
      <button type="button" class="btn-outline" aria-expanded={(open()) ? 'true' : 'false'} onClick={() => setOpen(!open())}>
        <Calendar size={15} /> {label()}
      </button>
      <Show when={open()}>
        <div class="fixed inset-0 z-30" onClick={() => setOpen(false)} />
        <div class="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-line bg-white p-3 shadow-[var(--shadow-lift)]" style={{ animation: 'pop-in 140ms ease-out' }}>
          <div class="flex flex-wrap gap-1">
            <For each={RANGES}>{(r) => <button type="button" class="btn-outline btn-sm" onClick={() => { props.onChange(daysAgo(Number(r.id) - 1), today()); setOpen(false); }}>{r.label}</button>}</For>
            <Show when={props.allowEmpty}><button type="button" class="btn-ghost btn-sm" onClick={() => { props.onChange('', ''); setOpen(false); }}>Any date</button></Show>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2">
            <label><span class="label">From</span><input ref={fromEl} type="date" class="field px-2" value={props.from} max={today()} /></label>
            <label><span class="label">To</span><input ref={toEl} type="date" class="field px-2" value={props.to} /></label>
          </div>
          <Show when={err()}><p class="field-error">{err()}</p></Show>
          <button
            type="button"
            class="btn-primary mt-3 w-full"
            onClick={() => {
              const f = fromEl.value;
              const t = toEl.value;
              if (!props.allowEmpty && (!f || !t)) return setErr('Choose both dates.');
              if (f && t && f > t) return setErr('The start date must be before the end date.');
              setErr('');
              props.onChange(f, t);
              setOpen(false);
            }}
          >
            Apply
          </button>
        </div>
      </Show>
    </div>
  );
}

// ── Table, pagination and states ──────────────────────────────────────
export function Table(props: { children: JSX.Element; minWidth?: number }) {
  return (
    <div class="overflow-x-auto">
      <table class="w-full text-left text-[0.84rem]" style={{ 'min-width': `${props.minWidth ?? 720}px` }}>{props.children}</table>
    </div>
  );
}
export const th = 'border-b border-line px-2 py-2.5 text-[0.76rem] font-medium text-ink-500 whitespace-nowrap';
export const td = 'border-b border-line/70 px-2 py-2 align-middle';

export function rowClass(selected: boolean) {
  return `cursor-pointer transition ${selected ? 'bg-forest-100/60' : 'hover:bg-cream-50'}`;
}

export function Pagination(props: { page: number; pages: number; total: number; pageSize: number; noun: string; onPage: (p: number) => void; onPageSize?: (n: number) => void }) {
  /** 1 2 3 4 5 … last, keeping the current page in the middle of the run. */
  const numbers = () => {
    const { page, pages } = props;
    if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1) as (number | '…')[];
    const start = Math.min(Math.max(page - 2, 1), pages - 4);
    const run: (number | '…')[] = Array.from({ length: 5 }, (_, i) => start + i);
    if (start > 1) run.unshift(1, ...(start > 2 ? (['…'] as const) : []));
    if (start + 4 < pages) run.push(...(start + 4 < pages - 1 ? (['…'] as const) : []), pages);
    return run;
  };
  const from = () => (props.total ? (props.page - 1) * props.pageSize + 1 : 0);
  const to = () => Math.min(props.page * props.pageSize, props.total);
  return (
    <div class="flex flex-wrap items-center justify-between gap-3 px-1 pt-4 text-[0.82rem] text-ink-700">
      <p>Showing {from()} to {to()} of {num(props.total)} {props.noun}</p>
      <nav class="flex items-center gap-1" aria-label="Pagination">
        <button type="button" class="btn-outline btn-sm" disabled={props.page <= 1} aria-label="Previous page" onClick={() => props.onPage(props.page - 1)}><ChevronLeft size={15} /></button>
        <For each={numbers()}>
          {(n) => (n === '…' ? <span class="px-1 text-ink-500">…</span> : (
            <button type="button" class={`min-w-8 rounded-lg px-2 py-1.5 text-xs font-medium ${n === props.page ? 'bg-forest-800 text-white' : 'border border-line bg-white hover:bg-cream-50'}`} aria-current={n === props.page ? 'page' : undefined} onClick={() => props.onPage(n)}>{n}</button>
          ))}
        </For>
        <button type="button" class="btn-outline btn-sm" disabled={props.page >= props.pages} aria-label="Next page" onClick={() => props.onPage(props.page + 1)}><ChevronRight size={15} /></button>
      </nav>
      <Show when={props.onPageSize} fallback={<span />}>
        <label class="flex items-center gap-2">Rows per page
          <select class="field w-auto py-1.5" value={String(props.pageSize)} onChange={(e) => props.onPageSize!(Number(e.currentTarget.value))}>
            <For each={[10, 20, 50]}>{(n) => <option value={String(n)}>{n}</option>}</For>
          </select>
        </label>
      </Show>
    </div>
  );
}

export function Empty(props: { title: string; body?: string; action?: JSX.Element }) {
  return (
    <div class="grid place-items-center px-6 py-12 text-center">
      <span class="grid size-12 place-items-center rounded-full bg-cream-200 text-ink-500"><Inbox size={22} /></span>
      <p class="mt-3 font-semibold text-ink-900">{props.title}</p>
      <Show when={props.body}><p class="mt-1 max-w-sm text-[0.84rem] text-ink-500">{props.body}</p></Show>
      <Show when={props.action}><div class="mt-4">{props.action}</div></Show>
    </div>
  );
}

export function ErrorBox(props: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" class="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.86rem] text-red-700">
      <CircleAlert size={18} class="shrink-0" />
      <span class="flex-1">{props.message}</span>
      <Show when={props.onRetry}><button type="button" class="btn-outline btn-sm" onClick={props.onRetry}><RotateCw size={14} /> Try again</button></Show>
    </div>
  );
}

export function SkeletonRows(props: { rows?: number; height?: number }) {
  return (
    <div class="space-y-2 py-2">
      <For each={Array.from({ length: props.rows ?? 6 })}>{() => <div class="skeleton" style={{ height: `${props.height ?? 44}px` }} />}</For>
    </div>
  );
}

export function Notice(props: { children: JSX.Element; tone?: 'info' | 'warn' }) {
  return (
    <p class={`rounded-xl border px-3.5 py-2.5 text-[0.8rem] leading-relaxed ${props.tone === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-forest-700/15 bg-forest-100/50 text-forest-900'}`}>{props.children}</p>
  );
}

// ── Menus ─────────────────────────────────────────────────────────────
export type MenuItem = { label: string; onClick: () => void; danger?: boolean; hidden?: boolean; icon?: JSX.Element };

/** "…" row menu. Clicks inside do not select the row. */
export function RowMenu(props: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = createSignal(false);
  const visible = () => props.items.filter((i) => !i.hidden);
  return (
    <div class="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button type="button" class="grid size-8 place-items-center rounded-lg text-ink-700 hover:bg-cream-200" aria-label={props.label ?? 'More actions'} aria-haspopup="menu" aria-expanded={(open()) ? 'true' : 'false'} onClick={() => setOpen(!open())}>
        <Ellipsis size={18} />
      </button>
      <Show when={open()}>
        <div class="fixed inset-0 z-30" onClick={() => setOpen(false)} />
        <div role="menu" class="absolute right-0 z-40 mt-1 min-w-44 overflow-hidden rounded-xl border border-line bg-white py-1 text-left shadow-[var(--shadow-lift)]" style={{ animation: 'pop-in 120ms ease-out' }}>
          <For each={visible()}>
            {(i) => (
              <button type="button" role="menuitem" class={`flex w-full items-center gap-2 px-3 py-2 text-[0.84rem] hover:bg-cream-50 ${i.danger ? 'text-red-600' : 'text-ink-900'}`} onClick={() => { setOpen(false); i.onClick(); }}>
                {i.icon}{i.label}
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

// ── Forms ─────────────────────────────────────────────────────────────
export function Field(props: { label: string; error?: string; hint?: string; children: JSX.Element; class?: string }) {
  return (
    <label class={`block ${props.class ?? ''}`}>
      <span class="label">{props.label}</span>
      {props.children}
      <Show when={props.error} fallback={<Show when={props.hint}><span class="mt-1 block text-xs text-ink-500">{props.hint}</span></Show>}>
        <span class="field-error block">{props.error}</span>
      </Show>
    </label>
  );
}

export function Toggle(props: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={(props.checked) ? 'true' : 'false'}
      aria-label={props.label}
      disabled={props.disabled}
      class={`relative h-6 w-11 shrink-0 rounded-full transition ${props.checked ? 'bg-forest-700' : 'bg-ink-500/30'} disabled:opacity-50`}
      onClick={() => props.onChange(!props.checked)}
    >
      <span class={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${props.checked ? 'left-[1.375rem]' : 'left-0.5'}`} />
    </button>
  );
}

// ── Overlays ──────────────────────────────────────────────────────────
export function Modal(props: { open: boolean; title: string; onClose: () => void; children: JSX.Element; footer?: JSX.Element; wide?: boolean }) {
  createEffect(
    () => props.open,
    (open) => {
      if (!open) return;
      const onKey = (e: KeyboardEvent) => e.key === 'Escape' && props.onClose();
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    },
  );
  return (
    <Show when={props.open}>
      <Portal>
        <div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-forest-950/45 p-4" style={{ animation: 'fade-in 120ms' }} onClick={(e) => e.target === e.currentTarget && props.onClose()}>
          <div role="dialog" aria-modal="true" aria-label={props.title} class={`w-full ${props.wide ? 'max-w-2xl' : 'max-w-lg'} rounded-2xl bg-white shadow-[var(--shadow-lift)]`} style={{ animation: 'pop-in 160ms ease-out' }}>
            <div class="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 class="font-sans text-[1.05rem] font-semibold">{props.title}</h2>
              <button type="button" class="grid size-8 place-items-center rounded-lg hover:bg-cream-200" aria-label="Close" onClick={props.onClose}><X size={18} /></button>
            </div>
            <div class="max-h-[70vh] overflow-y-auto px-5 py-4">{props.children}</div>
            <Show when={props.footer}><div class="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{props.footer}</div></Show>
          </div>
        </div>
      </Portal>
    </Show>
  );
}

export function ConfirmDialog() {
  const [typed, setTyped] = createSignal('');
  let input: HTMLInputElement | undefined;
  return (
    <Show when={confirmState()}>
      {(c) => {
        setTimeout(() => input?.focus(), 50);
        return (
          <Modal
            open
            title={c().title}
            onClose={() => { setTyped(''); answerConfirm(false); }}
            footer={
              <>
                <button type="button" class="btn-outline" onClick={() => { setTyped(''); answerConfirm(false); }}>Cancel</button>
                <button
                  type="button"
                  class={c().danger ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-primary'}
                  disabled={!!c().typeToConfirm && typed() !== c().typeToConfirm}
                  onClick={() => { setTyped(''); answerConfirm(true); }}
                >
                  {c().confirm}
                </button>
              </>
            }
          >
            <p class="text-[0.88rem] leading-relaxed text-ink-700">{c().body}</p>
            <Show when={c().typeToConfirm}>
              <label class="mt-4 block">
                <span class="label">Type {c().typeToConfirm} to confirm</span>
                <input ref={input} class="field" autocomplete="off" onInput={(e) => setTyped(e.currentTarget.value)} />
              </label>
            </Show>
          </Modal>
        );
      }}
    </Show>
  );
}

export function Toasts() {
  return (
    <Portal>
      <div class="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-80 max-w-[calc(100vw-2.5rem)] flex-col gap-2" aria-live="polite">
        <For each={toasts()}>
          {(t) => (
            <div class={`pointer-events-auto flex items-start gap-2 rounded-xl px-4 py-3 text-[0.86rem] shadow-[var(--shadow-lift)] ${t.tone === 'error' ? 'bg-red-600 text-white' : 'bg-forest-900 text-white'}`} style={{ animation: 'pop-in 160ms ease-out' }}>
              <Show when={t.tone === 'error'} fallback={<CheckCircle size={17} class="mt-0.5 shrink-0" />}><CircleAlert size={17} class="mt-0.5 shrink-0" /></Show>
              <span>{t.text}</span>
            </div>
          )}
        </For>
      </div>
    </Portal>
  );
}

/** Detail side panel wrapper: sticky on wide screens. */
export function Side(props: { children: JSX.Element }) {
  return <aside data-detail class="flex min-w-0 scroll-mt-20 flex-col gap-4 xl:sticky xl:top-20 xl:self-start">{props.children}</aside>;
}

/** Runs `fn` once after mount (Solid 2: writes must happen outside the component body). */
export function onMount(fn: () => void | (() => void)) {
  onSettled(() => {
    const r = fn();
    return typeof r === 'function' ? r : undefined;
  });
}
