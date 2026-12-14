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
import { useList, useSelection } from '../lib/list.ts';
import { errorMessage, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import Flag from '@lucide/solid/icons/flag';
import ShieldAlert from '@lucide/solid/icons/shield-exclamation-point';
import UsersIcon from '@lucide/solid/icons/users';
import Funnel from '@lucide/solid/icons/funnel';
import Download from '@lucide/solid/icons/download';
import Eye from '@lucide/solid/icons/eye';
import NoteIcon from '@lucide/solid/icons/sticky-note';
import FileText from '@lucide/solid/icons/file-text';
import MessageCircle from '@lucide/solid/icons/message-circle';
import User from '@lucide/solid/icons/user';
import Bag from '@lucide/solid/icons/shopping-bag';
import Radio from '@lucide/solid/icons/radio';
import CheckIcon from '@lucide/solid/icons/check';
import { cap, date, dateTime, num, short, time } from '../lib/format.ts';
import { Avatar, Badge, Change, Empty, ErrorBox, Panel, Pagination, SearchInput, Select, Side, SkeletonRows, Table, Modal, RowMenu, Tabs, Thumb, rowClass, td, th } from '../components/ui.tsx';
import { PageHeader } from '../components/shell.tsx';
import { SITE_URL, mediaUrl } from '../lib/config.ts';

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
  const [guidelines, setGuidelines] = createSignal(false);
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  const tabs = () => [
    { id: 'all', label: 'All Reports' }, { id: 'pending', label: 'Pending' }, { id: 'resolved', label: 'Resolved' },
    { id: 'escalated', label: 'Escalated' }, { id: 'user', label: 'User Reports' }, { id: 'auto', label: 'Auto-Flagged' },
  ];
  const sel = useSelection();
  const [filtersOpen, setFiltersOpen] = createSignal(false);
  const pageIds = () => (list.data()?.items ?? []).map((r) => r.id);
  async function exportCsv() {
    try {
      const all = await fetchAll((page) => api.admin.reports.list({ ...list.filters(), page, pageSize: 100 }));
      const rows = sel.size() ? all.filter((r) => sel.has(r.id)) : all;
      if (!downloadCsv(`kaieteur-reports-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((r) => ({ number: r.number, type: r.targetType, content: r.target.title, reportedBy: r.reporter?.name ?? 'System', reportedUser: r.reportedUser?.name ?? '', reason: r.reason, status: r.status, created: r.createdAt })))) toast('There are no reports to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }
  async function bulk(action: 'approve' | 'dismiss') {
    try {
      for (const id of sel.ids()) await api.admin.reports.act(id, action);
      toast(action === 'approve' ? 'Reports resolved.' : 'Reports dismissed.');
      sel.clear();
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  const kpi = (icon: any, label: string, k: { value: number; change: number | null }, red?: boolean, invert?: boolean) => (
    <div class="panel flex items-start gap-3 p-4">
      <span class="hidden size-12 shrink-0 place-items-center rounded-full bg-sand-200/80 text-forest-800 sm:grid">{icon}</span>
      <div>
        <p class="text-[1.4rem] font-semibold leading-tight">{num(k.value)}</p>
        <p class="text-[0.82rem] text-ink-700">{label}</p>
        <div class="mt-1"><Change value={k.change} invert={invert} /></div>
        <Show when={k.change != null}><p class="text-xs text-ink-500">vs last week</p></Show>
      </div>
    </div>
  );

  return (
    <>
      <PageHeader title="Moderation" crumb="Moderation" subtitle="Keep Kaieteur safe, respectful and engaging for everyone." />

      <div class="relative grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_290px] min-[1700px]:grid-cols-[minmax(0,1fr)_330px]">
        <div class="min-w-0">
          <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Show when={list.data()?.kpis} fallback={<For each={[1, 2, 3, 4]}>{() => <div class="panel h-[6.4rem] p-4"><div class="skeleton h-full" /></div>}</For>}>
              {(k) => (
                <>
                  {kpi(<Flag size={22} />, 'Pending Review', k().pending, false, true)}
                  {kpi(<CircleCheck size={22} />, 'Resolved', k().resolved)}
                  {kpi(<ShieldAlert size={22} />, 'Escalated', k().escalated, false, true)}
                  {kpi(<UsersIcon size={22} />, 'Banned Users', k().banned, false, true)}
                </>
              )}
            </Show>
          </div>

          <Panel pad={false} class="mt-3">
            <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-3">
              <Tabs items={tabs()} value={list.f('tab')} onChange={(t) => list.set('tab', t)} />
              <div class="filters flex gap-2">
                <button type="button" class="btn-outline" aria-expanded={filtersOpen() ? 'true' : 'false'} onClick={() => setFiltersOpen(!filtersOpen())}><Funnel size={15} /> Filter</button>
                <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Sort by: Newest' }, { value: 'oldest', label: 'Sort by: Oldest' }]} />
                <button type="button" class="btn-outline" onClick={() => void exportCsv()}><Download size={15} /> Export</button>
              </div>
            </div>
            <Show when={filtersOpen()}>
              <div class="filters flex flex-wrap items-center gap-2 px-3 pb-3">
                <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search reason, number or person" class="min-w-52 flex-1" />
                <Select label="Content type" value={list.f('type')} onChange={(v) => list.set('type', v)} placeholder="All content" options={TARGETS.map((t) => ({ value: t, label: cap(t) }))} />
              </div>
            </Show>
            <Show when={sel.size()}>
              <div class="mx-3 mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-forest-100/60 px-3 py-2 text-[0.84rem]">
                <span class="font-medium">{sel.size()} selected</span>
                <button type="button" class="btn-outline btn-sm" onClick={() => void bulk('approve')}>Approve</button>
                <button type="button" class="btn-outline btn-sm" onClick={() => void bulk('dismiss')}>Dismiss</button>
                <button type="button" class="btn-ghost btn-sm ml-auto" onClick={() => sel.clear()}>Clear</button>
              </div>
            </Show>
            <div class="px-3 pb-4">
              <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
                <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                  <Show when={list.data()?.items.length} fallback={<Empty title="Nothing to review" body="No reports match this view. Nice work." />}>
                    <Table minWidth={680}>
                      <thead><tr>
                        <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={pageIds().length > 0 && pageIds().every((id) => sel.has(id))} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                        <th class={th}>Type</th><th class={th}>Content</th><th class={th}>Reported By</th><th class={th}>Reported User</th><th class={th}>Reason</th><th class={th}>Status</th><th class={th}>Date</th><th class={th}>Actions</th>
                      </tr></thead>
                      <tbody class="text-[0.75rem]">
                        <For each={list.data()!.items}>
                          {(r) => {
                            const T = TYPE[r.targetType];
                            return (
                              <tr class={rowClass(list.selected() === r.id)} onClick={() => list.select(r.id)}>
                                <td class={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${r.number}`} checked={sel.has(r.id)} onChange={() => sel.toggle(r.id)} /></td>
                                <td class={td}><span class="flex items-center gap-1.5 whitespace-nowrap"><T.icon size={14} />{T.label}</span></td>
                                <td class={td}>
                                  <span class="flex items-center gap-2">
                                    <Thumb src={r.target.image} class="size-10" />
                                    <span class="block w-32 min-[1700px]:w-44"><span class="block truncate font-semibold">{r.target.title}</span><span class="block truncate text-[0.7rem] text-ink-500">{r.target.text ?? (r.target.exists ? '' : 'Deleted')}</span></span>
                                  </span>
                                </td>
                                <td class={td}><span class="flex items-center gap-1.5"><Show when={r.reporter} fallback={<><span class="grid size-6 place-items-center rounded-full bg-cream-200"><Bot size={13} /></span>System</>}>{(u) => <><Avatar src={u().avatar} name={u().name} size={24} />{u().name}</>}</Show></span></td>
                                <td class={td}><span class="flex items-center gap-1.5"><Avatar src={r.reportedUser?.avatar} name={r.reportedUser?.name} size={24} />{r.reportedUser?.name ?? '—'}</span></td>
                                <td class={`${td} max-w-[7rem]`}>{r.reason}</td>
                                <td class={td}><Badge value={r.adminLabel ?? r.status} /></td>
                                <td class={`${td} whitespace-nowrap`}>{date(r.createdAt)}<span class="block text-ink-500">{time(r.createdAt)}</span></td>
                                <td class={`${td} text-right`} onClick={(e) => e.stopPropagation()}>
                                  <RowMenu label={`Actions for ${r.number}`} items={[
                                    { label: 'View details', onClick: () => list.select(r.id) },
                                    { label: 'Approve content', onClick: async () => (await act(r, 'approve')) && reload() },
                                    { label: REMOVE_LABEL[r.targetType], danger: true, hidden: !r.target.exists, onClick: async () => (await act(r, 'remove')) && reload() },
                                    { label: 'Escalate', hidden: r.status === 'escalated', onClick: async () => (await act(r, 'escalate')) && reload() },
                                  ]} />
                                </td>
                              </tr>
                            );
                          }}
                        </For>
                      </tbody>
                    </Table>
                    <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="reports" onPage={list.setPage} onPageSize={list.setPageSize} />
                  </Show>
                </Show>
              </Show>
            </div>
          </Panel>
        </div>

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select a report" body="Review the content, the person's history and take action." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <ReportDetail id={id()} onChanged={reload} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
          <Panel class="!p-3">
            <div class="flex items-start gap-3">
              <FileText size={22} class="shrink-0 text-forest-800" />
              <div class="flex-1">
                <p class="text-[0.85rem] font-semibold">Moderation Guidelines</p>
                <p class="text-[0.76rem] text-ink-700">Review our community guidelines and moderation policies.</p>
                <a class="btn-outline mt-2 w-full" href={`${SITE_URL}/guidelines`} onClick={(e) => { e.preventDefault(); setGuidelines(true); }}>View Guidelines</a>
              </div>
            </div>
          </Panel>
        </Side>
      </div>

      <Show when={guidelines()}>
        <Modal open title="Moderation guidelines" onClose={() => setGuidelines(false)}>
          <ul class="list-disc space-y-2 pl-5 text-[0.86rem]">
            <li>Be kind and respectful. Remove harassment, hate and threats.</li>
            <li>Remove spam, scams, fake accounts and misleading information.</li>
            <li>No explicit or violent content. Protect children and vulnerable people.</li>
            <li>Listings must be legal to sell and honestly described.</li>
            <li>Escalate anything that may put someone at risk.</li>
          </ul>
        </Modal>
      </Show>
    </>
  );
}

