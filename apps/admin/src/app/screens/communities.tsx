import { createSignal, For, Show } from 'solid-js';
import UsersRound from '@lucide/solid/icons/users-round';
import CircleCheck from '@lucide/solid/icons/circle-check';
import Clock from '@lucide/solid/icons/clock';
import Flag from '@lucide/solid/icons/flag';
import Plus from '@lucide/solid/icons/plus';
import Star from '@lucide/solid/icons/star';
import Archive from '@lucide/solid/icons/archive';
import Pencil from '@lucide/solid/icons/pencil';
import Megaphone from '@lucide/solid/icons/megaphone';
import Lock from '@lucide/solid/icons/lock';
import Globe from '@lucide/solid/icons/globe';
import X from '@lucide/solid/icons/x';
import Check from '@lucide/solid/icons/check';
import Funnel from '@lucide/solid/icons/funnel';
import Download from '@lucide/solid/icons/download';
import Send from '@lucide/solid/icons/send';
import ExternalLink from '@lucide/solid/icons/external-link';
import UsersIcon from '@lucide/solid/icons/users';
import FileText from '@lucide/solid/icons/file-text';
import Gear from '@lucide/solid/icons/settings';
import Trash from '@lucide/solid/icons/trash';
import TrendingUp from '@lucide/solid/icons/trending-up';
import Eye from '@lucide/solid/icons/eye';
import { COMMUNITY_CATEGORIES, validateCommunity, isValid, type AdminCommunity, type Community, type CommunityInput } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList, useSelection } from '../lib/list.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { SITE_URL } from '../lib/config.ts';
import { Sparkline } from '../components/charts.tsx';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { atLeast, here, setQuery } from '../lib/router.ts';
import { ago, cap, date, num, short } from '../lib/format.ts';
import { Avatar, Badge, Empty, ErrorBox, Field, Kpi, KpiSkeleton, LinkButton, Modal, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, rowClass, td, th } from '../components/ui.tsx';
import { ImagePicker } from '../components/pickers.tsx';
import { PageHeader } from '../components/shell.tsx';
import { mediaUrl } from '../lib/config.ts';

async function setStatus(c: Pick<AdminCommunity, 'id' | 'name'>, status: Community['status'], done: () => void) {
  if (status === 'archived' && !(await confirm({ title: `Archive ${c.name}?`, body: 'It will be hidden from the app. Members keep their posts and you can restore it later.', confirm: 'Archive', danger: true }))) return;
  try {
    await api.admin.communities.update(c.id, { status });
    toast({ active: `${c.name} is active.`, archived: `${c.name} was archived.`, pending: `${c.name} moved to pending.`, reported: `${c.name} marked as reported.` }[status]);
    done();
  } catch (e) {
    toast(errorMessage(e), 'error');
  }
}

