import { createSignal, For, Show } from 'solid-js';
import ShoppingBag from '@lucide/solid/icons/shopping-bag';
import CircleCheck from '@lucide/solid/icons/circle-check';
import PackageCheck from '@lucide/solid/icons/package-check';
import Store from '@lucide/solid/icons/store';
import Plus from '@lucide/solid/icons/plus';
import Download from '@lucide/solid/icons/download';
import { LISTING_CATEGORIES, validateListing, isValid, type AdminListing, type Listing, type ListingInput } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList, useSelection } from '../lib/list.ts';
import Funnel from '@lucide/solid/icons/funnel';
import Tag from '@lucide/solid/icons/tag';
import UsersIcon from '@lucide/solid/icons/users';
import Cart from '@lucide/solid/icons/shopping-cart';
import MapPin from '@lucide/solid/icons/map-pin';
import Flag from '@lucide/solid/icons/flag';
import Grid from '@lucide/solid/icons/layout-grid';
import Gear from '@lucide/solid/icons/settings';
import { Sparkline } from '../components/charts.tsx';
import { errorMessage, fieldErrors } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { here, setQuery } from '../lib/router.ts';
import { cap, date, money, num, short, time } from '../lib/format.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { Avatar, Badge, Empty, ErrorBox, Field, Kpi, KpiSkeleton, LinkButton, Modal, Notice, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, td, th } from '../components/ui.tsx';
import { AreaChart, Bars } from '../components/charts.tsx';
import { ImagePicker, UserPicker } from '../components/pickers.tsx';
import { PageHeader } from '../components/shell.tsx';
import { ActivityList } from './overview.tsx';

const KINDS = [
  { value: 'product', label: 'Products', one: 'Product' }, { value: 'service', label: 'Services', one: 'Service' }, { value: 'experience', label: 'Experiences', one: 'Experience' },
  { value: 'local-business', label: 'Local Businesses', one: 'Local business' }, { value: 'job', label: 'Jobs', one: 'Job' }, { value: 'rental', label: 'Rentals', one: 'Rental' },
];
const STATUS_MSG: Record<Listing['status'], string> = { active: 'Listing is live.', pending: 'Listing moved to pending.', sold: 'Listing marked as sold.', removed: 'Listing removed from the marketplace.' };