const TYPE: Record<ReportTarget, { label: string; icon: (p: { size: number }) => any }> = {
  post: { label: 'Post', icon: FileText }, comment: { label: 'Comment', icon: MessageCircle }, user: { label: 'User', icon: User },
  listing: { label: 'Marketplace', icon: Bag }, stream: { label: 'Live Stream', icon: Radio }, community: { label: 'Community', icon: UsersIcon },
};

function ReportDetail(props: { id: string; onChanged: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.reports.get(props.id));
  const [busy, setBusy] = createSignal(false);
  const [noteError, setNoteError] = createSignal('');
  const [noting, setNoting] = createSignal(false);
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
              <Panel class="!p-3">
                <div class="flex items-center justify-between">
                  <h2 class="font-sans text-[1.02rem] font-semibold">Report Details</h2>
                  <RowMenu label="More actions" items={[
                    { label: 'Escalate', hidden: r().status === 'escalated' || !open(), onClick: () => void run(r(), 'escalate') },
                    { label: 'Mark under review', hidden: r().status !== 'pending', onClick: () => void run(r(), 'review') },
                    { label: 'Dismiss report', hidden: !open(), onClick: () => void run(r(), 'dismiss') },
                    { label: 'Close panel', onClick: props.onClose },
                  ]} />
                </div>
                <div class="mt-2 flex gap-3">
                  <Show when={r().target.image}><img src={mediaUrl(r().target.image)} alt="" class="size-16 shrink-0 rounded-lg object-cover" /></Show>
                  <div class="min-w-0 text-[0.76rem] text-ink-700">
                    <p class="text-[0.85rem] font-semibold text-ink-900">{r().target.title}</p>
                    <p>Posted by {r().reportedUser?.name ?? 'Unknown'}</p>
                    <p>{dateTime(r().createdAt)}</p>
                  </div>
                </div>
                <Show when={r().target.text}><p class="mt-2 line-clamp-4 whitespace-pre-line text-[0.78rem] text-ink-700">{r().target.text}</p></Show>
                <Show when={!r().target.exists}><p class="mt-2 text-[0.78rem] text-ink-500">This {r().targetType} no longer exists.</p></Show>
                <dl class="mt-3 grid grid-cols-[6.5rem_1fr] gap-y-1.5 text-[0.78rem]">
                  <dt>Report ID</dt><dd>{r().number}</dd>
                  <dt>Reported by</dt><dd>{r().reporter?.name ?? 'System'}</dd>
                  <dt>Reason</dt><dd class="font-medium">{r().reason}</dd>
                  <dt>Status</dt><dd><Badge value={r().adminLabel ?? r().status} /></dd>
                </dl>
                <div class="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" class="btn-primary" disabled={busy() || !open()} onClick={() => void run(r(), 'approve')}><CheckIcon size={14} /> Approve</button>
                  <button type="button" class="btn bg-red-600 text-white hover:bg-red-700" disabled={busy() || !open() || !r().target.exists} title={REMOVE_LABEL[r().targetType]} onClick={() => void run(r(), 'remove')}><Trash size={14} /> Remove</button>
                  <Show when={link()} fallback={<button type="button" class="btn-outline" disabled><Eye size={14} /> View Post</button>}>
                    <a class="btn-outline" href={`#${link()}`}><Eye size={14} /> View {r().targetType === 'post' ? 'Post' : cap(r().targetType)}</a>
                  </Show>
                  <button type="button" class="btn-outline" aria-expanded={noting() ? 'true' : 'false'} onClick={() => setNoting(!noting())}><NoteIcon size={14} /> Add Note</button>
                </div>
                <Show when={noting()}>
                  <label class="mt-2 block"><span class="label">Note for the record</span><textarea ref={note} class="field min-h-16" maxlength="500" /></label>
                  <button type="button" class="btn-outline mt-1" onClick={() => void addNote()}>Save note</button>
                  <Show when={noteError()}><p class="field-error">{noteError()}</p></Show>
                </Show>
                <Show when={r().notes.length}>
                  <p class="mt-3 text-[0.78rem] font-semibold">Moderation log</p>
                  <ul class="mt-1 space-y-1 text-[0.76rem] text-ink-700"><For each={r().notes}>{(n) => <li>• {n}</li>}</For></ul>
                </Show>
              </Panel>

              <Show when={x().history}>
                {(h) => (
                  <Panel title="User History" class="!p-3">
                    <div class="flex items-center gap-2.5">
                      <Avatar src={h().user.avatar} name={h().user.name} size={40} />
                      <span class="min-w-0 flex-1"><span class="block truncate text-[0.85rem] font-medium">{h().user.name}</span><span class="block truncate text-xs text-ink-500">@{h().user.username}</span></span>
                      <a class="btn-outline btn-sm" href={`#/users?id=${h().user.id}`}>View Profile</a>
                    </div>
                    <div class="mt-2 grid grid-cols-3 divide-x divide-line text-center text-[0.72rem]">
                      <For each={[['Posts', h().posts], ['Followers', h().followers], ['Following', h().following]] as const}>
                        {([l, v]) => <div><p class="text-[0.95rem] font-semibold">{short(v)}</p><p class="text-ink-500">{l}</p></div>}
                      </For>
                    </div>
                    <dl class="mt-2 grid grid-cols-[1fr_auto] gap-y-1.5 text-[0.78rem]">
                      <dt>Previous Reports</dt><dd class="text-right font-semibold">{h().previousReports}</dd>
                      <dt>Account Status</dt><dd class="text-right"><Badge value={h().user.status} /></dd>
                      <dt>Member Since</dt><dd class="text-right">{date(h().user.joinedAt)}</dd>
                    </dl>
                  </Panel>
                )}
              </Show>
            </>
          );
        }}
      </Show>
    </Show>
  );
}
