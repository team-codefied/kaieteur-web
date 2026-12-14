// Reports & Analytics, drawn from the sample month stored with the demo data.
import { createSignal, For, Show } from 'solid-js';
import Users from '@lucide/solid/icons/users';
import Eye from '@lucide/solid/icons/eye';
import Heart from '@lucide/solid/icons/heart';
import DollarSign from '@lucide/solid/icons/circle-dollar-sign';
import Radio from '@lucide/solid/icons/radio';
import Download from '@lucide/solid/icons/download';
import Lightbulb from '@lucide/solid/icons/lightbulb';
import { num, short, date, time } from '../lib/format.ts';
import { downloadCsv } from '../lib/csv.ts';
import { toast } from '../lib/ui.ts';
import { here } from '../lib/router.ts';
import { mediaUrl } from '../lib/config.ts';
import { useData } from '../lib/data.ts';
import { api } from '../lib/session.ts';
import { Avatar, DateRange, Empty, Kpi, LinkButton, Panel, Tabs, Thumb, td, th } from '../components/ui.tsx';
import { AreaChart, Donut, Legend, PALETTE } from '../components/charts.tsx';
import { PageHeader } from '../components/shell.tsx';

const day = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const big = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : num(n));

export function DemoReport(props: { demo: any }) {
  const d = props.demo;
  const all: string[] = d.days;
  const [from, setFrom] = createSignal(here().query.get('from') ?? all[0]!);
  const [to, setTo] = createSignal(here().query.get('to') ?? all[all.length - 1]!);
  const [audience, setAudience] = createSignal('countries');
  const [top, setTop] = createSignal('posts');
  const [more, setMore] = createSignal(false);
  const users = useData(() => api.admin.users.list({ pageSize: 100 }));

  const keep = () => all.map((x, i) => [x, i] as const).filter(([x]) => x >= from() && x <= to()).map(([, i]) => i);
  const labels = () => keep().map((i) => all[i]!);
  const cut = (values: number[]) => keep().map((i) => values[i]!);
  const person = (id: string) => users.data()?.items.find((u) => u.id === id);

  function exportReport() {
    const rows = keep().map((i) => ({
      date: all[i], total_users: d.userGrowth[i], posts: d.content.posts[i], images: d.content.images[i], videos: d.content.videos[i], live_streams: d.content.streams[i],
      marketplace_usd: d.marketplace[i], stream_views: d.streamViews[i], unique_viewers: d.streamUnique[i],
    }));
    if (!downloadCsv(`kaieteur-report-${from()}-to-${to()}.csv`, rows)) toast('There is no sample data in this date range.', 'info');
  }

  const content = [['Posts', 'posts'], ['Images', 'images'], ['Videos', 'videos'], ['Live Streams', 'streams']] as const;
  const colors = [PALETTE[0]!, PALETTE[1]!, PALETTE[2]!, PALETTE[3]!];

  return (
    <>
      <PageHeader title="Reports & Analytics" crumb="Reports & Analytics" subtitle="Track platform performance and gain insights." actions={
        <>
          <DateRange from={from()} to={to()} onChange={(f, t) => { setFrom(f); setTo(t); }} />
          <button type="button" class="btn-primary" onClick={exportReport}><Download size={15} /> Export Report</button>
        </>
      } />

      <div class="relative grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <Kpi icon={<Users size={22} />} label="Total Users" value={d.kpis.users[0]} change={d.kpis.users[1]} />
        <Kpi icon={<Eye size={22} />} label="Page Views" value={big(d.kpis.views[0])} change={d.kpis.views[1]} />
        <Kpi icon={<Heart size={22} />} label="Total Engagement" value={big(d.kpis.engagement[0])} change={d.kpis.engagement[1]} />
        <Kpi icon={<DollarSign size={22} />} label="Total Revenue" value={`$${num(d.kpis.revenue[0])}`} change={d.kpis.revenue[1]} />
        <Kpi icon={<Radio size={22} />} label="Live Stream Views" value={big(d.kpis.streamViews[0])} change={d.kpis.streamViews[1]} />
      </div>

      <Show when={keep().length} fallback={<Panel class="mt-4"><Empty title="No data in this range" body="The sample report covers September 2026." /></Panel>}>
        <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.05fr_1.05fr_0.9fr]">
          <Panel title="User Growth" class="!p-4">
            <AreaChart labels={labels()} series={[{ name: 'Total Users', values: cut(d.userGrowth), color: '#0b3326' }]} labelFormat={day} ariaLabel="User growth" />
          </Panel>
          <Panel title="Content Performance" class="!p-4">
            <Legend items={content.map(([name], i) => ({ name, color: colors[i]! }))} />
            <AreaChart labels={labels()} series={content.map(([name, key], i) => ({ name, values: cut(d.content[key]), color: colors[i]! }))} labelFormat={day} ariaLabel="Content performance" />
          </Panel>
          <Panel title="Audience Demographics" class="!p-4">
            <Tabs items={[{ id: 'countries', label: 'Countries' }, { id: 'ages', label: 'Age Groups' }, { id: 'gender', label: 'Gender' }]} value={audience()} onChange={setAudience} />
            <Show when={audience() === 'countries'} fallback={<p class="py-8 text-center text-[0.82rem] text-ink-500">Kaieteur does not ask members for their {audience() === 'ages' ? 'age' : 'gender'}, so there is nothing to show here yet.</p>}>
              <div class="mt-3 flex items-center gap-3">
                <Donut size={132} center={`${d.countries[0].value}%`} sub={d.countries[0].label} data={d.countries.map((c: any, i: number) => ({ label: c.label, value: c.value, color: PALETTE[i]! }))} />
                <div class="min-w-0 flex-1"><Legend vertical items={d.countries.map((c: any, i: number) => ({ name: c.label, color: PALETTE[i]!, value: `${c.value}%` }))} /></div>
              </div>
            </Show>
          </Panel>
        </div>

        <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.05fr_1.05fr_0.9fr]">
          <Panel title="Marketplace Performance" class="!p-4">
            <AreaChart labels={labels()} series={[{ name: 'Sales (USD)', values: cut(d.marketplace), color: '#c9a15a' }]} labelFormat={day} format={(n) => `$${short(n)}`} ariaLabel="Marketplace performance" />
            <div class="mt-2 grid grid-cols-3 divide-x divide-line text-center text-[0.74rem]">
              <div><p class="text-[0.95rem] font-bold">${num(d.kpis.revenue[0])}</p><p class="text-ink-500">Revenue</p></div>
              <div><p class="text-[0.95rem] font-bold">{num(d.itemsSold)}</p><p class="text-ink-500">Items Sold</p><p class="font-semibold text-emerald-700">+{d.itemsChange}%</p></div>
              <div><p class="text-[0.95rem] font-bold">{num(d.sellers)}</p><p class="text-ink-500">Sellers</p><p class="font-semibold text-emerald-700">+{d.sellersChange}%</p></div>
            </div>
          </Panel>
          <Panel title="Live Stream Analytics" class="!p-4">
            <Legend items={[{ name: 'Views', color: '#0b3326' }, { name: 'Unique Viewers', color: '#2e90fa' }]} />
            <AreaChart labels={labels()} series={[{ name: 'Views', values: cut(d.streamViews), color: '#0b3326' }, { name: 'Unique Viewers', values: cut(d.streamUnique), color: '#2e90fa' }]} labelFormat={day} ariaLabel="Live stream analytics" />
            <div class="mt-2 grid grid-cols-2 divide-x divide-line text-center text-[0.74rem]">
              <div><p class="text-[0.95rem] font-bold">{num(d.totalStreams)}</p><p class="text-ink-500">Total Streams</p><p class="font-semibold text-emerald-700">+{d.streamsChange}%</p></div>
              <div><p class="text-[0.95rem] font-bold">{big(d.uniqueViewers)}</p><p class="text-ink-500">Unique Viewers</p><p class="font-semibold text-emerald-700">+{d.uniqueChange}%</p></div>
            </div>
          </Panel>
          <Panel title="Top Performing Content" class="!p-4" action={<LinkButton onClick={() => { location.hash = '/content'; }}>View All</LinkButton>}>
            <Tabs items={[{ id: 'posts', label: 'Posts' }, { id: 'video', label: 'Videos' }, { id: 'live', label: 'Live Streams' }]} value={top()} onChange={setTop} />
            <ol class="mt-2 space-y-2">
              <For each={d.top.posts.filter((t: any) => top() === 'posts' || t.subtitle.toLowerCase().startsWith(top() === 'video' ? 'video' : 'live'))}>
                {(t: any, i) => (
                  <li>
                    <a href={`#/content?id=${t.id}`} class="flex items-center gap-2 rounded-md hover:bg-cream-50">
                      <span class="w-3 text-[0.74rem] text-ink-500">{i() + 1}</span>
                      <img src={mediaUrl(t.image)} alt="" class="h-9 w-12 shrink-0 rounded-md object-cover" />
                      <span class="min-w-0 flex-1"><span class="block truncate text-[0.78rem] font-semibold">{t.title}</span><span class="block text-[0.68rem] text-ink-500">{t.subtitle}</span></span>
                      <span class="flex items-center gap-1 text-[0.72rem]"><Heart size={11} class="fill-red-600 text-red-600" />{short(t.a)}</span>
                      <span class="text-[0.72rem] text-ink-500">{short(t.b)}</span>
                    </a>
                  </li>
                )}
              </For>
            </ol>
          </Panel>
        </div>
      </Show>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[2.1fr_0.9fr]">
        <Panel title="Recent Activity" class="!p-4" action={<LinkButton onClick={() => setMore(!more())}>{more() ? 'Show Less' : 'View All'}</LinkButton>}>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[34rem] text-[0.78rem]">
              <thead><tr><th class={th}>Activity</th><th class={th}>Details</th><th class={th}>User</th><th class={th}>Date & Time</th></tr></thead>
              <tbody>
                <For each={d.recent.slice(0, more() ? d.recent.length : 3)}>
                  {(r: any) => (
                    <tr class="border-t border-line/70">
                      <td class={`${td} font-medium`}>{r.type}</td>
                      <td class={td}>{r.detail}</td>
                      <td class={td}><a href={`#/users?id=${r.userId}`} class="flex items-center gap-1.5 hover:underline"><Avatar src={person(r.userId)?.avatar} name={person(r.userId)?.name} size={24} />{person(r.userId)?.name ?? '—'}</a></td>
                      <td class={`${td} whitespace-nowrap text-ink-700`}>{date(r.at)} {time(r.at)}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Quick Insights" class="!p-4">
          <ul class="space-y-3">
            <For each={d.insights}>
              {(s: any) => <li class="flex gap-2.5"><span class="grid size-8 shrink-0 place-items-center rounded-full bg-sand-200/80 text-forest-800"><Lightbulb size={15} /></span><span class="text-[0.78rem]"><b class="block">{s.title}</b><span class="text-ink-500">{s.body}</span></span></li>}
            </For>
          </ul>
        </Panel>
      </div>
    </>
  );
}
