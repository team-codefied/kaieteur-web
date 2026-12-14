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
import { EVENT_TYPES, validateEvent, isValid, type AdminEvent, type EventInput, type EventStatus } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { atLeast, here, setQuery } from '../lib/router.ts';
import { date, dateTime, money, num, shortDay } from '../lib/format.ts';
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
  const list = useList((q) => api.admin.events.list(q), { tab: 'all', q: '', type: '', country: '', from: '', to: '', sort: 'start' }, { preselect: true });
  const [editing, setEditing] = createSignal<AdminEvent | 'new' | null>(null);
  const [detailKey, setDetailKey] = createSignal(0);
  onMount(() => { if (here().query.get('new')) { setEditing('new'); setQuery('new', null); } });
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [
      { id: 'all', label: 'All Events', count: c.all }, { id: 'upcoming', label: 'Upcoming', count: c.upcoming }, { id: 'ongoing', label: 'Ongoing', count: c.ongoing },
      { id: 'past', label: 'Past', count: c.past }, { id: 'pending', label: 'Pending', count: c.pending }, { id: 'featured', label: 'Featured', count: c.featured }, { id: 'cancelled', label: 'Cancelled', count: c.cancelled },
    ];
  };

  return (
    <>
      <PageHeader title="Events" crumb="Events" subtitle="Approve, feature and manage trips and gatherings" actions={<button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Create Event</button>} />

      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Show when={list.data()?.kpis} fallback={<KpiSkeleton count={4} />}>
          {(k) => (
            <>
              <Kpi icon={<CalendarDays size={22} />} label="Total Events" value={k().total.value} change={k().total.change} spark={k().total.spark} />
              <Kpi icon={<CalendarClock size={22} />} label="Upcoming" value={k().upcoming} />
              <Kpi icon={<CalendarCheck size={22} />} label="Completed" value={k().completed} />
              <Kpi icon={<Clock size={22} />} label="Pending Approval" value={k().pending} tone={k().pending ? 'red' : undefined} />
            </>
          )}
        </Show>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel pad={false}>
          <div class="border-b border-line px-5 py-3"><Tabs items={tabs()} value={list.f('tab')} onChange={(t) => list.set('tab', t)} /></div>
          <div class="flex flex-wrap items-center gap-2 px-5 py-3">
            <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search title, place or organiser" />
            <Select label="Type" value={list.f('type')} onChange={(v) => list.set('type', v)} placeholder="All types" options={EVENT_TYPES.map((t) => ({ value: t.id, label: t.label }))} />
            <Select label="Country" value={list.f('country')} onChange={(v) => list.set('country', v)} placeholder="All countries" options={(list.data()?.countries ?? []).map((c) => ({ value: c, label: c }))} />
            <DateRange from={list.f('from')} to={list.f('to')} allowEmpty onChange={(f, t) => { list.set('from', f); list.set('to', t); }} />
          </div>
          <div class="px-5 pb-5">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No events match" body="Try another tab, filter or date range." />}>
                  <Table minWidth={760}>
                    <thead><tr><th class={th}>Event</th><th class={th}>Type</th><th class={th}>Date</th><th class={th}>Organiser</th><th class={th}>Going</th><th class={th}>Price</th><th class={th}>Status</th><th class={th}><span class="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                      <For each={list.data()!.items}>
                        {(e) => (
                          <tr class={rowClass(list.selected() === e.id)} onClick={() => list.select(e.id)}>
                            <td class={td}>
                              <span class="flex max-w-[20rem] items-center gap-3">
                                <Thumb src={e.image} />
                                <span class="min-w-0"><span class="flex items-center gap-1 font-medium"><span class="truncate">{e.title}</span><Show when={e.featured}><Star size={13} class="shrink-0 fill-gold-400 text-gold-500" /></Show></span><span class="block truncate text-xs text-ink-500">{e.location.name}{e.online ? '' : `, ${e.location.country}`}</span></span>
                              </span>
                            </td>
                            <td class={`${td} text-ink-700`}>{typeLabel(e.type)}</td>
                            <td class={`${td} whitespace-nowrap`}>{date(e.startDate)}</td>
                            <td class={td}><span class="flex items-center gap-2 whitespace-nowrap"><Avatar src={e.organizer?.avatar} name={e.organizer?.name} size={24} />{e.organizer?.name ?? '—'}</span></td>
                            <td class={`${td} whitespace-nowrap`}>{num(e.goingCount)} / {num(e.capacity)}</td>
                            <td class={td}>{e.price.amount ? money(e.price.amount, e.price.currency) : 'Free'}</td>
                            <td class={td}><Badge value={e.status} /></td>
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

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select an event" body="See RSVPs, attendees and approve or feature it." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <EventDetail id={id()} onEdit={(e) => setEditing(e)} onChanged={reload} onDeleted={() => { list.select(null); reload(); }} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
        </Side>
      </div>

      <Show when={editing()} keyed>
        {(e: AdminEvent | 'new') => <EventForm event={e === 'new' ? null : e} onClose={() => setEditing(null)} onSaved={(saved) => { setEditing(null); list.select(saved.id); reload(); }} />}
      </Show>
    </>
  );
}

function EventDetail(props: { id: string; onEdit: (e: AdminEvent) => void; onChanged: () => void; onDeleted: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.events.get(props.id));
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
            <Panel pad={false}>
              <div class="relative">
                <img src={mediaUrl(x().event.image)} alt="" class="h-36 w-full rounded-t-2xl object-cover" />
                <button type="button" class="absolute right-2 top-2 grid size-7 place-items-center rounded-md bg-white/90 hover:bg-white" aria-label="Close details" onClick={props.onClose}><X size={16} /></button>
              </div>
              <div class="p-5">
                <div class="flex flex-wrap gap-1.5"><Badge value={x().event.status} /><Badge value="t" tone="gray" label={typeLabel(x().event.type)} /><Show when={x().event.featured}><Badge value="featured" /></Show></div>
                <p class="mt-2 text-lg font-semibold leading-snug">{x().event.title}</p>
                <p class="mt-1 text-[0.84rem] text-ink-700">{dateTime(x().event.startDate)} → {dateTime(x().event.endDate)}</p>
                <p class="mt-1 flex items-center gap-1 text-[0.84rem] text-ink-700"><MapPin size={14} /> {x().event.online ? 'Online' : `${x().event.location.name}, ${x().event.location.country}`}</p>
                <p class="mt-3 line-clamp-4 text-[0.84rem] text-ink-700">{x().event.description}</p>
                <div class="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl border border-line text-center text-[0.8rem]">
                  <div class="py-2"><p class="font-semibold">{num(x().event.goingCount)}</p><p class="text-ink-500">Going</p></div>
                  <div class="py-2"><p class="font-semibold">{num(x().event.interestedCount)}</p><p class="text-ink-500">Interested</p></div>
                  <div class="py-2"><p class="font-semibold">{num(x().event.capacity)}</p><p class="text-ink-500">Capacity</p></div>
                </div>
                <div class="mt-4 grid grid-cols-2 gap-2">
                  <Show when={x().event.status === 'pending'}>
                    <button type="button" class="btn-primary" onClick={() => void setStatus(x().event, 'published', props.onChanged)}><Check size={14} /> Approve</button>
                    <button type="button" class="btn-danger" onClick={() => void setStatus(x().event, 'rejected', props.onChanged)}><X size={14} /> Reject</button>
                  </Show>
                  <Show when={x().event.status === 'published'}>
                    <button type="button" class="btn-outline" onClick={async () => { try { await api.admin.events.update(props.id, { featured: !x().event.featured }); toast(x().event.featured ? 'No longer featured.' : 'Event featured.'); props.onChanged(); } catch (err) { toast(errorMessage(err), 'error'); } }}>
                      <Star size={14} /> {x().event.featured ? 'Unfeature' : 'Feature'}
                    </button>
                  </Show>
                  <button type="button" class="btn-outline" onClick={() => props.onEdit(x().event)}><Pencil size={14} /> Edit</button>
                  <Show when={['published', 'scheduled'].includes(x().event.status)}>
                    <button type="button" class="btn-danger" onClick={() => void setStatus(x().event, 'cancelled', props.onChanged)}><Ban size={14} /> Cancel event</button>
                  </Show>
                  <Show when={['cancelled', 'rejected'].includes(x().event.status)}>
                    <button type="button" class="btn-outline" onClick={() => void setStatus(x().event, 'published', props.onChanged)}>Republish</button>
                  </Show>
                  <Show when={atLeast(me()?.role, 'admin')}>
                    <button type="button" class="btn-ghost col-span-2 text-red-600" onClick={() => void remove(x().event)}>Delete event</button>
                  </Show>
                </div>
              </div>
            </Panel>
            <Panel title="RSVPs, last 30 days">
              <AreaChart labels={x().series.map((p) => p.label)} series={[{ name: 'RSVPs', values: x().series.map((p) => p.value), color: '#1d5a47' }]} labelFormat={shortDay} ariaLabel="RSVPs over the last 30 days" />
            </Panel>
            <Panel title={`Attendees (${x().attendees.length})`}>
              <Show when={x().attendees.length} fallback={<p class="text-[0.84rem] text-ink-500">No RSVPs yet.</p>}>
                <ul class="space-y-2">
                  <For each={x().attendees}>
                    {(a) => (
                      <li><a href={`#/users?id=${a.id}`} class="flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-cream-50"><Avatar src={a.avatar} name={a.name} size={28} /><span class="flex-1 truncate text-[0.86rem]">{a.name}</span><Badge value={a.status} tone={a.status === 'going' ? 'green' : 'gray'} /></a></li>
                    )}
                  </For>
                </ul>
              </Show>
            </Panel>
          </>
        )}
      </Show>
    </Show>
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
