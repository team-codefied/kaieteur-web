import { createSignal, For, Show } from 'solid-js';
import { DemoMonetization } from './monetization-demo.tsx';
import DollarSign from '@lucide/solid/icons/circle-dollar-sign';
import Percent from '@lucide/solid/icons/percent';
import Store from '@lucide/solid/icons/store';
import Receipt from '@lucide/solid/icons/receipt';
import Download from '@lucide/solid/icons/download';
import { api, me } from '../lib/session.ts';
import { useData } from '../lib/data.ts';
import { toast } from '../lib/ui.ts';
import { atLeast } from '../lib/router.ts';
import { ago, daysAgo, money, num, shortDay, today } from '../lib/format.ts';
import { downloadCsv } from '../lib/csv.ts';
import { Avatar, Badge, DateRange, Empty, ErrorBox, Kpi, KpiSkeleton, LinkButton, Notice, Panel, Thumb } from '../components/ui.tsx';
import { AreaChart, Donut, Legend, PALETTE } from '../components/charts.tsx';
import { PageHeader } from '../components/shell.tsx';

export default function Monetization() {
  const sample = useData(() => api.admin.monetization({}));
  return (
    <Show when={!sample.loading() || sample.data()} fallback={<div class="panel h-72 p-5"><div class="skeleton h-full" /></div>}>
      <Show when={sample.data()?.demo} fallback={<LiveMonetization />}>{(demo) => <DemoMonetization demo={demo()} />}</Show>
    </Show>
  );
}

function LiveMonetization() {
  const [from, setFrom] = createSignal(daysAgo(29));
  const [to, setTo] = createSignal(today());
  const d = useData(() => api.admin.monetization({ from: from(), to: to() }), () => `${from()}|${to()}`);

  function exportCsv() {
    const x = d.data();
    if (!x) return;
    const rows = x.topSellers.map((s) => ({ seller: s.name ?? 'Unknown', orders_all_time: s.orders, sales_usd_all_time: s.total, platform_fee_usd: s.fee, fee_percent: x.feePercent }));
    const ok = downloadCsv(`kaieteur-top-sellers-${today()}.csv`, rows);
    if (!ok) toast('There are no sales to export yet.', 'info');
  }

  return (
    <>
      <PageHeader title="Monetization" crumb="Monetization" subtitle="Marketplace sales and the platform fee they would earn" actions={
        <>
          <DateRange from={from()} to={to()} onChange={(f, t) => { setFrom(f); setTo(t); }} />
          <button type="button" class="btn-primary" disabled={!d.data()} onClick={exportCsv}><Download size={15} /> Export sellers</button>
        </>
      } />
      <Notice tone="warn">Beta: no payment provider is connected. These figures are calculated from order records (paid, shipped and completed) and the platform fee in Settings. No money is collected or paid out.</Notice>
      <Show when={d.error()}><div class="mt-4"><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></div></Show>

      <div class="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Show when={d.data()} fallback={<KpiSkeleton count={4} />}>
          {(x) => (
            <>
              <Kpi icon={<DollarSign size={22} />} label="Gross Sales" value={money(x().kpis.gross)} sub="In the selected range" />
              <Kpi icon={<Percent size={22} />} label={`Platform Fees (${x().feePercent}%)`} value={money(x().kpis.fees)} sub="Would be earned at this rate" />
              <Kpi icon={<Store size={22} />} label="Selling Members" value={x().kpis.sellers} sub="With at least one sale, all time" />
              <Kpi icon={<Receipt size={22} />} label="Orders" value={x().kpis.orders} sub="Paid, shipped or completed" />
            </>
          )}
        </Show>
      </div>

      <Show when={d.data()}>
        {(x) => (
          <>
            <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
              <Panel title="Sales Over Time" action={<span class="text-xs text-ink-500">Running total</span>}>
                <AreaChart labels={x().series.map((p) => p.label)} series={[{ name: 'Sales', values: x().series.map((p) => p.value), color: '#0b3326' }]} format={(n) => money(n)} labelFormat={shortDay} ariaLabel="Running total of marketplace sales" />
              </Panel>
              <Panel title="Sales by Category">
                <Show when={x().breakdown.length} fallback={<Empty title="No sales in this range" />}>
                  <div class="flex flex-wrap items-center gap-5">
                    <Donut size={150} center={money(x().kpis.gross)} sub="Gross" data={x().breakdown.map((b, i) => ({ label: b.label, value: b.value, color: PALETTE[i % PALETTE.length]! }))} />
                    <div class="min-w-40 flex-1"><Legend vertical items={x().breakdown.map((b, i) => ({ name: b.label, color: PALETTE[i % PALETTE.length]!, value: money(b.value) }))} /></div>
                  </div>
                </Show>
              </Panel>
            </div>

            <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Panel title="Top Sellers" action={<span class="text-xs text-ink-500">All time</span>}>
                <Show when={x().topSellers.length} fallback={<Empty title="No sellers with sales yet" />}>
                  <table class="w-full text-[0.84rem]">
                    <thead><tr class="text-left text-[0.76rem] text-ink-500"><th class="pb-2 font-medium">Seller</th><th class="pb-2 text-right font-medium">Orders</th><th class="pb-2 text-right font-medium">Sales</th><th class="pb-2 text-right font-medium">Fee</th></tr></thead>
                    <tbody>
                      <For each={x().topSellers}>
                        {(s) => (
                          <tr class="border-t border-line/70">
                            <td class="py-2"><a href={s.id ? `#/users?id=${s.id}` : undefined} class="flex items-center gap-2 hover:underline"><Avatar src={s.avatar} name={s.name} size={28} />{s.name ?? 'Deleted user'}</a></td>
                            <td class="py-2 text-right">{num(s.orders)}</td>
                            <td class="py-2 text-right font-medium">{money(s.total)}</td>
                            <td class="py-2 text-right text-ink-700">{money(s.fee)}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </Show>
              </Panel>
              <Panel title="Recent Sales" action={<LinkButton onClick={() => { location.hash = '/orders'; }}>All orders</LinkButton>}>
                <Show when={x().recent.length} fallback={<Empty title="No sales in this range" />}>
                  <ul class="divide-y divide-line/70">
                    <For each={x().recent}>
                      {(o) => (
                        <li class="flex items-center gap-3 py-2.5">
                          <Thumb src={o.listing?.image} class="size-10" />
                          <span class="min-w-0 flex-1"><span class="block truncate text-[0.86rem] font-medium">{o.listing?.title ?? 'Deleted listing'}</span><span class="block text-xs text-ink-500">{o.number} · {o.buyer?.name ?? 'Unknown'} · {ago(o.createdAt)}</span></span>
                          <span class="text-right"><span class="block font-medium">{money(o.total.amount, o.total.currency)}</span><Badge value={o.status} /></span>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </Panel>
            </div>
            <p class="mt-3 text-xs text-ink-500">
              The fee rate is {x().feePercent}%.{' '}
              <Show when={atLeast(me()?.role, 'admin')}><a href="#/settings?section=marketplace" class="font-medium text-forest-700 hover:underline">Change it in Settings</a>.</Show>
            </p>
          </>
        )}
      </Show>
    </>
  );
}
