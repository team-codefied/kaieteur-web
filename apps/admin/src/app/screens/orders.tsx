import { For, Show } from 'solid-js';
import Receipt from '@lucide/solid/icons/receipt';
import CircleCheck from '@lucide/solid/icons/circle-check';
import RotateCcw from '@lucide/solid/icons/rotate-ccw';
import Download from '@lucide/solid/icons/download';
import { ORDER_TRANSITIONS, type AdminOrder, type OrderStatus } from '@kaieteur/shared';
import { api } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { cap, dateTime, money } from '../lib/format.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { Avatar, Badge, DateRange, Empty, ErrorBox, Kpi, KpiSkeleton, Notice, Pagination, Panel, RowMenu, SearchInput, SkeletonRows, Table, Tabs, Thumb, td, th } from '../components/ui.tsx';
import { PageHeader } from '../components/shell.tsx';

const VERB: Record<OrderStatus, string> = { placed: 'Mark as placed', paid: 'Mark as paid', shipped: 'Mark as shipped', completed: 'Mark as completed', cancelled: 'Cancel order', refunded: 'Mark as refunded' };

export default function Orders() {
  const list = useList((q) => api.admin.orders.list(q), { status: '', q: '', from: '', to: '' });
  const reload = () => void list.reload(true);

  async function move(o: AdminOrder, status: OrderStatus) {
    if ((status === 'cancelled' || status === 'refunded') && !(await confirm({ title: `${VERB[status]} ${o.number}?`, body: `This only changes the order's status and notifies the buyer in the app. No money is moved: payments aren't connected in the beta.`, confirm: VERB[status], danger: true }))) return;
    try {
      await api.admin.orders.update(o.id, status);
      toast(`${o.number} is now ${status}. The buyer was notified.`);
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }
  async function exportCsv() {
    try {
      const rows = await fetchAll((page) => api.admin.orders.list({ ...list.filters(), page, pageSize: 100 }));
      const ok = downloadCsv(`kaieteur-orders-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((o) => ({ number: o.number, listing: o.listing?.title ?? '', buyer: o.buyer?.name ?? '', seller: o.seller?.name ?? '', quantity: o.quantity, total: o.total.amount, currency: o.total.currency, status: o.status, created: o.createdAt })));
      if (!ok) toast('There are no orders to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [{ id: '', label: 'All Orders', count: c.all }, ...(['placed', 'paid', 'shipped', 'completed', 'cancelled', 'refunded'] as const).map((s) => ({ id: s, label: cap(s), count: c[s] ?? 0 }))];
  };

  return (
    <>
      <PageHeader title="Orders" crumb="Orders" subtitle="Track marketplace orders from placement to completion" actions={<button type="button" class="btn-outline" onClick={() => void exportCsv()}><Download size={15} /> Export</button>} />
      <Notice>Beta: order statuses are records only. Changing one notifies the buyer in the app, but no payment, payout or refund is processed.</Notice>

      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <Show when={list.data()?.totals} fallback={<KpiSkeleton count={3} />}>
          {(t) => (
            <>
              <Kpi icon={<Receipt size={22} />} label="Open Orders Value" value={money(t().open)} sub="Placed, paid and shipped" />
              <Kpi icon={<CircleCheck size={22} />} label="Completed Value" value={money(t().completed)} />
              <Kpi icon={<RotateCcw size={22} />} label="Refunded Value" value={money(t().refunded)} />
            </>
          )}
        </Show>
      </div>

      <Panel pad={false} class="mt-4">
        <div class="border-b border-line px-5 py-3"><Tabs items={tabs()} value={list.f('status')} onChange={(t) => list.set('status', t)} /></div>
        <div class="flex flex-wrap items-center gap-2 px-5 py-3">
          <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search order number, listing or person" />
          <DateRange from={list.f('from')} to={list.f('to')} allowEmpty onChange={(f, t) => { list.set('from', f); list.set('to', t); }} />
        </div>
        <div class="px-5 pb-5">
          <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
            <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
              <Show when={list.data()?.items.length} fallback={<Empty title="No orders here" body="Try another status or date range." />}>
                <Table minWidth={920}>
                  <thead><tr><th class={th}>Order</th><th class={th}>Listing</th><th class={th}>Buyer</th><th class={th}>Seller</th><th class={th}>Qty</th><th class={th}>Total</th><th class={th}>Status</th><th class={th}>Placed</th><th class={th}><span class="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    <For each={list.data()!.items}>
                      {(o) => (
                        <tr class={`hover:bg-cream-50 ${list.selected() === o.id ? 'bg-forest-100/60' : ''}`}>
                          <td class={`${td} font-medium`}>{o.number}</td>
                          <td class={td}><span class="flex max-w-[16rem] items-center gap-2.5"><Thumb src={o.listing?.image} class="size-10" /><span class="truncate">{o.listing?.title ?? 'Deleted listing'}</span></span></td>
                          <td class={td}><span class="flex items-center gap-2 whitespace-nowrap"><Avatar src={o.buyer?.avatar} name={o.buyer?.name} size={24} />{o.buyer?.name ?? '—'}</span></td>
                          <td class={td}><span class="flex items-center gap-2 whitespace-nowrap"><Avatar src={o.seller?.avatar} name={o.seller?.name} size={24} />{o.seller?.name ?? '—'}</span></td>
                          <td class={td}>{o.quantity}</td>
                          <td class={`${td} whitespace-nowrap font-medium`}>{money(o.total.amount, o.total.currency)}</td>
                          <td class={td}><Badge value={o.status} /></td>
                          <td class={`${td} whitespace-nowrap text-ink-700`}>{dateTime(o.createdAt)}</td>
                          <td class={`${td} text-right`}>
                            <Show when={ORDER_TRANSITIONS[o.status].length} fallback={<span class="text-xs text-ink-500">Final</span>}>
                              <RowMenu label={`Update ${o.number}`} items={ORDER_TRANSITIONS[o.status].map((s) => ({ label: VERB[s], danger: s === 'cancelled' || s === 'refunded', onClick: () => void move(o, s) }))} />
                            </Show>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </Table>
                <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="orders" onPage={list.setPage} onPageSize={list.setPageSize} />
              </Show>
            </Show>
          </Show>
        </div>
      </Panel>
    </>
  );
}
