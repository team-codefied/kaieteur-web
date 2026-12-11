import { createSignal, For, Show } from 'solid-js';
import Radio from '@lucide/solid/icons/radio';
import Eye from '@lucide/solid/icons/eye';
import CalendarClock from '@lucide/solid/icons/calendar-clock';
import ChartLine from '@lucide/solid/icons/chart-line';
import Plus from '@lucide/solid/icons/plus';
import { validateStream, isValid, type AdminStream, type StreamInput } from '@kaieteur/shared';
import { api } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage, fieldErrors } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { here, setQuery } from '../lib/router.ts';
import { ago, compact, dateTime, num } from '../lib/format.ts';
import { Avatar, Badge, Empty, ErrorBox, Field, Kpi, KpiSkeleton, Modal, Notice, Pagination, Panel, RowMenu, SearchInput, SkeletonRows, Table, Tabs, Thumb, onMount, rowClass, td, th } from '../components/ui.tsx';
import { ImagePicker, UserPicker } from '../components/pickers.tsx';
import { PageHeader } from '../components/shell.tsx';

/** `datetime-local` value for a Date, in the browser's time zone. */
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export default function Streams() {
  const list = useList((q) => api.admin.streams.list(q), { status: '', q: '' });
  const [editing, setEditing] = createSignal<AdminStream | 'new' | null>(null);
  onMount(() => { if (here().query.get('new')) { setEditing('new'); setQuery('new', null); } });
  const reload = () => void list.reload(true);

  async function end(s: AdminStream) {
    if (!(await confirm({ title: 'End this live stream?', body: `"${s.title}" will be marked as ended and its viewer count reset.`, confirm: 'End stream', danger: true }))) return;
    try { await api.admin.streams.end(s.id); toast('Stream ended.'); reload(); } catch (e) { toast(errorMessage(e), 'error'); }
  }
  async function cancel(s: AdminStream) {
    if (!(await confirm({ title: 'Cancel this scheduled stream?', body: `"${s.title}" will be deleted from the schedule.`, confirm: 'Cancel stream', danger: true }))) return;
    try { await api.admin.streams.cancel(s.id); toast('Scheduled stream cancelled.'); list.select(null); reload(); } catch (e) { toast(errorMessage(e), 'error'); }
  }

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [{ id: '', label: 'All Streams', count: c.all }, { id: 'live', label: 'Live', count: c.live ?? 0 }, { id: 'scheduled', label: 'Scheduled', count: c.scheduled ?? 0 }, { id: 'ended', label: 'Ended', count: c.ended ?? 0 }];
  };

  return (
    <>
      <PageHeader title="Live Streams" crumb="Live Streams" subtitle="Schedule, monitor and close live broadcasts" actions={<button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Schedule Stream</button>} />
      <Notice>Beta: streams are schedule records only. Video broadcasting isn't connected yet, so viewer numbers come from the demo data.</Notice>

      <div class="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Show when={list.data()?.kpis} fallback={<KpiSkeleton count={4} />}>
          {(k) => (
            <>
              <Kpi icon={<Radio size={22} />} label="Live Now" value={k().live} tone={k().live ? 'red' : undefined} />
              <Kpi icon={<Eye size={22} />} label="Watching Now" value={k().viewers} />
              <Kpi icon={<CalendarClock size={22} />} label="Scheduled" value={k().scheduled} />
              <Kpi icon={<ChartLine size={22} />} label="Total Views" value={k().totalViews} />
            </>
          )}
        </Show>
      </div>

      <Panel pad={false} class="mt-4">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <Tabs items={tabs()} value={list.f('status')} onChange={(t) => list.set('status', t)} />
          <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search title or host" />
        </div>
        <div class="px-5 pb-5 pt-2">
          <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
            <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={6} height={56} />}>
              <Show when={list.data()?.items.length} fallback={<Empty title="No streams here" body="Schedule one to see it on this list." action={<button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Schedule Stream</button>} />}>
                <Table minWidth={820}>
                  <thead><tr><th class={th}>Stream</th><th class={th}>Host</th><th class={th}>Status</th><th class={th}>Viewers</th><th class={th}>Total views</th><th class={th}>Start</th><th class={th}><span class="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    <For each={list.data()!.items}>
                      {(s) => (
                        <tr class={rowClass(list.selected() === s.id)} onClick={() => list.select(s.id)}>
                          <td class={td}><span class="flex items-center gap-3"><Thumb src={s.image} class="h-11 w-18" /><span class="font-medium">{s.title}</span></span></td>
                          <td class={td}><span class="flex items-center gap-2"><Avatar src={s.host?.avatar} name={s.host?.name} size={26} />{s.host?.name ?? 'Unknown'}</span></td>
                          <td class={td}><Badge value={s.status} /></td>
                          <td class={td}>{s.status === 'live' ? num(s.viewers) : '—'}</td>
                          <td class={td}>{compact(s.totalViews)}</td>
                          <td class={`${td} whitespace-nowrap`}><span class="block">{dateTime(s.startedAt)}</span><span class="text-xs text-ink-500">{ago(s.startedAt)}</span></td>
                          <td class={`${td} text-right`}>
                            <RowMenu items={[
                              { label: 'Edit', hidden: s.status === 'ended', onClick: () => setEditing(s) },
                              { label: 'End stream', danger: true, hidden: s.status !== 'live', onClick: () => void end(s) },
                              { label: 'Cancel stream', danger: true, hidden: s.status !== 'scheduled', onClick: () => void cancel(s) },
                              { label: 'View host', hidden: !s.host, onClick: () => { location.hash = `/users?id=${s.hostId}`; } },
                            ]} />
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </Table>
                <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="streams" onPage={list.setPage} onPageSize={list.setPageSize} />
              </Show>
            </Show>
          </Show>
        </div>
      </Panel>

      <Show when={editing()} keyed>
        {(s: AdminStream | 'new') => <StreamForm stream={s === 'new' ? null : s} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      </Show>
    </>
  );
}

function StreamForm(props: { stream: AdminStream | null; onClose: () => void; onSaved: () => void }) {
  const s = props.stream;
  const [host, setHost] = createSignal<{ id: string; name: string; avatar?: string } | null>(s?.host ?? null);
  const [image, setImage] = createSignal(s?.image ?? '/media/splash-falls.webp');
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const live = s?.status === 'live';
  let title!: HTMLInputElement;
  let start!: HTMLInputElement;

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const input: StreamInput = { title: title.value.trim(), hostId: host()?.id, startedAt: live ? s!.startedAt : start.value ? new Date(start.value).toISOString() : '', image: image() };
    const v = validateStream(input, live ? new Date(0) : new Date());
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setError('');
    try {
      if (s) await api.admin.streams.update(s.id, input);
      else await api.admin.streams.create(input);
      toast(s ? 'Stream updated.' : 'Stream scheduled.');
      props.onSaved();
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open wide title={s ? 'Edit stream' : 'Schedule a live stream'} onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="submit" form="stream-form" class="btn-primary" disabled={busy()}>{busy() ? 'Saving…' : s ? 'Save changes' : 'Schedule'}</button></>}>
      <form id="stream-form" novalidate class="space-y-3" onSubmit={save}>
        <Show when={error()}><ErrorBox message={error()} /></Show>
        <Field label="Title" error={errors().title}><input ref={title} class="field" defaultValue={s?.title ?? ''} maxlength="80" aria-invalid={errors().title ? 'true' : undefined} /></Field>
        <UserPicker label="Host" value={host()} onChange={(u) => setHost(u)} error={errors().hostId} />
        <Show when={!live} fallback={<p class="text-xs text-ink-500">This stream is live, so its start time can't change.</p>}>
          <Field label="Starts at" error={errors().startedAt} hint="Your local time">
            <input ref={start} type="datetime-local" class="field" min={localInput(new Date())} defaultValue={s ? localInput(new Date(s.startedAt)) : localInput(new Date(Date.now() + 864e5))} aria-invalid={errors().startedAt ? 'true' : undefined} />
          </Field>
        </Show>
        <Show when={!s}><ImagePicker value={image()} onChange={setImage} label="Thumbnail" /></Show>
      </form>
    </Modal>
  );
}
