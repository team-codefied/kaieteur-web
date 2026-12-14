import { createSignal, For, Show } from 'solid-js';
import { DemoReport } from './analytics-demo.tsx';
import { here } from '../lib/router.ts';
import Users from '@lucide/solid/icons/users';
import Eye from '@lucide/solid/icons/eye';
import Heart from '@lucide/solid/icons/heart';
import DollarSign from '@lucide/solid/icons/circle-dollar-sign';
import Radio from '@lucide/solid/icons/radio';
import Download from '@lucide/solid/icons/download';
import Lightbulb from '@lucide/solid/icons/lightbulb';
import { api } from '../lib/session.ts';
import { useData } from '../lib/data.ts';
import { toast } from '../lib/ui.ts';
import { cap, compact, daysAgo, money, num, shortDay, today } from '../lib/format.ts';
import { downloadCsv } from '../lib/csv.ts';
import { DateRange, ErrorBox, Kpi, KpiSkeleton, Panel, SkeletonRows, Tabs, Thumb } from '../components/ui.tsx';
import { AreaChart, Donut, Legend, PALETTE } from '../components/charts.tsx';
import { PageHeader } from '../components/shell.tsx';
import { ActivityList } from './overview.tsx';

const TOP = {
  posts: { label: 'Posts', a: 'Likes', b: 'Comments', link: '/content' },
  streams: { label: 'Live Streams', a: 'Views', b: 'Watching', link: '/streams' },
  listings: { label: 'Listings', a: 'Views', b: 'Orders', link: '/marketplace' },
  communities: { label: 'Communities', a: 'Members', b: 'Posts', link: '/communities' },
} as const;
type TopKey = keyof typeof TOP;

export default function Analytics() {
  // The sample report covers September 2026; the date picker opens on that month.
  const sample = useData(() => api.admin.analytics({}));
  return (
    <Show when={!sample.loading() || sample.data()} fallback={<div class="panel h-72 p-5"><div class="skeleton h-full" /></div>}>
      <Show when={sample.data()?.demo} fallback={<LiveAnalytics />}>{(demo) => <DemoReport demo={demo()} />}</Show>
    </Show>
  );
}

