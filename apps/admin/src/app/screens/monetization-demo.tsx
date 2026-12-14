// Monetization, drawn from the sample month stored with the demo data. No payment provider is connected.
import { createSignal, For, Show } from 'solid-js';
import DollarSign from '@lucide/solid/icons/circle-dollar-sign';
import UsersIcon from '@lucide/solid/icons/users';
import Gift from '@lucide/solid/icons/gift';
import Crown from '@lucide/solid/icons/crown';
import Download from '@lucide/solid/icons/download';
import Send from '@lucide/solid/icons/user-plus';
import Wallet from '@lucide/solid/icons/wallet';
import { num } from '../lib/format.ts';
import { downloadCsv } from '../lib/csv.ts';
import { toast } from '../lib/ui.ts';
import { SITE_URL, mediaUrl } from '../lib/config.ts';
import { api } from '../lib/session.ts';
import { useData } from '../lib/data.ts';
import { Badge, DateRange, Empty, Kpi, LinkButton, Modal, Notice, Panel, Tabs, td, th } from '../components/ui.tsx';
import { AreaChart, Donut, Legend, PALETTE } from '../components/charts.tsx';
import { PageHeader } from '../components/shell.tsx';

const day = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const usd = (n: number) => `$${num(n)}`;
const SERIES = [['Subscriptions', 'subscriptions'], ['Tips & Gifts', 'tips'], ['Marketplace', 'marketplace'], ['Live Streams', 'streams']] as const;
const SOON = {
  plans: ['Manage Plans', 'Subscription plans need a payment provider, which is not connected in this beta.'],
  gifts: ['Configure Gifts', 'Tips and gifts need a payment provider, which is not connected in this beta.'],
  payouts: ['Set Up Payouts', 'Payouts need a payment provider and verified creator accounts. Neither is connected in this beta, so no money can be sent.'],
  settings: ['Payment Settings', 'No payment provider is connected. Payment keys are added on the server, never in this dashboard.'],
} as const;

