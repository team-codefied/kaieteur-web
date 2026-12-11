// Small SVG charts. No chart library: each draws in a fixed viewBox that scales with its box.
import { createSignal, For, Show } from 'solid-js';
import { compact } from '../lib/format.ts';

export const PALETTE = ['#0b3326', '#2e90fa', '#f5a524', '#e5484d', '#7c66dc', '#a8bdb9', '#1d5a47'];

/** Rounds the axis maximum up to a friendly number. */
function niceMax(v: number) {
  if (v <= 0) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const r = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 5 ? 5 : 10) * p;
  // The grid has four steps: keep each step a whole number.
  return r % 4 === 0 ? r : Math.ceil(v / 4) * 4;
}

export function Sparkline(props: { values: number[]; class?: string; color?: string }) {
  const path = () => {
    const v = props.values;
    const max = Math.max(...v);
    const min = Math.min(...v);
    const span = max - min || 1;
    return v.map((x, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * 100).toFixed(2)},${(26 - ((x - min) / span) * 22).toFixed(2)}`).join(' ');
  };
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" class={props.class} aria-hidden="true">
      <path d={path()} fill="none" stroke={props.color ?? '#1d5a47'} stroke-width="1.6" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

const W = 600;
const H = 220;
const PAD = { l: 40, r: 10, t: 12, b: 26 };

function Grid(props: { max: number; format?: (n: number) => string }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <For each={ticks}>
      {(t) => {
        const y = PAD.t + (1 - t) * (H - PAD.t - PAD.b);
        return (
          <g>
            <line x1={PAD.l} x2={W - PAD.r} y1={y} y2={y} stroke="#e7e1d4" stroke-dasharray={t ? '3 4' : undefined} />
            <text x={PAD.l - 6} y={y + 4} text-anchor="end" font-size="11" fill="#6b726e">{(props.format ?? compact)(Math.round(props.max * t))}</text>
          </g>
        );
      }}
    </For>
  );
}

/** Picks about `n` evenly spaced label indexes. */
const labelIdx = (len: number, n = 6) => {
  if (len <= n) return new Set(Array.from({ length: len }, (_, i) => i));
  const step = (len - 1) / (n - 1);
  return new Set(Array.from({ length: n }, (_, i) => Math.round(i * step)));
};

export function BarChart(props: { data: { label: string; value: number }[]; format?: (n: number) => string; color?: string; labelFormat?: (s: string) => string; ariaLabel: string }) {
  const [hover, setHover] = createSignal<number | null>(null);
  const max = () => niceMax(Math.max(0, ...props.data.map((d) => d.value)));
  const bw = () => (W - PAD.l - PAD.r) / Math.max(props.data.length, 1);
  const show = () => labelIdx(props.data.length, 9);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} class="h-auto w-full" role="img" aria-label={props.ariaLabel}>
      <Grid max={max()} format={props.format} />
      <For each={props.data}>
        {(d, i) => {
          const h = () => (d.value / max()) * (H - PAD.t - PAD.b);
          const x = () => PAD.l + i() * bw() + bw() * 0.18;
          return (
            <g onMouseEnter={() => setHover(i())} onMouseLeave={() => setHover(null)}>
              <rect x={x()} y={H - PAD.b - h()} width={bw() * 0.64} height={Math.max(h(), 0)} rx="3" fill={hover() === i() ? '#1d5a47' : props.color ?? '#0b3326'} />
              <rect x={PAD.l + i() * bw()} y={PAD.t} width={bw()} height={H - PAD.t - PAD.b} fill="transparent"><title>{`${(props.labelFormat ?? String)(d.label)}: ${(props.format ?? compact)(d.value)}`}</title></rect>
              <Show when={show().has(i())}>
                <text x={x() + bw() * 0.32} y={H - 8} text-anchor="middle" font-size="11" fill="#6b726e">{(props.labelFormat ?? String)(d.label)}</text>
              </Show>
            </g>
          );
        }}
      </For>
      <Show when={hover() != null}>
        {(() => {
          const d = props.data[hover()!]!;
          const x = Math.min(Math.max(PAD.l + hover()! * bw() + bw() / 2, PAD.l + 50), W - 60);
          return (
            <g pointer-events="none">
              <rect x={x - 50} y={2} width="100" height="22" rx="6" fill="#06241a" />
              <text x={x} y={17} text-anchor="middle" font-size="11" fill="#fff">{`${(props.labelFormat ?? String)(d.label)}: ${(props.format ?? compact)(d.value)}`}</text>
            </g>
          );
        })()}
      </Show>
    </svg>
  );
}

export interface Series { name: string; values: number[]; color: string }

/** Line/area chart with one or more series sharing an x axis. */
export function AreaChart(props: { labels: string[]; series: Series[]; format?: (n: number) => string; labelFormat?: (s: string) => string; ariaLabel: string; stacked?: boolean }) {
  const [hover, setHover] = createSignal<number | null>(null);
  const n = () => props.labels.length;
  const max = () => niceMax(Math.max(0, ...props.series.flatMap((s) => s.values)));
  const x = (i: number) => PAD.l + (n() <= 1 ? 0 : (i / (n() - 1)) * (W - PAD.l - PAD.r));
  const y = (v: number) => PAD.t + (1 - v / max()) * (H - PAD.t - PAD.b);
  const line = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = (vals: number[]) => `${line(vals)} L${x(vals.length - 1)},${H - PAD.b} L${x(0)},${H - PAD.b} Z`;
  const show = () => labelIdx(n(), 7);
  const fmt = (v: number) => (props.format ?? compact)(v);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      class="h-auto w-full"
      role="img"
      aria-label={props.ariaLabel}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        const i = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n() - 1));
        setHover(i >= 0 && i < n() ? i : null);
      }}
      onMouseLeave={() => setHover(null)}
    >
      <defs>
        <For each={props.series}>
          {(s, i) => (
            <linearGradient id={`g-${props.ariaLabel.replace(/\W/g, '')}-${i()}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color={s.color} stop-opacity="0.28" />
              <stop offset="100%" stop-color={s.color} stop-opacity="0.02" />
            </linearGradient>
          )}
        </For>
      </defs>
      <Grid max={max()} format={props.format} />
      <For each={props.series}>
        {(s, i) => (
          <g>
            <path d={area(s.values)} fill={`url(#g-${props.ariaLabel.replace(/\W/g, '')}-${i()})`} />
            <path d={line(s.values)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" />
          </g>
        )}
      </For>
      <For each={props.labels}>
        {(l, i) => (
          <Show when={show().has(i())}>
            <text x={x(i())} y={H - 8} text-anchor={i() === 0 ? 'start' : i() === n() - 1 ? 'end' : 'middle'} font-size="11" fill="#6b726e">{(props.labelFormat ?? String)(l)}</text>
          </Show>
        )}
      </For>
      <Show when={hover() != null}>
        {(() => {
          const i = hover()!;
          const bx = Math.min(Math.max(x(i) + 8, PAD.l), W - 150);
          return (
            <g pointer-events="none">
              <line x1={x(i)} x2={x(i)} y1={PAD.t} y2={H - PAD.b} stroke="#a8bdb9" />
              <For each={props.series}>{(s) => <circle cx={x(i)} cy={y(s.values[i] ?? 0)} r="3.5" fill="#fff" stroke={s.color} stroke-width="2" />}</For>
              <rect x={bx} y={PAD.t} width="140" height={20 + props.series.length * 15} rx="6" fill="#06241a" opacity="0.94" />
              <text x={bx + 8} y={PAD.t + 15} font-size="11" fill="#ecd3a0">{(props.labelFormat ?? String)(props.labels[i] ?? '')}</text>
              <For each={props.series}>{(s, k) => <text x={bx + 8} y={PAD.t + 30 + k() * 15} font-size="11" fill="#fff">{`${s.name}: ${fmt(s.values[i] ?? 0)}`}</text>}</For>
            </g>
          );
        })()}
      </Show>
    </svg>
  );
}

