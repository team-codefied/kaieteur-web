import { createSignal, For, Show } from 'solid-js';
import Clock from '@lucide/solid/icons/clock';
import CircleCheck from '@lucide/solid/icons/circle-check';
import TriangleAlert from '@lucide/solid/icons/triangle-exclamation-point';
import Ban from '@lucide/solid/icons/ban';
import Trash from '@lucide/solid/icons/trash';
import ArrowUpRight from '@lucide/solid/icons/arrow-up-right';
import Search from '@lucide/solid/icons/search';
import Bot from '@lucide/solid/icons/bot';
import X from '@lucide/solid/icons/x';
import type { AdminReport, ReportTarget } from '@kaieteur/shared';
import { api } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { ago, cap, date, dateTime, num } from '../lib/format.ts';
import { Avatar, Badge, Change, Empty, ErrorBox, Panel, Pagination, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, rowClass, td, th } from '../components/ui.tsx';
import { PageHeader } from '../components/shell.tsx';
import { mediaUrl } from '../lib/config.ts';

const TARGETS: ReportTarget[] = ['post', 'comment', 'user', 'community', 'listing', 'stream'];
type Action = 'approve' | 'remove' | 'escalate' | 'dismiss' | 'review';

const REMOVE_LABEL: Record<ReportTarget, string> = { post: 'Remove post', comment: 'Delete comment', user: 'Ban user', community: 'Archive community', listing: 'Remove listing', stream: 'End stream' };
const TARGET_LINK: Partial<Record<ReportTarget, (id: string) => string>> = { post: (id) => `/content?id=${id}`, user: (id) => `/users?id=${id}`, community: (id) => `/communities?id=${id}`, stream: () => '/streams' };

async function act(r: AdminReport, action: Action, note?: string): Promise<boolean> {
  if (action === 'remove') {
    const ok = await confirm({
      title: `${REMOVE_LABEL[r.targetType]}?`,
      body: r.targetType === 'user' ? `${r.reportedUser?.name ?? 'This user'} will be banned and signed out everywhere.` : r.targetType === 'comment' ? 'The comment is deleted permanently.' : `The ${r.targetType} is taken down and the report is resolved.`,
      confirm: REMOVE_LABEL[r.targetType],
      danger: true,
    });
    if (!ok) return false;
  }
  try {
    await api.admin.reports.act(r.id, action, note);
    toast({ approve: 'Content approved; report resolved.', remove: 'Action taken; report resolved.', escalate: 'Escalated to admins.', dismiss: 'Report dismissed.', review: 'Marked as under review.' }[action]);
    return true;
  } catch (e) {
    toast(errorMessage(e), 'error');
    return false;
  }
}