export default function Communities() {
  const list = useList((q) => api.admin.communities.list(q), { tab: 'all', q: '', category: '', privacy: '', status: '', sort: 'newest' }, { preselect: true });
  const [editing, setEditing] = createSignal<AdminCommunity | 'new' | null>(null);
  const [detailKey, setDetailKey] = createSignal(0);
  const isAdmin = () => atLeast(me()?.role, 'admin');
  onMount(() => { if (here().query.get('new') && isAdmin()) { setEditing('new'); setQuery('new', null); } });
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  const tabs = () => [
    { id: 'all', label: 'All Communities' }, { id: 'active', label: 'Active' }, { id: 'pending', label: 'Pending' },
    { id: 'archived', label: 'Archived' }, { id: 'reported', label: 'Reported' },
  ];
  const sel = useSelection();
  const [filtersOpen, setFiltersOpen] = createSignal(true);
  const pageIds = () => (list.data()?.items ?? []).map((c) => c.id);
  async function exportCsv() {
    try {
      const all = await fetchAll((page) => api.admin.communities.list({ ...list.filters(), page, pageSize: 100 }));
      const rows = sel.size() ? all.filter((c) => sel.has(c.id)) : all;
      if (!downloadCsv(`kaieteur-communities-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((c) => ({ name: c.name, category: c.tag ?? c.category, privacy: c.privacy, members: c.memberCount, posts: c.postCount, status: c.status, created: c.createdAt })))) toast('There are no communities to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  return (
    <>
      <PageHeader title="Communities" crumb="Communities" subtitle="Manage, moderate and grow communities across Kaieteur" actions={isAdmin() ? <button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Create Community</button> : undefined} />

      <div class="relative grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px] min-[1700px]:grid-cols-[minmax(0,1fr)_340px]">
        <div class="min-w-0">
        <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Show when={list.data()} fallback={<KpiSkeleton count={4} />}>
            {(d) => (
              <>
                <Kpi icon={<UsersRound size={22} />} label="Total Communities" value={d().kpis.total.value} change={d().kpis.total.change} />
                <Kpi icon={<UsersRound size={22} />} label="Active Communities" value={d().kpis.active} change={d().changes.active} />
                <Kpi icon={<Clock size={22} />} label="Pending Approval" value={d().kpis.pending} change={d().changes.pending} />
                <Kpi icon={<Flag size={22} />} label="Reported Communities" value={d().kpis.reported} change={d().changes.reported} />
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
              <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search communities by name or description…" class="min-w-52 flex-1" />
              <Select label="Category" value={list.f('category')} onChange={(v) => list.set('category', v)} placeholder="All Categories" options={COMMUNITY_CATEGORIES.map((c) => ({ value: c, label: c }))} />
              <Select label="Privacy" value={list.f('privacy')} onChange={(v) => list.set('privacy', v)} placeholder="All Privacy Types" options={[{ value: 'public', label: 'Public' }, { value: 'private', label: 'Private' }]} />
              <Select label="Status" value={list.f('status')} onChange={(v) => list.set('status', v)} placeholder="All Statuses" options={['active', 'pending', 'archived', 'reported'].map((s) => ({ value: s, label: cap(s) }))} />
              <label class="flex items-center gap-1.5 text-[0.82rem] text-ink-700">Sort by
                <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest First' }, { value: 'members', label: 'Most Members' }, { value: 'name', label: 'Name A–Z' }, { value: 'oldest', label: 'Oldest First' }]} />
              </label>
            </div>
          </Show>
          <div class="px-3 pb-4">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No communities match" body="Try another tab or filter." />}>
                  <Table minWidth={660}>
                    <thead><tr>
                      <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={pageIds().length > 0 && pageIds().every((id) => sel.has(id))} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                      <th class={th}>Community</th><th class={th}>Category</th><th class={th}>Privacy</th><th class={th}>Members</th><th class={th}>Posts</th><th class={th}>Status</th><th class={th}>Created</th><th class={th}>Actions</th>
                    </tr></thead>
                    <tbody class="text-[0.76rem]">
                      <For each={list.data()!.items}>
                        {(c) => (
                          <tr class={rowClass(list.selected() === c.id)} onClick={() => list.select(c.id)}>
                            <td class={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${c.name}`} checked={sel.has(c.id)} onChange={() => sel.toggle(c.id)} /></td>
                            <td class={td}>
                              <span class="flex items-center gap-2.5">
                                <Thumb src={c.image} class="h-10 w-14" />
                                <span class="block w-40 min-[1700px]:w-52"><span class="block truncate font-semibold">{c.name}</span><span class="line-clamp-2 text-[0.7rem] leading-tight text-ink-500">{c.tagline}</span></span>
                              </span>
                            </td>
                            <td class={td}><span class={`chip chip-${(c.tag ?? 'other').split(' ')[0]!.toLowerCase()}`}>{c.tag ?? c.category}</span></td>
                            <td class={td}><span class="chip chip-privacy">{c.privacy === 'private' ? <Lock size={11} /> : <Globe size={11} />}{cap(c.privacy)}</span></td>
                            <td class={td}>{short(c.memberCount)}<Show when={c.pendingRequests}><span class="ml-1 text-amber-700">+{c.pendingRequests}</span></Show></td>
                            <td class={td}>{short(c.postCount)}</td>
                            <td class={td}><Badge value={c.status} /></td>
                            <td class={`${td} whitespace-nowrap text-ink-700`}>{date(c.createdAt)}</td>
                            <td class={`${td} text-right`}>
                              <RowMenu items={[
                                { label: 'View details', onClick: () => list.select(c.id) },
                                { label: 'Approve', hidden: c.status !== 'pending', onClick: () => void setStatus(c, 'active', reload) },
                                { label: c.featured ? 'Remove from featured' : 'Feature', hidden: c.status !== 'active', onClick: async () => { try { await api.admin.communities.update(c.id, { featured: !c.featured }); toast(c.featured ? 'No longer featured.' : `${c.name} is featured.`); reload(); } catch (e) { toast(errorMessage(e), 'error'); } } },
                                { label: 'Edit', onClick: () => setEditing(c) },
                                { label: 'Restore', hidden: c.status !== 'archived' && c.status !== 'reported', onClick: () => void setStatus(c, 'active', reload) },
                                { label: 'Archive', danger: true, hidden: c.status === 'archived', onClick: () => void setStatus(c, 'archived', reload) },
                              ]} />
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="communities" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>
        </div>
        </div>

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select a community" body="See members, join requests and send announcements." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <CommunityDetail id={id()} analytics={list.data()?.analytics} onEdit={(c) => setEditing(c)} onChanged={reload} onDeleted={() => { list.select(null); reload(); }} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
        </Side>
      </div>

      <Show when={editing()} keyed>
        {(c: AdminCommunity | 'new') => <CommunityForm community={c === 'new' ? null : c} onClose={() => setEditing(null)} onSaved={(saved) => { setEditing(null); list.select(saved.id); reload(); }} />}
      </Show>
    </>
  );
}

function CommunityDetail(props: { id: string; analytics?: { memberGrowth: number; engagement: number; reach: number } | null; onEdit: (c: AdminCommunity) => void; onChanged: () => void; onDeleted: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.communities.get(props.id));
  const [announcing, setAnnouncing] = createSignal(false);
  const [allMembers, setAllMembers] = createSignal(false);
  async function togglePrivacy(c: AdminCommunity) {
    const privacy = c.privacy === 'public' ? 'private' : 'public';
    if (!(await confirm({ title: `Make ${c.name} ${privacy}?`, body: privacy === 'private' ? 'People will have to ask to join.' : 'Anyone will be able to join.', confirm: `Make ${privacy}` }))) return;
    try {
      await api.admin.communities.update(c.id, { privacy });
      toast(`${c.name} is now ${privacy}.`);
      props.onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  async function answer(userId: string, name: string, approve: boolean) {
    try {
      await api.admin.communities.answer(props.id, userId, approve);
      toast(approve ? `${name} joined.` : `Request from ${name} declined.`);
      props.onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }
  async function remove(c: AdminCommunity) {
    if (!(await confirm({ title: `Delete ${c.name}?`, body: 'Memberships and join requests are deleted. Posts stay on members\' profiles but leave the community. This can\'t be undone.', confirm: 'Delete community', danger: true, typeToConfirm: 'DELETE' }))) return;
    try {
      await api.admin.communities.remove(c.id);
      toast(`${c.name} was deleted.`);
      props.onDeleted();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  return (
    <Show when={!d.error()} fallback={<Panel><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></Panel>}>
      <Show when={d.data()} fallback={<Panel><SkeletonRows rows={6} /></Panel>}>
        {(x) => (
          <>
            <Panel class="!p-3">
              <div class="relative">
                <img src={mediaUrl(x().community.image)} alt="" class="h-28 w-full rounded-lg object-cover" />
                <div class="absolute right-2 top-2 rounded-md bg-white/90">
                  <RowMenu label="More about this community" items={[
                    { label: x().community.featured ? 'Remove from featured' : 'Feature', hidden: x().community.status !== 'active', onClick: async () => { try { await api.admin.communities.update(props.id, { featured: !x().community.featured }); toast(x().community.featured ? 'No longer featured.' : 'Community featured.'); props.onChanged(); } catch (e) { toast(errorMessage(e), 'error'); } } },
                    { label: 'Approve', hidden: x().community.status !== 'pending', onClick: () => void setStatus(x().community, 'active', props.onChanged) },
                    { label: 'Restore', hidden: x().community.status !== 'archived', onClick: () => void setStatus(x().community, 'active', props.onChanged) },
                    { label: 'Archive', danger: true, hidden: x().community.status === 'archived', onClick: () => void setStatus(x().community, 'archived', props.onChanged) },
                    { label: 'Close panel', onClick: props.onClose },
                  ]} />
                </div>
              </div>
              <p class="mt-2 text-[1.05rem] font-semibold">{x().community.name}</p>
              <p class="flex items-center gap-1.5 text-[0.8rem] text-ink-700">{x().community.privacy === 'private' ? <Lock size={13} /> : <Globe size={13} />} {cap(x().community.privacy)} Community</p>
              <div class="mt-2 grid grid-cols-[1fr_auto] gap-2">
                <a class="btn-primary" href={`${SITE_URL}/communities`} target="_blank" rel="noopener">View Community <ExternalLink size={14} /></a>
                <button type="button" class="btn-outline" onClick={() => props.onEdit(x().community)}><Pencil size={14} /> Edit</button>
              </div>
              <p class="mt-2 text-[0.8rem] leading-relaxed text-ink-700">{x().community.description}</p>
              <div class="mt-3 grid grid-cols-3 divide-x divide-line text-[0.74rem]">
                <For each={[[UsersIcon, short(x().stats.members), 'Members'], [FileText, short(x().stats.posts), 'Posts'], [TrendingUp, num(x().stats.postsToday), 'Today']] as const}>
                  {([Icon, v, l]) => <div class="flex items-center justify-center gap-1.5"><span class="grid size-7 place-items-center rounded-full bg-sand-200/80 text-forest-800"><Icon size={14} /></span><span><b class="block text-[0.9rem]">{v}</b><span class="text-ink-500">{l}</span></span></div>}
                </For>
              </div>
            </Panel>

            <Panel title="Recent Members" class="!p-3" action={<LinkButton onClick={() => setAllMembers(true)}>View All</LinkButton>}>
              <Show when={x().members.length} fallback={<p class="text-[0.82rem] text-ink-500">No members yet.</p>}>
                <ul class="grid grid-cols-5 gap-1 text-center">
                  <For each={x().members.slice(0, 5)}>
                    {(m) => (
                      <li><a href={`#/users?id=${m.id}`} class="flex flex-col items-center gap-1 hover:underline"><Avatar src={m.avatar} name={m.name} size={34} /><span class="w-full truncate text-[0.66rem] font-medium">{m.name}</span><span class="text-[0.6rem] text-ink-500">{ago(m.joinedAt).replace('minutes', 'min')}</span></a></li>
                    )}
                  </For>
                </ul>
              </Show>
            </Panel>

            <Panel title="Quick Actions" class="!p-3">
              <div class="grid grid-cols-2 gap-1.5">
                <button type="button" class="tool" onClick={() => setAnnouncing(true)}><Send size={14} /> Send Announcement</button>
                <button type="button" class="tool" onClick={() => setAllMembers(true)}><UsersIcon size={14} /> Manage Members</button>
                <a class="tool" href="#/content"><FileText size={14} /> Moderate Posts</a>
                <button type="button" class="tool" onClick={() => props.onEdit(x().community)}><Gear size={14} /> Edit Community</button>
                <button type="button" class="tool" onClick={() => void togglePrivacy(x().community)}><Lock size={14} /> Change Privacy</button>
                <button type="button" class="tool tool-danger" disabled={!atLeast(me()?.role, 'admin')} onClick={() => void remove(x().community)}><Trash size={14} /> Delete Community</button>
              </div>
            </Panel>

            <Show when={props.analytics}>
              {(a) => (
                <Panel title="Community Analytics" class="!p-3" action={<span class="text-[0.72rem] text-ink-500">Last 30 Days</span>}>
                  <div class="grid grid-cols-3 gap-2">
                    <For each={[[UsersIcon, a().memberGrowth, 'Member Growth', [2, 3, 3, 5, 4, 6, 8, 9]], [TrendingUp, a().engagement, 'Post Engagement', [3, 4, 3, 5, 6, 5, 8, 10]], [Eye, a().reach, 'Content Reach', [2, 4, 3, 4, 6, 5, 7, 9]]] as const}>
                      {([Icon, v, l, s]) => <div><p class="flex items-center gap-1 text-[0.82rem] font-semibold text-emerald-700"><Icon size={13} /> +{v}%</p><p class="text-[0.66rem] text-ink-700">{l}</p><Sparkline values={[...s]} class="mt-1 h-7 w-full" /></div>}
                    </For>
                  </div>
                </Panel>
              )}
            </Show>

            <Show when={x().requests.length}>
              <Panel title={`Join requests (${x().requests.length})`}>
                <ul class="space-y-2">
                  <For each={x().requests}>
                    {(r) => (
                      <li class="flex items-center gap-2.5">
                        <Avatar src={r.avatar} name={r.name} size={32} />
                        <span class="min-w-0 flex-1"><span class="block truncate text-[0.86rem] font-medium">{r.name}</span><span class="text-xs text-ink-500">asked {ago(r.requestedAt)}</span></span>
                        <button type="button" class="grid size-8 place-items-center rounded-lg bg-forest-800 text-white hover:bg-forest-700" aria-label={`Approve ${r.name}`} onClick={() => void answer(r.id, r.name, true)}><Check size={15} /></button>
                        <button type="button" class="grid size-8 place-items-center rounded-lg border border-line hover:bg-cream-50" aria-label={`Decline ${r.name}`} onClick={() => void answer(r.id, r.name, false)}><X size={15} /></button>
                      </li>
                    )}
                  </For>
                </ul>
              </Panel>
            </Show>

            <Show when={allMembers()}>
              <Modal open title={`Members of ${x().community.name}`} onClose={() => setAllMembers(false)}>
                <Show when={x().members.length} fallback={<p class="text-[0.84rem] text-ink-500">No members yet.</p>}>
                  <ul class="space-y-2">
                    <For each={x().members}>
                      {(m) => (
                        <li><a href={`#/users?id=${m.id}`} class="flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-cream-50"><Avatar src={m.avatar} name={m.name} size={30} /><span class="min-w-0 flex-1 truncate text-[0.86rem]">{m.name}</span><span class="text-xs text-ink-500">joined {ago(m.joinedAt)}</span><Show when={m.role !== 'member'}><Badge value={m.role} tone="gold" /></Show></a></li>
                      )}
                    </For>
                  </ul>
                </Show>
                <p class="mt-3 text-xs text-ink-500">Showing the {x().members.length} most recent of {num(x().stats.members)} members.</p>
              </Modal>
            </Show>
            <Show when={announcing()}>
              <Announce id={props.id} name={x().community.name} members={x().stats.members} onClose={() => setAnnouncing(false)} />
            </Show>
          </>
        )}
      </Show>
    </Show>
  );
}

function Announce(props: { id: string; name: string; members: number; onClose: () => void }) {
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [len, setLen] = createSignal(0);
  let ta!: HTMLTextAreaElement;
  async function send() {
    const text = ta.value.trim();
    if (text.length < 5) return setError('Write an announcement (at least 5 characters).');
    setBusy(true);
    try {
      const r = await api.admin.communities.announce(props.id, text);
      toast(`Announcement sent to ${r.sent} member${r.sent === 1 ? '' : 's'}.`);
      props.onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open title={`Announce to ${props.name}`} onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="button" class="btn-primary" disabled={busy()} onClick={() => void send()}><Megaphone size={14} /> {busy() ? 'Sending…' : 'Send announcement'}</button></>}>
      <p class="mb-2 text-[0.84rem] text-ink-700">Members get this as an in-app notification. No email or push is sent in the beta.</p>
      <textarea ref={ta} class="field min-h-28" maxlength="280" aria-invalid={error() ? 'true' : undefined} onInput={(e) => setLen(e.currentTarget.value.length)} />
      <div class="mt-1 flex justify-between text-xs"><span class="field-error">{error()}</span><span class="text-ink-500">{len()}/280</span></div>
    </Modal>
  );
}

function CommunityForm(props: { community: AdminCommunity | null; onClose: () => void; onSaved: (c: AdminCommunity) => void }) {
  const c = props.community;
  const [image, setImage] = createSignal(c?.image ?? '/media/hero-communities.webp');
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let form!: HTMLFormElement;

  async function save(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    const input: CommunityInput = { name: s('name'), tagline: s('tagline'), description: s('description'), category: s('category'), privacy: s('privacy'), image: image() };
    const v = validateCommunity(input);
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setError('');
    try {
      const saved = c ? await api.admin.communities.update(c.id, input) : await api.admin.communities.create(input);
      toast(c ? 'Community updated.' : `${saved.name} was created.`);
      props.onSaved(saved);
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open wide title={c ? `Edit ${c.name}` : 'Create a community'} onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="submit" form="community-form" class="btn-primary" disabled={busy()}>{busy() ? 'Saving…' : c ? 'Save changes' : 'Create'}</button></>}>
      <form id="community-form" ref={form} novalidate class="grid gap-3 sm:grid-cols-2" onSubmit={save}>
        <Show when={error()}><div class="sm:col-span-2"><ErrorBox message={error()} /></div></Show>
        <Field label="Name" error={errors().name}><input name="name" class="field" defaultValue={c?.name ?? ''} maxlength="60" aria-invalid={errors().name ? 'true' : undefined} /></Field>
        <Field label="Category" error={errors().category}>
          <select name="category" class="field" value={c?.category ?? ''}>
            <option value="">Choose a category</option>
            <For each={COMMUNITY_CATEGORIES}>{(x) => <option value={x}>{x}</option>}</For>
          </select>
        </Field>
        <Field label="Tagline" error={errors().tagline} class="sm:col-span-2"><input name="tagline" class="field" defaultValue={c?.tagline ?? ''} maxlength="100" aria-invalid={errors().tagline ? 'true' : undefined} /></Field>
        <Field label="Description" error={errors().description} class="sm:col-span-2"><textarea name="description" class="field min-h-24" aria-invalid={errors().description ? 'true' : undefined}>{c?.description ?? ''}</textarea></Field>
        <Field label="Privacy" error={errors().privacy}>
          <select name="privacy" class="field" value={c?.privacy ?? 'public'}><option value="public">Public: anyone can join</option><option value="private">Private: members must be approved</option></select>
        </Field>
        <div class="sm:col-span-2"><ImagePicker value={image()} onChange={setImage} /></div>
      </form>
    </Modal>
  );
}
