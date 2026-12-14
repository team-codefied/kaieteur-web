import { createSignal, For, Show } from 'solid-js';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import CalendarClock from '@lucide/solid/icons/calendar-clock';
import CalendarCheck from '@lucide/solid/icons/calendar-check';
import Clock from '@lucide/solid/icons/clock';
import Plus from '@lucide/solid/icons/plus';
import Star from '@lucide/solid/icons/star';
import Pencil from '@lucide/solid/icons/pencil';
import Check from '@lucide/solid/icons/check';
import Ban from '@lucide/solid/icons/ban';
import MapPin from '@lucide/solid/icons/map-pin';
import X from '@lucide/solid/icons/x';
import Funnel from '@lucide/solid/icons/funnel';
import Download from '@lucide/solid/icons/download';
import Send from '@lucide/solid/icons/send';
import Eye from '@lucide/solid/icons/eye';
import UsersIcon from '@lucide/solid/icons/users';
import Heart from '@lucide/solid/icons/heart';
import Share from '@lucide/solid/icons/share-2';
import Grid from '@lucide/solid/icons/layout-grid';
import FileText from '@lucide/solid/icons/file-text';
import ShieldCheck from '@lucide/solid/icons/shield-check';
import { EVENT_TYPES, validateEvent, isValid, type AdminEvent, type EventInput, type EventStatus } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList, useSelection } from '../lib/list.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { atLeast, here, setQuery } from '../lib/router.ts';
import { cap, date, dateTime, money, num, short, shortDay, time } from '../lib/format.ts';
import { Avatar, Badge, DateRange, Empty, ErrorBox, Field, Kpi, KpiSkeleton, Modal, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, rowClass, td, th } from '../components/ui.tsx';
import { AreaChart } from '../components/charts.tsx';
import { ImagePicker } from '../components/pickers.tsx';
import { PageHeader } from '../components/shell.tsx';
import { mediaUrl } from '../lib/config.ts';

const typeLabel = (t: string) => EVENT_TYPES.find((x) => x.id === t)?.label ?? t;
const localInput = (iso: string) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const STATUS_MESSAGES: Record<string, string> = {
  published: 'Event published. The organiser was notified.',
  rejected: 'Event rejected. The organiser was notified.',
  cancelled: 'Event cancelled.',
  completed: 'Event marked as completed.',
};

async function setStatus(e: Pick<AdminEvent, 'id' | 'title' | 'status'>, status: EventStatus, done: () => void) {
  if (status === 'cancelled' && !(await confirm({ title: `Cancel ${e.title}?`, body: 'The event stays visible as cancelled. Attendees aren\'t messaged automatically in the beta.', confirm: 'Cancel event', danger: true }))) return;
  if (status === 'rejected' && !(await confirm({ title: `Reject ${e.title}?`, body: 'The organiser is told it didn\'t meet the event guidelines.', confirm: 'Reject event', danger: true }))) return;
  try {
    await api.admin.events.update(e.id, { status });
    // The API only notifies the organiser when a pending event is approved or rejected.
    toast(status === 'published' && e.status !== 'pending' ? 'Event republished.' : STATUS_MESSAGES[status] ?? 'Event updated.');
    done();
  } catch (err) {
    toast(errorMessage(err), 'error');
  }
}