export default function Moderation() {
  const list = useList((q) => api.admin.reports.list(q), { tab: 'all', q: '', type: '', sort: 'newest' }, { preselect: true });
  const [detailKey, setDetailKey] = createSignal(0);
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [
      { id: 'all', label: 'All Reports', count: c.all }, { id: 'pending', label: 'Pending', count: c.pending }, { id: 'resolved', label: 'Resolved', count: c.resolved },
      { id: 'escalated', label: 'Escalated', count: c.escalated }, { id: 'user', label: 'User Reports', count: c.user }, { id: 'auto', label: 'Auto-Flagged', count: c.auto },
    ];
  };

  const kpi = (icon: any, label: string, k?: { value: number; change: number | null }, red?: boolean) => (
    <div class="panel flex items-center gap-3 p-4">
      <span class={`hidden size-12 shrink-0 place-items-center rounded-full sm:grid ${red ? 'bg-red-50 text-red-600' : 'bg-sand-200/80 text-forest-800'}`}>{icon}</span>
      <div>
        <p class="text-[0.82rem] text-ink-700">{label}</p>
        <p class="text-[1.55rem] font-semibold leading-tight">{num(k?.value ?? 0)}</p>
        <Change value={k?.change} invert suffix="vs last week" />
      </div>
    </div>
  );

  return (
    <>
      <PageHeader title="Moderation" crumb="Moderation" subtitle="Review reports and keep Kaieteur safe and welcoming" />
      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Show when={list.data()?.kpis} fallback={<For each={[1, 2, 3, 4]}>{() => <div class="panel h-[6.4rem] p-4"><div class="skeleton h-full" /></div>}</For>}>
          {(k) => (
            <>
              {kpi(<Clock size={22} />, 'Pending Reports', k().pending, true)}
              {kpi(<CircleCheck size={22} />, 'Resolved', k().resolved)}
              {kpi(<TriangleAlert size={22} />, 'Escalated', k().escalated, true)}
              {kpi(<Ban size={22} />, 'Banned Users', k().banned)}
            </>
          )}
        </Show>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel pad={false}>
          <div class="border-b border-line px-5 py-3"><Tabs items={tabs()} value={list.f('tab')} onChange={(t) => list.set('tab', t)} /></div>
          <div class="flex flex-wrap items-center gap-2 px-5 py-3">
            <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search reason, number or person" />
            <Select label="Content type" value={list.f('type')} onChange={(v) => list.set('type', v)} placeholder="All content" options={TARGETS.map((t) => ({ value: t, label: cap(t) }))} />
            <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }]} />
          </div>
          <div class="px-5 pb-5">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="Nothing to review" body="No reports match this view. Nice work." />}>
                  <Table minWidth={700}>
                    <thead><tr><th class={th}>Report</th><th class={th}>Content</th><th class={th}>Reason</th><th class={th}>Reported user</th><th class={th}>Status</th><th class={th}>When</th></tr></thead>
                    <tbody>
                      <For each={list.data()!.items}>
                        {(r) => (
                          <tr class={rowClass(list.selected() === r.id)} onClick={() => list.select(r.id)}>
                            <td class={`${td} whitespace-nowrap font-medium`}>{r.number}</td>
                            <td class={td}>
                              <span class="flex max-w-[16rem] items-center gap-2.5">
                                <Thumb src={r.target.image} class="size-10" />
                                <span class="min-w-0"><span class="block truncate">{r.target.title}</span><span class="text-xs text-ink-500">{cap(r.targetType)}{r.target.exists ? '' : ' · deleted'}</span></span>
                              </span>
                            </td>
                            <td class={`${td} max-w-[12rem]`}><span class="block truncate">{r.reason}</span><span class="flex items-center gap-1 text-xs text-ink-500">{r.reporter ? `by ${r.reporter.name}` : <><Bot size={12} /> Auto-flag</>}</span></td>
                            <td class={td}><span class="flex items-center gap-2 whitespace-nowrap"><Avatar src={r.reportedUser?.avatar} name={r.reportedUser?.name} size={24} />{r.reportedUser?.name ?? '—'}</span></td>
                            <td class={td}><Badge value={r.status} /></td>
                            <td class={`${td} whitespace-nowrap text-ink-700`}>{ago(r.createdAt)}</td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="reports" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select a report" body="Review the content, the person's history and take action." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <ReportDetail id={id()} onChanged={reload} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
        </Side>
      </div>
    </>
  );
}