export function Legend(props: { items: { name: string; color: string; value?: string }[]; vertical?: boolean }) {
  return (
    <ul class={props.vertical ? 'space-y-2.5' : 'flex flex-wrap gap-x-4 gap-y-1'}>
      <For each={props.items}>
        {(i) => (
          <li class="flex items-center gap-2 text-[0.82rem] text-ink-700">
            <span class="size-2.5 shrink-0 rounded-full" style={{ background: i.color }} />
            <span class="flex-1">{i.name}</span>
            <Show when={i.value}><span class="font-medium text-ink-900">{i.value}</span></Show>
          </li>
        )}
      </For>
    </ul>
  );
}

export function Donut(props: { data: { label: string; value: number; color: string }[]; center: string; sub?: string; size?: number }) {
  const total = () => props.data.reduce((n, d) => n + d.value, 0);
  const arcs = () => {
    let a = -Math.PI / 2;
    return props.data.filter((d) => d.value > 0).map((d) => {
      const sweep = (d.value / (total() || 1)) * Math.PI * 2;
      const s = a;
      a += sweep;
      return { ...d, s, e: a, sweep };
    });
  };
  const R = 52;
  const r = 34;
  const pt = (rad: number, ang: number) => `${(60 + rad * Math.cos(ang)).toFixed(2)},${(60 + rad * Math.sin(ang)).toFixed(2)}`;
  return (
    <svg viewBox="0 0 120 120" style={{ width: `${props.size ?? 160}px`, height: `${props.size ?? 160}px` }} class="shrink-0" role="img" aria-label={`${props.center} ${props.sub ?? ''}`}>
      <Show when={total() > 0} fallback={<circle cx="60" cy="60" r={(R + r) / 2} fill="none" stroke="#efe7d6" stroke-width={R - r} />}>
        <For each={arcs()}>
          {(x) => (
            <Show
              when={x.sweep < Math.PI * 2 - 1e-6}
              fallback={<circle cx="60" cy="60" r={(R + r) / 2} fill="none" stroke={x.color} stroke-width={R - r}><title>{`${x.label}: ${x.value}`}</title></circle>}
            >
              <path d={`M${pt(R, x.s)} A${R},${R} 0 ${x.sweep > Math.PI ? 1 : 0} 1 ${pt(R, x.e)} L${pt(r, x.e)} A${r},${r} 0 ${x.sweep > Math.PI ? 1 : 0} 0 ${pt(r, x.s)} Z`} fill={x.color} stroke="#fff" stroke-width="1">
                <title>{`${x.label}: ${x.value}`}</title>
              </path>
            </Show>
          )}
        </For>
      </Show>
      <text x="60" y={props.sub ? 60 : 65} text-anchor="middle" font-size="15" font-weight="700" fill="#1b1f1d">{props.center}</text>
      <Show when={props.sub}><text x="60" y="74" text-anchor="middle" font-size="8" fill="#6b726e">{props.sub}</text></Show>
    </svg>
  );
}

/** Horizontal progress bars (e.g. top categories). */
export function Bars(props: { items: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = () => Math.max(1, ...props.items.map((i) => i.value));
  return (
    <ul class="space-y-3">
      <For each={props.items}>
        {(i, k) => (
          <li>
            <div class="flex items-center justify-between text-[0.82rem]"><span class="text-ink-700">{i.label}</span><span class="font-medium">{(props.format ?? compact)(i.value)}</span></div>
            <div class="mt-1 h-1.5 rounded-full bg-cream-200"><div class="h-full rounded-full" style={{ width: `${(i.value / max()) * 100}%`, background: PALETTE[k() % PALETTE.length] }} /></div>
          </li>
        )}
      </For>
    </ul>
  );
}