export function DemoMonetization(props: { demo: any }) {
  const d = props.demo;
  const all: string[] = d.days;
  const [from, setFrom] = createSignal(all[0]!);
  const [to, setTo] = createSignal(all[all.length - 1]!);
  const [tab, setTab] = createSignal('overview');
  const [soon, setSoon] = createSignal<keyof typeof SOON | null>(null);
  const settings = useData(() => api.admin.settings.get());

  const keep = () => all.map((x, i) => [x, i] as const).filter(([x]) => x >= from() && x <= to()).map(([, i]) => i);
  const fee = () => (settings.data() as any)?.settings?.platformFeePercent ?? (settings.data() as any)?.platformFeePercent ?? 15;

  function exportCsv() {
    const rows = d.creators.map((c: any) => ({ creator: c.name, topic: c.topic, type: c.type, subscribers: c.subscribers, revenue_usd: c.revenue, growth_percent: c.growth }));
    if (!downloadCsv('kaieteur-top-creators.csv', rows)) toast('There is nothing to export.', 'info');
  }
  async function invite() {
    try {
      await navigator.clipboard.writeText(`${SITE_URL}/register`);
      toast('Sign-up link copied. Send it to a creator.');
    } catch {
      toast(`Share this link: ${SITE_URL}/register`, 'info');
    }
  }

  const chart = () => (
    <Panel title="Revenue Overview" class="!p-4">
      <Legend items={SERIES.map(([name], i) => ({ name, color: PALETTE[i]! }))} />
      <Show when={keep().length} fallback={<Empty title="No data in this range" body="The sample data covers September 2026." />}>
        <AreaChart labels={keep().map((i) => all[i]!)} series={SERIES.map(([name, key], i) => ({ name, values: keep().map((k) => d.series[key][k]), color: PALETTE[i]! }))} labelFormat={day} format={(n) => `$${n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : n}`} ariaLabel="Revenue by source" />
      </Show>
    </Panel>
  );
  const breakdown = () => (
    <Panel title="Revenue Breakdown" class="!p-4">
      <div class="flex flex-wrap items-center gap-4">
        <Donut size={150} center={usd(d.kpis.revenue[0])} sub="Total" data={d.breakdown.map((b: any, i: number) => ({ label: b.label, value: b.percent, color: PALETTE[i]! }))} />
        <div class="min-w-36 flex-1"><Legend vertical items={d.breakdown.map((b: any, i: number) => ({ name: b.label, color: PALETTE[i]!, value: `${b.percent}%` }))} /></div>
      </div>
    </Panel>
  );
  const creators = () => (
    <Panel title="Top Creators" class="!p-4" action={<LinkButton onClick={() => setTab('creators')}>View All</LinkButton>}>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[30rem] text-[0.76rem]">
          <thead><tr><th class={th}>Creator</th><th class={th}>Type</th><th class={th}>Subscribers</th><th class={th}>Revenue</th><th class={th}>Growth</th></tr></thead>
          <tbody>
            <For each={d.creators}>
              {(c: any) => (
                <tr class="border-t border-line/70">
                  <td class={td}><span class="flex items-center gap-2"><img src={mediaUrl(c.avatar)} alt="" class="size-8 rounded-full object-cover" /><span><b class="block">{c.name}</b><span class="text-[0.68rem] text-ink-500">{c.topic}</span></span></span></td>
                  <td class={td}>{c.type}</td>
                  <td class={td}>{num(c.subscribers)}</td>
                  <td class={`${td} font-semibold`}>{usd(c.revenue)}</td>
                  <td class={`${td} font-semibold text-emerald-700`}>+{c.growth}%</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </Panel>
  );
  const payouts = () => (
    <Panel title="Recent Payouts" class="!p-4" action={<LinkButton onClick={() => setTab('payouts')}>View All</LinkButton>}>
      <ul class="divide-y divide-line/70">
        <For each={d.payouts}>
          {(p: any) => (
            <li class="flex items-center gap-2.5 py-2">
              <img src={mediaUrl(p.avatar)} alt="" class="size-8 rounded-full object-cover" />
              <span class="min-w-0 flex-1"><b class="block truncate text-[0.78rem]">{p.name}</b><span class="text-[0.68rem] text-ink-500">{new Date(p.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span></span>
              <span class="text-[0.8rem] font-semibold">{usd(p.amount)}</span>
              <Badge value={p.status} />
            </li>
          )}
        </For>
      </ul>
    </Panel>
  );
  const side = () => (
    <aside class="space-y-3">
      <Panel title="Monetization Settings" class="!p-3">
        <div class="space-y-1.5">
          <For each={Object.keys(SOON) as (keyof typeof SOON)[]}>{(k) => <button type="button" class="tool" onClick={() => setSoon(k)}><Wallet size={14} /> {SOON[k][0]}</button>}</For>
        </div>
      </Panel>
      <Panel title="Creators Earn More" class="!p-3">
        <p class="mb-2 text-[0.76rem] text-ink-700">Invite creators to share Guyana with the world.</p>
        <button type="button" class="btn-primary w-full" onClick={() => void invite()}><Send size={14} /> Invite Creators</button>
      </Panel>
      <Panel title="Platform Fees" class="!p-3">
        <p class="text-[1.6rem] font-bold leading-none">{fee()}%</p>
        <p class="mt-1 text-[0.76rem] text-ink-700">Kaieteur's share of each sale.</p>
        <a href="#/settings?section=marketplace" class="mt-2 inline-block text-[0.78rem] font-semibold text-forest-700 hover:underline">Change in Settings</a>
      </Panel>
    </aside>
  );

  return (
    <>
      <PageHeader title="Monetization" crumb="Monetization" subtitle="Manage revenue, creators and earnings across Kaieteur." actions={
        <>
          <DateRange from={from()} to={to()} onChange={(f, t) => { setFrom(f); setTo(t); }} />
          <button type="button" class="btn-primary" onClick={exportCsv}><Download size={15} /> Export</button>
        </>
      } />
      <Notice tone="warn">Sample figures. No payment provider is connected, so no money is collected or paid out.</Notice>

      <div class="relative mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi icon={<DollarSign size={22} />} label="Total Revenue" value={usd(d.kpis.revenue[0])} change={d.kpis.revenue[1]} />
        <Kpi icon={<UsersIcon size={22} />} label="Active Creators" value={d.kpis.creators[0]} change={d.kpis.creators[1]} />
        <Kpi icon={<Gift size={22} />} label="Tips & Gifts" value={d.kpis.tips[0]} change={d.kpis.tips[1]} />
        <Kpi icon={<Crown size={22} />} label="Subscriptions" value={d.kpis.subscriptions[0]} change={d.kpis.subscriptions[1]} />
      </div>

      <div class="mt-3 rounded-2xl border border-line/80 bg-white/95 px-3 py-2">
        <Tabs items={[{ id: 'overview', label: 'Overview' }, { id: 'subscriptions', label: 'Subscriptions' }, { id: 'tips', label: 'Tips & Gifts' }, { id: 'creators', label: 'Creator Revenue' }, { id: 'payouts', label: 'Payouts' }, { id: 'payment', label: 'Payment Settings' }]} value={tab()} onChange={(t) => (t === 'payment' ? setSoon('settings') : setTab(t))} />
      </div>

      <div class="mt-3 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div class="min-w-0 space-y-3">
          <Show when={tab() === 'overview'}>
            <div class="grid grid-cols-1 gap-3 2xl:grid-cols-[1.5fr_1fr]">{chart()}{breakdown()}</div>
            <div class="grid grid-cols-1 gap-3 2xl:grid-cols-[1.5fr_1fr]">{creators()}{payouts()}</div>
          </Show>
          <Show when={tab() === 'subscriptions' || tab() === 'tips'}>
            <Panel title={tab() === 'tips' ? 'Tips & Gifts' : 'Subscriptions'} class="!p-4">
              <AreaChart labels={keep().map((i) => all[i]!)} series={[{ name: tab() === 'tips' ? 'Tips & Gifts' : 'Subscriptions', values: keep().map((k) => d.series[tab() === 'tips' ? 'tips' : 'subscriptions'][k]), color: PALETTE[tab() === 'tips' ? 1 : 0]! }]} labelFormat={day} format={(n) => usd(n)} ariaLabel="Revenue for this source" />
            </Panel>
          </Show>
          <Show when={tab() === 'creators'}>{creators()}</Show>
          <Show when={tab() === 'payouts'}>{payouts()}</Show>
        </div>
        {side()}
      </div>

      <Show when={soon()}>
        {(k) => (
          <Modal open title={SOON[k()][0]} onClose={() => setSoon(null)}>
            <p class="text-[0.88rem]">{SOON[k()][1]}</p>
          </Modal>
        )}
      </Show>
    </>
  );
}