function ReportDetail(props: { id: string; onChanged: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.reports.get(props.id));
  const [busy, setBusy] = createSignal(false);
  const [noteError, setNoteError] = createSignal('');
  let note!: HTMLTextAreaElement;

  const run = async (r: AdminReport, action: Action) => {
    setBusy(true);
    const ok = await act(r, action, note?.value.trim() || undefined);
    setBusy(false);
    if (ok) props.onChanged();
  };
  async function addNote() {
    const text = note.value.trim();
    if (!text) return setNoteError('Write a note first.');
    setNoteError('');
    try {
      await api.admin.reports.note(props.id, text);
      toast('Note added.');
      props.onChanged();
    } catch (e) {
      setNoteError(errorMessage(e));
    }
  }

  return (
    <Show when={!d.error()} fallback={<Panel><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></Panel>}>
      <Show when={d.data()} fallback={<Panel><SkeletonRows rows={6} /></Panel>}>
        {(x) => {
          const r = () => x().report;
          const open = () => r().status === 'pending' || r().status === 'under-review' || r().status === 'escalated';
          const link = () => TARGET_LINK[r().targetType]?.(r().targetId);
          return (
            <>
              <Panel>
                <div class="flex items-start justify-between">
                  <div>
                    <h2 class="font-sans text-[1.02rem] font-semibold">Report {r().number}</h2>
                    <p class="text-xs text-ink-500">{dateTime(r().createdAt)} · {r().reporter ? `by ${r().reporter!.name}` : 'auto-flagged'}</p>
                  </div>
                  <button type="button" class="grid size-7 place-items-center rounded-md hover:bg-cream-200" aria-label="Close details" onClick={props.onClose}><X size={16} /></button>
                </div>
                <div class="mt-3 flex flex-wrap gap-1.5"><Badge value={r().status} /><Badge value="t" tone="gray" label={cap(r().targetType)} /></div>
                <p class="mt-3 text-[0.82rem] text-ink-500">Reason</p>
                <p class="font-medium">{r().reason}</p>

                <div class="mt-4 rounded-xl border border-line bg-cream-50 p-3">
                  <Show when={r().target.exists} fallback={<p class="text-[0.84rem] text-ink-500">This {r().targetType} no longer exists.</p>}>
                    <Show when={r().target.image}><img src={mediaUrl(r().target.image)} alt="" class="mb-2 aspect-video w-full rounded-lg object-cover" /></Show>
                    <p class="font-medium">{r().target.title}</p>
                    <Show when={r().target.text}><p class="mt-1 line-clamp-5 whitespace-pre-line text-[0.84rem] text-ink-700">{r().target.text}</p></Show>
                    <div class="mt-2 flex items-center justify-between">
                      <Show when={r().target.status}><Badge value={r().target.status!} /></Show>
                      <Show when={link()}><a href={`#${link()}`} class="inline-flex items-center gap-1 text-xs font-semibold text-forest-700 hover:underline">Open <ArrowUpRight size={13} /></a></Show>
                    </div>
                  </Show>
                </div>

                <Show when={open()} fallback={<p class="mt-4 rounded-lg bg-cream-50 px-3 py-2 text-[0.84rem] text-ink-700">This report is {r().status === 'dismissed' ? 'dismissed' : 'resolved'}. You can still add notes.</p>}>
                  <label class="mt-4 block">
                    <span class="label">Note for the record (optional)</span>
                    <textarea ref={note} class="field min-h-16" maxlength="500" placeholder="Why you took this action" />
                  </label>
                  <div class="mt-3 grid grid-cols-2 gap-2">
                    <button type="button" class="btn-primary" disabled={busy()} onClick={() => void run(r(), 'approve')}><CircleCheck size={14} /> Approve content</button>
                    <button type="button" class="btn-danger" disabled={busy() || !r().target.exists} onClick={() => void run(r(), 'remove')}><Trash size={14} /> {REMOVE_LABEL[r().targetType]}</button>
                    <Show when={r().status !== 'escalated'}><button type="button" class="btn-outline" disabled={busy()} onClick={() => void run(r(), 'escalate')}><TriangleAlert size={14} /> Escalate</button></Show>
                    <Show when={r().status === 'pending'}><button type="button" class="btn-outline" disabled={busy()} onClick={() => void run(r(), 'review')}><Search size={14} /> Under review</button></Show>
                    <button type="button" class="btn-ghost col-span-2" disabled={busy()} onClick={() => void run(r(), 'dismiss')}>Dismiss report</button>
                  </div>
                </Show>
                <Show when={!open()}>
                  <label class="mt-4 block"><span class="label">Add a note</span><textarea ref={note} class="field min-h-16" maxlength="500" /></label>
                  <button type="button" class="btn-outline mt-2" onClick={() => void addNote()}>Add note</button>
                </Show>
                <Show when={open()}><button type="button" class="mt-2 text-xs font-medium text-forest-700 hover:underline" onClick={() => void addNote()}>Save the note without acting</button></Show>
                <Show when={noteError()}><p class="field-error">{noteError()}</p></Show>
              </Panel>

              <Show when={x().history}>
                {(h) => (
                  <Panel title="Reported user">
                    <a href={`#/users?id=${h().user.id}`} class="flex items-center gap-3 hover:underline">
                      <Avatar src={h().user.avatar} name={h().user.name} size={42} />
                      <span><span class="block font-medium">{h().user.name}</span><span class="block text-xs text-ink-500">@{h().user.username} · joined {date(h().user.joinedAt)}</span></span>
                    </a>
                    <div class="mt-2 flex gap-1.5"><Badge value={h().user.role} /><Badge value={h().user.status} /></div>
                    <div class="mt-3 grid grid-cols-4 divide-x divide-line rounded-xl border border-line text-center text-[0.76rem]">
                      <div class="py-2"><p class="font-semibold">{num(h().posts)}</p><p class="text-ink-500">Posts</p></div>
                      <div class="py-2"><p class="font-semibold">{num(h().followers)}</p><p class="text-ink-500">Followers</p></div>
                      <div class="py-2"><p class="font-semibold">{num(h().following)}</p><p class="text-ink-500">Following</p></div>
                      <div class="py-2"><p class={`font-semibold ${h().previousReports ? 'text-red-600' : ''}`}>{h().previousReports}</p><p class="text-ink-500">Past reports</p></div>
                    </div>
                  </Panel>
                )}
              </Show>

              <Panel title="Moderation log">
                <Show when={r().notes.length} fallback={<p class="text-[0.84rem] text-ink-500">No actions yet.</p>}>
                  <ol class="space-y-2.5 border-l-2 border-line pl-4">
                    <For each={r().notes}>{(n) => <li class="relative text-[0.84rem]"><span class="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-forest-600" />{n}</li>}</For>
                  </ol>
                </Show>
              </Panel>
            </>
          );
        }}
      </Show>
    </Show>
  );
}