function LiveAnalytics() {
  const [from, setFrom] = createSignal(here().query.get('from') ?? daysAgo(29));
  const [to, setTo] = createSignal(here().query.get('to') ?? today());
  const [top, setTop] = createSignal<TopKey>('posts');
  const d = useData(() => api.admin.analytics({ from: from(), to: to() }), () => `${from()}|${to()}`);

  function exportCsv() {
    const x = d.data();
    if (!x) return;
    const rows = x.userGrowth.map((p, i) => ({
      date: p.label, total_members: p.value,
      text_posts: x.content[i]?.text ?? 0, image_posts: x.content[i]?.images ?? 0, video_posts: x.content[i]?.videos ?? 0, live_posts: x.content[i]?.streams ?? 0,
      marketplace_orders_usd: x.marketplace.series[i]?.value ?? 0, stream_views: x.streams.series[i]?.value ?? 0,
    }));
    if (!downloadCsv(`kaieteur-analytics-${x.range.from}-to-${x.range.to}.csv`, rows)) toast('Nothing to export for this range.', 'info');
  }

  return (
    <>
      <PageHeader title="Reports & Analytics" crumb="Reports & Analytics" subtitle="Track growth, engagement and marketplace performance" actions={
        <>
          <DateRange from={from()} to={to()} onChange={(f, t) => { setFrom(f); setTo(t); }} />
          <button type="button" class="btn-primary" disabled={!d.data()} onClick={exportCsv}><Download size={15} /> Export CSV</button>
        </>
      } />
      <Show when={d.error()}><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></Show>

      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <Show when={d.data()?.kpis} fallback={<KpiSkeleton count={5} />}>
          {(k) => (
            <>
              <Kpi icon={<Users size={22} />} label="Total Members" value={k().users.value} change={k().users.change} sub="Change in new sign-ups" />
              <Kpi icon={<Eye size={22} />} label="Post Views" value={k().views.value} change={k().views.change} />
              <Kpi icon={<Heart size={22} />} label="Engagement" value={k().engagement.value} change={k().engagement.change} sub="Likes, comments, shares" />
              <Kpi icon={<DollarSign size={22} />} label="Marketplace Sales" value={money(k().revenue.value)} change={k().revenue.change} />
              <Kpi icon={<Radio size={22} />} label="Stream Views" value={k().streamViews.value} change={k().streamViews.change} />
            </>
          )}
        </Show>
      </div>
      <p class="mt-2 text-xs text-ink-500">Changes compare the selected range with the same number of days before it. Sales are order records; no payments are processed in the beta.</p>

      <Show when={d.data()} fallback={<div class="mt-4 grid gap-4 xl:grid-cols-2"><div class="panel h-72 p-5"><div class="skeleton h-full" /></div><div class="panel h-72 p-5"><div class="skeleton h-full" /></div></div>}>
        {(x) => (
          <>
            <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1fr]">
              <Panel title="User Growth" action={<span class="text-xs text-ink-500">Total members</span>}>
                <AreaChart labels={x().userGrowth.map((p) => p.label)} series={[{ name: 'Members', values: x().userGrowth.map((p) => p.value), color: '#0b3326' }]} labelFormat={shortDay} ariaLabel="Total members over the selected range" />
              </Panel>
              <Panel title="Content Created" action={<span class="text-xs text-ink-500">New posts per day</span>}>
                <AreaChart
                  labels={x().content.map((p) => p.label)}
                  series={[
                    { name: 'Text', values: x().content.map((p) => p.text), color: PALETTE[0]! },
                    { name: 'Images', values: x().content.map((p) => p.images), color: PALETTE[1]! },
                    { name: 'Videos', values: x().content.map((p) => p.videos), color: PALETTE[2]! },
                    { name: 'Live', values: x().content.map((p) => p.streams), color: PALETTE[3]! },
                  ]}
                  labelFormat={shortDay}
                  ariaLabel="New posts per day by type"
                />
                <div class="mt-2"><Legend items={[{ name: 'Text', color: PALETTE[0]! }, { name: 'Images', color: PALETTE[1]! }, { name: 'Videos', color: PALETTE[2]! }, { name: 'Live', color: PALETTE[3]! }]} /></div>
              </Panel>
            </div>

            <div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
              <Panel title="Members by Country">
                <div class="flex flex-col items-center gap-4">
                  <Donut size={140} center={compact(x().kpis.users.value)} sub="Members" data={x().demographics.countries.map((c, i) => ({ label: c.label, value: c.value, color: PALETTE[i % PALETTE.length]! }))} />
                  <div class="w-full"><Legend vertical items={x().demographics.countries.map((c, i) => ({ name: c.label, color: PALETTE[i % PALETTE.length]!, value: num(c.value) }))} /></div>
                </div>
              </Panel>
              <Panel title="Members by Role">
                <div class="flex flex-col items-center gap-4">
                  <Donut size={140} center={compact(x().kpis.users.value)} sub="Members" data={x().demographics.roles.map((c, i) => ({ label: c.label, value: c.value, color: PALETTE[i % PALETTE.length]! }))} />
                  <div class="w-full"><Legend vertical items={x().demographics.roles.map((c, i) => ({ name: cap(c.label === 'member' ? 'user' : c.label), color: PALETTE[i % PALETTE.length]!, value: num(c.value) }))} /></div>
                </div>
              </Panel>
              <Panel title="Marketplace">
                <AreaChart labels={x().marketplace.series.map((p) => p.label)} series={[{ name: 'Sales', values: x().marketplace.series.map((p) => p.value), color: '#c9a15a' }]} format={(n) => `$${compact(n)}`} labelFormat={shortDay} ariaLabel="Marketplace sales per day" />
                <div class="mt-3 grid grid-cols-3 gap-2 text-center text-[0.78rem]">
                  <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{money(x().marketplace.revenue)}</p><p class="text-ink-500">Sales</p></div>
                  <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{num(x().marketplace.itemsSold)}</p><p class="text-ink-500">Items</p></div>
                  <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{num(x().marketplace.sellers)}</p><p class="text-ink-500">Sellers</p></div>
                </div>
              </Panel>
              <Panel title="Live Streams">
                <AreaChart labels={x().streams.series.map((p) => p.label)} series={[{ name: 'Views', values: x().streams.series.map((p) => p.value), color: '#e5484d' }]} labelFormat={shortDay} ariaLabel="Stream views per day" />
                <div class="mt-3 grid grid-cols-3 gap-2 text-center text-[0.78rem]">
                  <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{compact(x().streams.totalViews)}</p><p class="text-ink-500">Views</p></div>
                  <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{num(x().streams.count)}</p><p class="text-ink-500">Streams</p></div>
                  <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{num(x().streams.live)}</p><p class="text-ink-500">Live now</p></div>
                </div>
              </Panel>
            </div>

            <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.4fr_1fr_1fr]">
              <Panel title="Top Performing">
                <Tabs items={(Object.keys(TOP) as TopKey[]).map((k) => ({ id: k, label: TOP[k].label }))} value={top()} onChange={(t) => setTop(t as TopKey)} />
                <Show when={x().top[top()].length} fallback={<p class="py-6 text-center text-[0.84rem] text-ink-500">Nothing to rank yet.</p>}>
                  <table class="mt-3 w-full text-[0.84rem]">
                    <thead><tr class="text-left text-[0.76rem] text-ink-500"><th class="pb-2 font-medium">#</th><th class="pb-2 font-medium">Item</th><th class="pb-2 text-right font-medium">{TOP[top()].a}</th><th class="pb-2 text-right font-medium">{TOP[top()].b}</th></tr></thead>
                    <tbody>
                      <For each={x().top[top()]}>
                        {(t, i) => (
                          <tr class="border-t border-line/70">
                            <td class="py-2 pr-2 text-ink-500">{i() + 1}</td>
                            <td class="py-2"><a href={top() === 'listings' ? `#/marketplace?q=${encodeURIComponent(t.title)}` : `#${TOP[top()].link}?id=${t.id}`} class="flex items-center gap-2.5 hover:underline"><Thumb src={t.image} class="h-9 w-12" /><span class="min-w-0"><span class="block max-w-[16rem] truncate font-medium">{t.title || 'Photo post'}</span><span class="block truncate text-xs text-ink-500">{t.subtitle}</span></span></a></td>
                            <td class="py-2 text-right font-medium">{compact(t.a)}</td>
                            <td class="py-2 text-right">{compact(t.b)}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </Show>
              </Panel>
              <Panel title="Recent Activity"><ActivityList items={x().activity} /></Panel>
              <Panel title="Insights">
                <Show when={x().insights.length} fallback={<p class="text-[0.84rem] text-ink-500">No insights for this range.</p>}>
                  <ul class="space-y-3">
                    <For each={x().insights}>{(s) => <li class="flex gap-2.5 text-[0.84rem] leading-relaxed"><Lightbulb size={16} class="mt-0.5 shrink-0 text-gold-500" />{s}</li>}</For>
                  </ul>
                </Show>
                <p class="mt-4 text-xs text-ink-500">Insights are simple rules over the data above, not predictions.</p>
              </Panel>
            </div>
          </>
        )}
      </Show>
      <Show when={d.loading() && d.data()}><div class="mt-2"><SkeletonRows rows={1} height={4} /></div></Show>
    </>
  );
}