export default function Events() {
  const list = useList((q) => api.admin.events.list(q), { tab: 'all', q: '', category: '', location: '', status: '', from: '', to: '', sort: 'newest' }, { preselect: true });
  const [editing, setEditing] = createSignal<AdminEvent | 'new' | null>(null);
  const [detailKey, setDetailKey] = createSignal(0);
  onMount(() => { if (here().query.get('new')) { setEditing('new'); setQuery('new', null); } });
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  const tabs = () => [
    { id: 'all', label: 'All Events' }, { id: 'upcoming', label: 'Upcoming' }, { id: 'ongoing', label: 'Ongoing' },
    { id: 'past', label: 'Past Events' }, { id: 'pending', label: 'Pending Approval' }, { id: 'reported', label: 'Reported' },
  ];
  const sel = useSelection();
  const [filtersOpen, setFiltersOpen] = createSignal(true);
  const [dialog, setDialog] = createSignal<'categories' | 'guidelines' | null>(null);
  const pageIds = () => (list.data()?.items ?? []).map((e) => e.id);
  async function exportCsv() {
    try {
      const all = await fetchAll((page) => api.admin.events.list({ ...list.filters(), page, pageSize: 100 }));
      const rows = sel.size() ? all.filter((e) => sel.has(e.id)) : all;
      if (!downloadCsv(`kaieteur-events-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((e) => ({ title: e.title, organiser: e.organizer?.name ?? '', starts: e.startDate, location: e.location.name, attendees: e.goingCount, status: e.status })))) toast('There are no events to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  return (
    <>
      <PageHeader title="Events" crumb="Events" subtitle="Create, manage and grow events across Kaieteur" actions={<button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Create Event</button>} />

      <div class="relative grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px] min-[1700px]:grid-cols-[minmax(0,1fr)_340px]">
        <div class="min-w-0">
        <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Show when={list.data()} fallback={<KpiSkeleton count={4} />}>
            {(d) => (
              <>
                <Kpi valueFirst icon={<CalendarDays size={22} />} label="Total Events" value={d().kpis.total.value} change={d().kpis.total.change} />
                <Kpi valueFirst icon={<UsersIcon size={22} />} label="Upcoming Events" value={d().kpis.upcoming} change={d().changes.upcoming} />
                <Kpi valueFirst icon={<CalendarCheck size={22} />} label="Completed Events" value={d().kpis.completed} change={d().changes.completed} />
                <Kpi valueFirst icon={<Clock size={22} />} label="Pending Approval" value={d().kpis.pending} change={d().changes.pending} />
              </>
            )}
          </Show>
        </div>

        <div class="mt-3">
        <Panel pad={false}>
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
            <Tabs items={tabs()} value={list.f('tab')} onChange={(t) => list.set('tab', t)} />
            <div class="flex gap-2">
              <button type="button" class="btn-outline" aria-expanded={filtersOpen() ? 'true' : 'false'} onClick={() => setFiltersOpen(!filtersOpen())}><Funnel size={15} /> Filter</button>
              <button type="button" class="btn-outline" onClick={() => void exportCsv()}><Download size={15} /> Export{sel.size() ? ` (${sel.size()})` : ''}</button>
            </div>
          </div>
          <Show when={filtersOpen()}>
            <div class="filters flex flex-wrap items-center gap-2 px-3 py-3">
              <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search events by title, organizer or location…" class="min-w-52 flex-1" />
              <Select label="Category" value={list.f('category')} onChange={(v) => list.set('category', v)} placeholder="All Categories" options={(list.data()?.categories ?? []).map((c) => ({ value: c, label: c }))} />
              <Select label="Location" value={list.f('location')} onChange={(v) => list.set('location', v)} placeholder="All Locations" options={(list.data()?.locations ?? []).map((c) => ({ value: c, label: c }))} />
              <Select label="Status" value={list.f('status')} onChange={(v) => list.set('status', v)} placeholder="All Statuses" options={['published', 'scheduled', 'pending', 'featured', 'completed', 'cancelled', 'rejected'].map((s) => ({ value: s, label: cap(s) }))} />
              <DateRange from={list.f('from')} to={list.f('to')} allowEmpty onChange={(f, t) => { list.set('from', f); list.set('to', t); }} />
            </div>
          </Show>
          <div class="px-3 pb-4">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No events match" body="Try another tab, filter or date range." />}>
                  <Table minWidth={660}>
                    <thead><tr>
                      <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={pageIds().length > 0 && pageIds().every((id) => sel.has(id))} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                      <th class={th}>Event</th><th class={th}>Organizer</th><th class={th}>Date & Time</th><th class={th}>Location</th><th class={th}>Attendees</th><th class={th}>Status</th><th class={th}>Actions</th>
                    </tr></thead>
                    <tbody class="text-[0.76rem]">
                      <For each={list.data()!.items}>
                        {(e) => (
                          <tr class={rowClass(list.selected() === e.id)} onClick={() => list.select(e.id)}>
                            <td class={td} onClick={(ev) => ev.stopPropagation()}><input type="checkbox" aria-label={`Select ${e.title}`} checked={sel.has(e.id)} onChange={() => sel.toggle(e.id)} /></td>
                            <td class={td}>
                              <span class="flex items-center gap-2.5">
                                <Thumb src={e.image} class="h-10 w-14" />
                                <span class="block w-40 min-[1700px]:w-52"><span class="block truncate font-semibold">{e.title}</span><span class="block truncate text-[0.7rem] text-ink-500">{e.tag ?? typeLabel(e.type)}</span></span>
                              </span>
                            </td>
                            <td class={td}><span class="flex max-w-[7.5rem] items-center gap-1.5 leading-tight"><Avatar src={e.organizer?.avatar} name={e.organizer?.name} size={24} />{e.organizer?.name ?? '—'}</span></td>
                            <td class={`${td} whitespace-nowrap`}>{date(e.startDate)}<span class="block text-ink-500">{time(e.startDate)}</span></td>
                            <td class={td}><span class="flex items-center gap-1.5"><MapPin size={13} class="shrink-0" /><span class="block max-w-[9rem] leading-tight"><span class="block truncate">{e.location.name}</span><span class="block truncate text-ink-500">{e.location.region || (e.online ? '' : e.location.country)}</span></span></span></td>
                            <td class={td}>{short(e.goingCount)}</td>
                            <td class={td}><Badge value={e.adminLabel ?? e.status} tone={e.adminLabel === 'upcoming' ? 'blue' : e.adminLabel === 'featured' ? 'amber' : undefined} /></td>
                            <td class={`${td} text-right`}>
                              <RowMenu items={[
                                { label: 'View details', onClick: () => list.select(e.id) },
                                { label: 'Approve', hidden: e.status !== 'pending', onClick: () => void setStatus(e, 'published', reload) },
                                { label: 'Reject', danger: true, hidden: e.status !== 'pending', onClick: () => void setStatus(e, 'rejected', reload) },
                                { label: e.featured ? 'Remove from featured' : 'Feature', hidden: e.status !== 'published', onClick: async () => { try { await api.admin.events.update(e.id, { featured: !e.featured }); toast(e.featured ? 'No longer featured.' : 'Event featured.'); reload(); } catch (err) { toast(errorMessage(err), 'error'); } } },
                                { label: 'Edit', onClick: () => setEditing(e) },
                                { label: 'Cancel event', danger: true, hidden: !['published', 'scheduled'].includes(e.status), onClick: () => void setStatus(e, 'cancelled', reload) },
                              ]} />
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="events" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        </div>
        </div>

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select an event" body="See RSVPs, attendees and approve or feature it." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <EventDetail id={id()} onEdit={(e) => setEditing(e)} onChanged={reload} onDeleted={() => { list.select(null); reload(); }} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
          <Show when={list.data()?.analytics}>{(a) => <EventAnalytics data={a()} />}</Show>
          <Panel title="Quick Actions" class="!p-3">
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" class="tool" onClick={() => setEditing('new')}><Plus size={14} /> Create Event</button>
              <button type="button" class="tool" onClick={() => setDialog('categories')}><Grid size={14} /> Manage Categories</button>
              <button type="button" class="tool" onClick={() => setDialog('guidelines')}><FileText size={14} /> Event Guidelines</button>
              <button type="button" class="tool" onClick={() => list.set('tab', 'pending')}><ShieldCheck size={14} /> Moderate Events</button>
            </div>
          </Panel>
        </Side>
      </div>

      <Show when={dialog() === 'categories'}>
        <Modal open title="Event categories" onClose={() => setDialog(null)}>
          <p class="mb-2 text-xs text-ink-500">Choose a category to show its events. Categories are set on each event.</p>
          <ul class="space-y-1.5">
            <For each={list.data()?.categories ?? []}>{(c) => <li><button type="button" class="tool" onClick={() => { list.set('category', c); setDialog(null); }}>{c}</button></li>}</For>
          </ul>
        </Modal>
      </Show>
      <Show when={dialog() === 'guidelines'}>
        <Modal open title="Event guidelines" onClose={() => setDialog(null)}>
          <ul class="list-disc space-y-2 pl-5 text-[0.86rem]">
            <li>Events need a clear title, date, place and an organiser members can contact.</li>
            <li>Outdoor trips should say how hard they are and what to bring.</li>
            <li>Respect wildlife, protected areas and Indigenous communities.</li>
            <li>No misleading prices, spam or unsafe activities. Reject anything that breaks these.</li>
          </ul>
        </Modal>
      </Show>

      <Show when={editing()} keyed>
        {(e: AdminEvent | 'new') => <EventForm event={e === 'new' ? null : e} onClose={() => setEditing(null)} onSaved={(saved) => { setEditing(null); list.select(saved.id); reload(); }} />}
      </Show>
    </>
  );
}

function EventDetail(props: { id: string; onEdit: (e: AdminEvent) => void; onChanged: () => void; onDeleted: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.events.get(props.id));
  const [viewing, setViewing] = createSignal(false);
  async function remove(e: AdminEvent) {
    if (!(await confirm({ title: `Delete ${e.title}?`, body: 'The event and its RSVPs are deleted. This can\'t be undone. To keep a record, cancel it instead.', confirm: 'Delete event', danger: true }))) return;
    try {
      await api.admin.events.remove(e.id);
      toast('Event deleted.');
      props.onDeleted();
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  }
  return (
    <Show when={!d.error()} fallback={<Panel><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></Panel>}>
      <Show when={d.data()} fallback={<Panel><SkeletonRows rows={6} /></Panel>}>
        {(x) => (
          <>
            <Panel class="!p-3">
              <div class="flex items-center justify-between">
                <h2 class="font-sans text-[1.02rem] font-semibold">{x().event.featured ? 'Featured Event' : 'Event Details'}</h2>
                <span class="flex items-center gap-1">
                  <button type="button" class="btn-outline btn-sm" onClick={() => props.onEdit(x().event)}><Pencil size={13} /> Edit</button>
                  <RowMenu label="More about this event" items={[
                    { label: 'Approve', hidden: x().event.status !== 'pending', onClick: () => void setStatus(x().event, 'published', props.onChanged) },
                    { label: 'Reject', danger: true, hidden: x().event.status !== 'pending', onClick: () => void setStatus(x().event, 'rejected', props.onChanged) },
                    { label: x().event.featured ? 'Remove from featured' : 'Feature', hidden: x().event.status !== 'published', onClick: async () => { try { await api.admin.events.update(props.id, { featured: !x().event.featured }); toast(x().event.featured ? 'No longer featured.' : 'Event featured.'); props.onChanged(); } catch (err) { toast(errorMessage(err), 'error'); } } },
                    { label: 'Cancel event', danger: true, hidden: !['published', 'scheduled'].includes(x().event.status), onClick: () => void setStatus(x().event, 'cancelled', props.onChanged) },
                    { label: 'Republish', hidden: !['cancelled', 'rejected'].includes(x().event.status), onClick: () => void setStatus(x().event, 'published', props.onChanged) },
                    { label: 'Delete event', danger: true, hidden: !atLeast(me()?.role, 'admin'), onClick: () => void remove(x().event) },
                    { label: 'Close panel', onClick: props.onClose },
                  ]} />
                </span>
              </div>
              <img src={mediaUrl(x().event.image)} alt="" class="mt-2 h-32 w-full rounded-lg object-cover" />
              <div class="mt-2 flex items-start justify-between gap-2"><p class="text-[1rem] font-semibold leading-snug">{x().event.title}</p><Badge value={x().event.adminLabel ?? x().event.status} /></div>
              <p class="mt-1 flex flex-wrap gap-x-4 text-[0.78rem] text-ink-700"><span>{date(x().event.startDate)}</span><span>{time(x().event.startDate)} - {time(x().event.endDate)}</span></p>
              <p class="mt-1 flex items-center gap-1 text-[0.78rem] text-ink-700"><MapPin size={13} /> {x().event.location.name}{x().event.location.region ? `, ${x().event.location.region}` : ''}</p>
              <p class="mt-2 line-clamp-4 text-[0.78rem] text-ink-700">{x().event.description}</p>
              <div class="mt-3 grid grid-cols-3 divide-x divide-line text-[0.72rem]">
                <For each={[[UsersIcon, x().event.goingCount, 'Attendees'], [Heart, x().event.interestedCount, 'Interested'], [Share, x().event.shares ?? 0, 'Shares']] as const}>
                  {([Icon, v, l]) => <div class="flex items-center justify-center gap-1.5"><span class="grid size-7 place-items-center rounded-full bg-sand-200/80 text-forest-800"><Icon size={14} /></span><span><b class="block text-[0.9rem]">{short(v)}</b><span class="text-ink-500">{l}</span></span></div>}
                </For>
              </div>
              <div class="mt-3 grid grid-cols-2 gap-2">
                <button type="button" class="btn-primary" onClick={() => setViewing(true)}><Send size={14} /> View Event</button>
                <button type="button" class="btn-outline" onClick={() => props.onEdit(x().event)}><Pencil size={14} /> Edit Event</button>
              </div>
            </Panel>
            <Show when={viewing()}>
              <Modal open wide title={x().event.title} onClose={() => setViewing(false)}>
                <img src={mediaUrl(x().event.image)} alt="" class="h-48 w-full rounded-lg object-cover" />
                <p class="mt-3 text-[0.84rem]">{dateTime(x().event.startDate)} to {dateTime(x().event.endDate)} · {x().event.location.name} · {x().event.price.amount ? money(x().event.price.amount, x().event.price.currency) : 'Free'}</p>
                <p class="mt-2 text-[0.86rem] text-ink-700">{x().event.description}</p>
                <p class="mt-2 text-[0.82rem] text-ink-500">{num(x().event.goingCount)} going of {num(x().event.capacity)} places · organised by {x().event.organizer?.name ?? 'Unknown'}</p>
                <p class="mt-4 text-[0.9rem] font-semibold">RSVPs, last 30 days</p>
                <AreaChart labels={x().series.map((p) => p.label)} series={[{ name: 'RSVPs', values: x().series.map((p) => p.value), color: '#1d5a47' }]} labelFormat={shortDay} ariaLabel="RSVPs over the last 30 days" />
                <p class="mt-3 text-[0.9rem] font-semibold">Attendees</p>
                <Show when={x().attendees.length} fallback={<p class="text-[0.84rem] text-ink-500">No app RSVPs yet.</p>}>
                  <ul class="space-y-2">
                    <For each={x().attendees}>{(a) => <li><a href={`#/users?id=${a.id}`} class="flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-cream-50"><Avatar src={a.avatar} name={a.name} size={28} /><span class="flex-1 truncate text-[0.86rem]">{a.name}</span><Badge value={a.status} tone={a.status === 'going' ? 'green' : 'gray'} /></a></li>}</For>
                  </ul>
                </Show>
              </Modal>
            </Show>
          </>
        )}
      </Show>
    </Show>
  );
}

function EventAnalytics(props: { data: any }) {
  const [points, setPoints] = createSignal(30);
  const cells = () => [[Eye, props.data.views, 'Event Views', props.data.change.views], [UsersIcon, props.data.attendees, 'Attendees', props.data.change.attendees], [Heart, props.data.interested, 'Interested', props.data.change.interested], [Share, props.data.shares, 'Shares', props.data.change.shares]] as const;
  return (
    <Panel title="Event Analytics" class="!p-3" action={<Select label="Period" value={String(points())} onChange={(v) => setPoints(Number(v))} class="!w-[8.6rem] shrink-0 py-1 text-xs" options={[{ value: '30', label: 'Last 30 Days' }, { value: '14', label: 'Last 14 Days' }, { value: '7', label: 'Last 7 Days' }]} />}>
      <div class="grid grid-cols-4 gap-1 text-[0.68rem]">
        <For each={cells()}>
          {([Icon, v, l, c]) => <div><p class="flex items-center gap-1 text-[0.82rem] font-semibold"><Icon size={12} />{short(v)}</p><p class="text-ink-500">{l}</p><p class="font-semibold text-emerald-700">+{c}%</p></div>}
        </For>
      </div>
      <AreaChart labels={props.data.series.slice(-points()).map((_: number, i: number) => `Day ${30 - points() + i + 1}`)} series={[{ name: 'Views', values: props.data.series.slice(-points()), color: '#1d5a47' }]} ariaLabel="Event views over the period" />
    </Panel>
  );
}

function EventForm(props: { event: AdminEvent | null; onClose: () => void; onSaved: (e: AdminEvent) => void }) {
  const ev = props.event;
  const [online, setOnline] = createSignal(ev?.online ?? false);
  const [image, setImage] = createSignal(ev?.image ?? '/media/e-hiking-group.webp');
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let form!: HTMLFormElement;
  const started = !!ev && Date.parse(ev.startDate) < Date.now();

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    const iso = (k: string) => (s(k) ? new Date(s(k)).toISOString() : '');
    const input: EventInput = {
      title: s('title'), description: s('description'), type: s('type'), startDate: iso('startDate'), endDate: iso('endDate') || undefined,
      locationName: online() ? undefined : s('locationName'), country: online() ? undefined : s('country'), online: online(),
      price: s('price') === '' ? 0 : Number(s('price')), capacity: Number(s('capacity')), image: image(),
    };
    const v = validateEvent(input, started ? new Date(ev!.startDate) : new Date());
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setError('');
    try {
      const saved = ev ? await api.admin.events.update(ev.id, input) : await api.admin.events.create(input);
      toast(ev ? 'Event updated.' : 'Event created and published.');
      props.onSaved(saved);
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const tomorrow = new Date(Date.now() + 864e5).toISOString();
  return (
    <Modal open wide title={ev ? `Edit ${ev.title}` : 'Create an event'} onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="submit" form="event-form" class="btn-primary" disabled={busy()}>{busy() ? 'Saving…' : ev ? 'Save changes' : 'Create & publish'}</button></>}>
      <form id="event-form" ref={form} novalidate class="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <Show when={error()}><div class="sm:col-span-2"><ErrorBox message={error()} /></div></Show>
        <Field label="Title" error={errors().title} class="sm:col-span-2"><input name="title" class="field" defaultValue={ev?.title ?? ''} aria-invalid={errors().title ? 'true' : undefined} /></Field>
        <Field label="Description" error={errors().description} class="sm:col-span-2"><textarea name="description" class="field min-h-24" aria-invalid={errors().description ? 'true' : undefined}>{ev?.description ?? ''}</textarea></Field>
        <Field label="Type" error={errors().type}>
          <select name="type" class="field" value={ev?.type ?? ''}><option value="">Choose a type</option><For each={EVENT_TYPES}>{(t) => <option value={t.id}>{t.label}</option>}</For></select>
        </Field>
        <label class="flex items-center gap-2 self-end pb-2 text-[0.86rem]"><input type="checkbox" checked={online()} onChange={(e) => setOnline(e.currentTarget.checked)} /> Online event</label>
        <Field label="Starts" error={errors().startDate}><input name="startDate" type="datetime-local" class="field" defaultValue={localInput(ev?.startDate ?? tomorrow)} aria-invalid={errors().startDate ? 'true' : undefined} /></Field>
        <Field label="Ends (optional)" error={errors().endDate} hint="Defaults to 3 hours after the start"><input name="endDate" type="datetime-local" class="field" defaultValue={ev ? localInput(ev.endDate) : ''} /></Field>
        <Show when={!online()}>
          <Field label="Location" error={errors().locationName}><input name="locationName" class="field" defaultValue={ev && !ev.online ? ev.location.name : ''} placeholder="e.g. Kaieteur National Park" aria-invalid={errors().locationName ? 'true' : undefined} /></Field>
          <Field label="Country" error={errors().country}><input name="country" class="field" defaultValue={ev && !ev.online ? ev.location.country : 'Guyana'} aria-invalid={errors().country ? 'true' : undefined} /></Field>
        </Show>
        <Field label="Price (USD, 0 for free)" error={errors().price}><input name="price" type="number" min="0" step="1" class="field" defaultValue={String(ev?.price.amount ?? 0)} /></Field>
        <Field label="Capacity" error={errors().capacity}><input name="capacity" type="number" min="2" max="5000" class="field" defaultValue={String(ev?.capacity ?? 20)} aria-invalid={errors().capacity ? 'true' : undefined} /></Field>
        <div class="sm:col-span-2"><ImagePicker value={image()} onChange={setImage} /></div>
        <p class="text-xs text-ink-500 sm:col-span-2">Events created here are published straight away. Tickets aren't sold in the beta; price is shown for information.</p>
      </form>
    </Modal>
  );
}
