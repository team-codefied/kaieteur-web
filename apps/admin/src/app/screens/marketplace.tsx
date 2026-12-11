import { createSignal, For, Show } from 'solid-js';
import ShoppingBag from '@lucide/solid/icons/shopping-bag';
import CircleCheck from '@lucide/solid/icons/circle-check';
import PackageCheck from '@lucide/solid/icons/package-check';
import Store from '@lucide/solid/icons/store';
import Plus from '@lucide/solid/icons/plus';
import Download from '@lucide/solid/icons/download';
import { LISTING_CATEGORIES, validateListing, isValid, type AdminListing, type Listing, type ListingInput } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage, fieldErrors } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { here, setQuery } from '../lib/router.ts';
import { cap, compact, date, money, num, shortDay } from '../lib/format.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { Avatar, Badge, Empty, ErrorBox, Field, Kpi, KpiSkeleton, LinkButton, Modal, Notice, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, td, th } from '../components/ui.tsx';
import { AreaChart, Bars } from '../components/charts.tsx';
import { ImagePicker, UserPicker } from '../components/pickers.tsx';
import { PageHeader } from '../components/shell.tsx';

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
      const rows = await fetchAll((page) => api.admin.listings.list({ ...list.filters(), page, pageSize: 100 }));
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
      <PageHeader title="Marketplace" crumb="Marketplace" subtitle="Review listings from local sellers, guides and businesses" actions={
        <>
          <button type="button" class="btn-outline" onClick={() => void exportCsv()}><Download size={15} /> Export</button>
          <button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Add Listing</button>
        </>
      } />

      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Show when={list.data()?.kpis} fallback={<KpiSkeleton count={4} />}>
          {(k) => (
            <>
              <Kpi icon={<ShoppingBag size={22} />} label="Total Listings" value={k().total.value} change={k().total.change} spark={k().total.spark} />
              <Kpi icon={<CircleCheck size={22} />} label="Active Listings" value={k().active} />
              <Kpi icon={<PackageCheck size={22} />} label="Items Sold" value={k().sold} sub="From paid, shipped and completed orders" />
              <Kpi icon={<Store size={22} />} label="Active Sellers" value={k().sellers} />
            </>
          )}
        </Show>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel pad={false}>
          <div class="border-b border-line px-5 py-3"><Tabs items={tabs()} value={list.f('kind')} onChange={(t) => list.set('kind', t)} /></div>
          <div class="flex flex-wrap items-center gap-2 px-5 py-3">
            <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search listings or sellers" />
            <Select label="Category" value={list.f('category')} onChange={(v) => list.set('category', v)} placeholder="All categories" options={LISTING_CATEGORIES.map((c) => ({ value: c, label: c }))} />
            <Select label="Status" value={list.f('status')} onChange={(v) => list.set('status', v)} placeholder="Any status" options={['active', 'pending', 'sold', 'removed'].map((s) => ({ value: s, label: cap(s) }))} />
            <Select label="Location" value={list.f('location')} onChange={(v) => list.set('location', v)} placeholder="All locations" options={(list.data()?.locations ?? []).map((l) => ({ value: l, label: l }))} />
            <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest first' }, { value: 'price', label: 'Highest price' }, { value: 'views', label: 'Most viewed' }]} />
          </div>
          <div class="px-5 pb-5">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No listings match" body="Try another type or filter." />}>
                  <Table minWidth={760}>
                    <thead><tr><th class={th}>Listing</th><th class={th}>Category</th><th class={th}>Seller</th><th class={th}>Price</th><th class={th}>Status</th><th class={th}>Views</th><th class={th}>Listed</th><th class={th}><span class="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                      <For each={list.data()!.items}>
                        {(l) => (
                          <tr class="hover:bg-cream-50">
                            <td class={td}>
                              <button type="button" class="flex max-w-[20rem] items-center gap-3 text-left" onClick={() => setEditing(l)}>
                                <Thumb src={l.image} />
                                <span class="min-w-0"><span class="block truncate font-medium hover:underline">{l.title}</span><span class="block truncate text-xs text-ink-500">{l.subtitle || l.location}</span></span>
                              </button>
                            </td>
                            <td class={`${td} text-ink-700`}>{l.category}</td>
                            <td class={td}><span class="flex items-center gap-2 whitespace-nowrap"><Avatar src={l.seller?.avatar} name={l.seller?.name} size={24} />{l.seller?.name ?? '—'}</span></td>
                            <td class={`${td} whitespace-nowrap font-medium`}>{money(l.price.amount, l.price.currency)}</td>
                            <td class={td}><Badge value={l.status} /></td>
                            <td class={td}>{compact(l.views)}</td>
                            <td class={`${td} whitespace-nowrap text-ink-700`}>{date(l.createdAt)}</td>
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

        <Side>
          <Panel title="Marketplace Overview">
            <Show when={list.data()?.overview} fallback={<div class="skeleton h-48" />}>
              {(o) => (
                <>
                  <AreaChart labels={o().series.map((p) => p.label)} series={[{ name: 'Listings', values: o().series.map((p) => p.value), color: '#0b3326' }]} labelFormat={shortDay} ariaLabel="Total listings over the last 30 days" />
                  <div class="mt-3 grid grid-cols-3 gap-2 text-center text-[0.8rem]">
                    <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{compact(o().views)}</p><p class="text-ink-500">Views</p></div>
                    <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{num(o().orders)}</p><p class="text-ink-500">Orders</p></div>
                    <div class="rounded-lg bg-cream-50 py-2"><p class="font-semibold">{money(o().revenue)}</p><p class="text-ink-500">Sales</p></div>
                  </div>
                </>
              )}
            </Show>
          </Panel>
          <Panel title="Top Categories" action={<LinkButton onClick={() => { location.hash = '/orders'; }}>Orders</LinkButton>}>
            <Show when={list.data()?.topCategories} fallback={<SkeletonRows rows={5} height={24} />}>
              {(t) => <Bars items={t().map((c) => ({ label: c.category, value: c.count }))} />}
            </Show>
          </Panel>
          <Notice>Beta: no payments are taken. Orders and sales are records from the demo data and the app's order flow.</Notice>
        </Side>
      </div>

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