export default function Marketplace() {
  const list = useList((q) => api.admin.listings.list(q), { kind: '', q: '', category: '', status: '', location: '', sort: 'newest' });
  const [editing, setEditing] = createSignal<AdminListing | 'new' | null>(null);
  onMount(() => { if (here().query.get('new')) { setEditing('new'); setQuery('new', null); } });
  const reload = () => void list.reload(true);
  const sel = useSelection();
  const [filtersOpen, setFiltersOpen] = createSignal(true);
  const [dialog, setDialog] = createSignal<'categories' | null>(null);
  const [days, setDays] = createSignal(30);
  const pageIds = () => (list.data()?.items ?? []).map((l) => l.id);
  const top = () => list.data()?.demo?.categories ?? list.data()?.topCategories ?? [];

  async function setStatus(l: AdminListing, status: Listing['status']) {
    if (status === 'removed' && !(await confirm({ title: `Remove "${l.title}"?`, body: 'It disappears from the marketplace. Existing orders are kept.', confirm: 'Remove listing', danger: true }))) return;
    try { await api.admin.listings.update(l.id, { status }); toast(STATUS_MSG[status]); reload(); } catch (e) { toast(errorMessage(e), 'error'); }
  }
  async function remove(l: AdminListing) {
    if (!(await confirm({ title: `Delete "${l.title}"?`, body: 'The listing is deleted permanently. Listings with orders can\'t be deleted; remove them instead.', confirm: 'Delete listing', danger: true }))) return;
    try { await api.admin.listings.remove(l.id); toast('Listing deleted.'); reload(); } catch (e) { toast(errorMessage(e), 'error'); }
  }
  async function exportCsv() {
    try {
      const every = await fetchAll((page) => api.admin.listings.list({ ...list.filters(), page, pageSize: 100 }));
      const rows = sel.size() ? every.filter((l) => sel.has(l.id)) : every;
      const ok = downloadCsv(`kaieteur-listings-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((l) => ({ id: l.id, title: l.title, kind: l.kind, category: l.category, seller: l.seller?.name ?? '', price: l.price.amount, currency: l.price.currency, status: l.status, location: l.location, views: l.views, created: l.createdAt })));
      if (!ok) toast('There are no listings to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [{ id: '', label: 'All Listings', count: c.all }, ...KINDS.map((k) => ({ id: k.value, label: k.label, count: c[k.value] ?? 0 }))];
  };

  return (
    <>
      <PageHeader title="Marketplace" crumb="Marketplace" subtitle="Buy, sell and support local across Kaieteur" actions={<button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Add Listing</button>} />

      <div class="relative grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px] min-[1700px]:grid-cols-[minmax(0,1fr)_330px]">
        <div class="min-w-0">
        <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Show when={list.data()} fallback={<KpiSkeleton count={4} />}>
            {(d) => (
              <>
                <Kpi valueFirst icon={<ShoppingBag size={22} />} label="Total Listings" value={d().kpis.total.value} change={d().kpis.total.change} />
                <Kpi valueFirst icon={<Cart size={22} />} label="Active Listings" value={d().kpis.active} change={d().changes.active} />
                <Kpi valueFirst icon={<Tag size={22} />} label="Items Sold" value={d().kpis.sold} change={d().changes.sold} />
                <Kpi valueFirst icon={<UsersIcon size={22} />} label="Active Sellers" value={d().kpis.sellers} change={d().changes.sellers} />
              </>
            )}
          </Show>
        </div>

        <div class="mt-3">
        <Panel pad={false}>
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
            <Tabs items={tabs()} value={list.f('kind')} onChange={(t) => list.set('kind', t)} />
            <div class="flex gap-2">
              <button type="button" class="btn-outline" aria-expanded={filtersOpen() ? 'true' : 'false'} onClick={() => setFiltersOpen(!filtersOpen())}><Funnel size={15} /> Filter</button>
              <button type="button" class="btn-outline" onClick={() => void exportCsv()}><Download size={15} /> Export{sel.size() ? ` (${sel.size()})` : ''}</button>
            </div>
          </div>
          <Show when={filtersOpen()}>
            <div class="filters flex flex-wrap items-center gap-2 px-3 py-3">
              <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search listings by title, seller or location…" class="min-w-52 flex-1" />
              <Select label="Category" value={list.f('category')} onChange={(v) => list.set('category', v)} placeholder="All Categories" options={LISTING_CATEGORIES.map((c) => ({ value: c, label: c }))} />
              <Select label="Location" value={list.f('location')} onChange={(v) => list.set('location', v)} placeholder="All Locations" options={(list.data()?.locations ?? []).map((l) => ({ value: l, label: l }))} />
              <Select label="Status" value={list.f('status')} onChange={(v) => list.set('status', v)} placeholder="Any Status" options={['active', 'pending', 'sold', 'removed'].map((s) => ({ value: s, label: cap(s) }))} />
              <label class="flex items-center gap-1.5 text-[0.82rem] text-ink-700">Sort by
                <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest First' }, { value: 'price', label: 'Highest Price' }, { value: 'views', label: 'Most Viewed' }]} />
              </label>
            </div>
          </Show>
          <div class="px-3 pb-4">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No listings match" body="Try another type or filter." />}>
                  <Table minWidth={680}>
                    <thead><tr>
                      <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={pageIds().length > 0 && pageIds().every((id) => sel.has(id))} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                      <th class={th}>Listing</th><th class={th}>Category</th><th class={th}>Price</th><th class={th}>Seller</th><th class={th}>Location</th><th class={th}>Status</th><th class={th}>Views</th><th class={th}>Date</th><th class={th}>Actions</th>
                    </tr></thead>
                    <tbody class="text-[0.75rem]">
                      <For each={list.data()!.items}>
                        {(l) => (
                          <tr class="hover:bg-cream-50">
                            <td class={td}><input type="checkbox" aria-label={`Select ${l.title}`} checked={sel.has(l.id)} onChange={() => sel.toggle(l.id)} /></td>
                            <td class={td}>
                              <button type="button" class="flex items-center gap-2.5 text-left" onClick={() => setEditing(l)}>
                                <Thumb src={l.image} class="size-10" />
                                <span class="block w-36 min-[1700px]:w-48"><span class="block truncate font-semibold hover:underline">{l.title}</span><span class="block truncate text-[0.7rem] text-ink-500">{l.subtitle || l.location}</span></span>
                              </button>
                            </td>
                            <td class={td}><span class="chip">{l.category}</span></td>
                            <td class={`${td} whitespace-nowrap font-semibold`}>{money(l.price.amount, l.price.currency)}</td>
                            <td class={td}><span class="flex max-w-[8rem] items-center gap-1.5 leading-tight"><Avatar src={l.seller?.avatar} name={l.seller?.name} size={24} />{l.seller?.name ?? "—"}</span></td>
                            <td class={td}><span class="flex max-w-[7.5rem] items-center gap-1 leading-tight"><MapPin size={12} class="shrink-0" />{l.location}</span></td>
                            <td class={td}><Badge value={l.status} /></td>
                            <td class={td}>{short(l.views)}</td>
                            <td class={`${td} whitespace-nowrap`}>{date(l.createdAt)}<span class="block text-ink-500">{time(l.createdAt)}</span></td>
                            <td class={`${td} text-right`}>
                              <RowMenu items={[
                                { label: 'Edit', onClick: () => setEditing(l) },
                                { label: 'Approve', hidden: l.status !== 'pending', onClick: () => void setStatus(l, 'active') },
                                { label: 'Mark as sold', hidden: l.status !== 'active', onClick: () => void setStatus(l, 'sold') },
                                { label: 'Relist', hidden: l.status !== 'sold' && l.status !== 'removed', onClick: () => void setStatus(l, 'active') },
                                { label: 'Remove', danger: true, hidden: l.status === 'removed', onClick: () => void setStatus(l, 'removed') },
                                { label: 'Delete permanently', danger: true, onClick: () => void remove(l) },
                              ]} />
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="listings" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        </div>
        </div>

        <Side>
          <Panel title="Marketplace Overview" class="!p-3" action={<Select label="Period" value={String(days())} onChange={(v) => setDays(Number(v))} class="!w-[8.6rem] shrink-0 py-1 text-xs" options={[{ value: '30', label: 'Last 30 Days' }, { value: '14', label: 'Last 14 Days' }, { value: '7', label: 'Last 7 Days' }]} />}>
            <Show when={list.data()} fallback={<div class="skeleton h-48" />}>
              {(d) => {
                const series = () => (d().demo?.series ?? d().overview.series.map((p) => p.value)).slice(-days());
                const figures = () => {
                  const x = d().demo;
                  const o = d().overview;
                  return [
                    [short(x?.views ?? o.views), 'Listing Views', x?.change.views], [short(x?.messages ?? 0), 'Messages', x?.change.messages],
                    [short(x?.orders ?? o.orders), 'Orders', x?.change.orders], [x ? `$${short(x.revenue)}` : money(o.revenue), 'Revenue', x?.change.revenue],
                  ] as const;
                };
                return (
                  <>
                    <AreaChart labels={series().map((_: number, i: number) => `Day ${30 - series().length + i + 1}`)} series={[{ name: 'Activity', values: series(), color: '#0b3326' }]} ariaLabel="Marketplace activity over the period" />
                    <div class="mt-2 grid grid-cols-4 gap-1 text-[0.66rem]">
                      <For each={figures()}>{([v, l, c]) => <div><p class="text-[0.9rem] font-bold">{v}</p><p class="text-ink-500">{l}</p><Show when={c != null}><p class="font-semibold text-emerald-700">+{c}%</p></Show></div>}</For>
                    </div>
                  </>
                );
              }}
            </Show>
          </Panel>
          <Panel title="Top Categories" class="!p-3" action={<LinkButton onClick={() => setDialog('categories')}>View All</LinkButton>}>
            <Show when={list.data()} fallback={<SkeletonRows rows={5} height={24} />}>
              <Bars items={top().map((c: { category: string; count: number }) => ({ label: c.category, value: c.count }))} format={num} />
            </Show>
          </Panel>
          <Show when={list.data()?.demo?.activity}>
            {(items) => (
              <Panel title="Recent Activity" class="!p-3" action={<LinkButton onClick={() => { location.hash = '/orders'; }}>View All</LinkButton>}>
                <ActivityList items={items()} />
              </Panel>
            )}
          </Show>
          <Panel title="Quick Actions" class="!p-3">
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" class="tool" onClick={() => setEditing('new')}><Plus size={14} /> Add Listing</button>
              <a class="tool" href="#/moderation"><Flag size={14} /> Review Reports</a>
              <button type="button" class="tool" onClick={() => setDialog('categories')}><Grid size={14} /> Manage Categories</button>
              <a class="tool" href="#/settings?section=marketplace"><Gear size={14} /> Marketplace Settings</a>
            </div>
          </Panel>
        </Side>
      </div>

      <Show when={dialog() === 'categories'}>
        <Modal open title="Listing categories" onClose={() => setDialog(null)}>
          <p class="mb-2 text-xs text-ink-500">Choose a category to show its listings. Categories are a fixed list shared with the app.</p>
          <ul class="grid grid-cols-2 gap-1.5">
            <For each={LISTING_CATEGORIES}>{(c) => <li><button type="button" class="tool" onClick={() => { list.set('category', c); setDialog(null); }}>{c}</button></li>}</For>
          </ul>
        </Modal>
      </Show>

      <Show when={editing()} keyed>
        {(l: AdminListing | 'new') => <ListingForm listing={l === 'new' ? null : l} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Show>
    </>
  );
}

function ListingForm(props: { listing: AdminListing | null; onClose: () => void; onSaved: () => void }) {
  const l = props.listing;
  const [image, setImage] = createSignal(l?.image ?? '/media/f-local-market.webp');
  const [seller, setSeller] = createSignal<{ id: string; name: string; avatar?: string } | null>(l?.seller ?? (me() ? { id: me()!.id, name: me()!.name, avatar: me()!.avatar } : null));
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let form!: HTMLFormElement;

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    const input: ListingInput = { title: s('title'), subtitle: s('subtitle'), kind: s('kind'), category: s('category'), price: s('price') === '' ? NaN : Number(s('price')), location: s('location'), image: image() };
    const v = validateListing(input);
    if (!l && !seller()) v.sellerId = 'Choose a seller.';
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setError('');
    try {
      if (l) await api.admin.listings.update(l.id, input);
      else await api.admin.listings.create({ ...input, sellerId: seller()!.id });
      toast(l ? 'Listing updated.' : 'Listing added and live.');
      props.onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open wide title={l ? 'Edit listing' : 'Add a listing'} onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="submit" form="listing-form" class="btn-primary" disabled={busy()}>{busy() ? 'Saving…' : l ? 'Save changes' : 'Add listing'}</button></>}>
      <form id="listing-form" ref={form} novalidate class="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <Show when={error()}><div class="sm:col-span-2"><ErrorBox message={error()} /></div></Show>
        <Field label="Title" error={errors().title} class="sm:col-span-2"><input name="title" class="field" defaultValue={l?.title ?? ''} maxlength="80" aria-invalid={errors().title ? 'true' : undefined} /></Field>
        <Field label="Short description (optional)" error={errors().subtitle} class="sm:col-span-2"><input name="subtitle" class="field" defaultValue={l?.subtitle ?? ''} maxlength="120" /></Field>
        <Field label="Type" error={errors().kind}>
          <select name="kind" class="field" value={l?.kind ?? ''}><option value="">Choose a type</option><For each={KINDS}>{(k) => <option value={k.value}>{k.one}</option>}</For></select>
        </Field>
        <Field label="Category" error={errors().category}>
          <select name="category" class="field" value={l?.category ?? ''}><option value="">Choose a category</option><For each={LISTING_CATEGORIES}>{(c) => <option value={c}>{c}</option>}</For></select>
        </Field>
        <Field label={`Price (${l?.price.currency ?? 'USD'})`} error={errors().price}><input name="price" type="number" min="0" step="0.01" class="field" defaultValue={l ? String(l.price.amount) : ''} aria-invalid={errors().price ? 'true' : undefined} /></Field>
        <Field label="Location" error={errors().location}><input name="location" class="field" defaultValue={l?.location ?? ''} placeholder="e.g. Lethem" aria-invalid={errors().location ? 'true' : undefined} /></Field>
        <Show when={!l} fallback={<p class="text-[0.84rem] text-ink-700 sm:col-span-2">Seller: {l?.seller?.name ?? 'Unknown'} · Status: {cap(l?.status ?? '')}</p>}>
          <div class="sm:col-span-2"><UserPicker label="Seller" value={seller()} onChange={(u) => setSeller(u)} error={errors().sellerId} /></div>
        </Show>
        <div class="sm:col-span-2"><ImagePicker value={image()} onChange={setImage} label="Photo" /></div>
      </form>
    </Modal>
  );
}
