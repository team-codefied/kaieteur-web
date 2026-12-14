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
import { COMMUNITY_CATEGORIES, validateCommunity, isValid, type AdminCommunity, type Community, type CommunityInput } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { atLeast, here, setQuery } from '../lib/router.ts';
import { ago, cap, date, num } from '../lib/format.ts';
import { Avatar, Badge, Empty, ErrorBox, Field, Kpi, KpiSkeleton, Modal, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, rowClass, td, th } from '../components/ui.tsx';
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
  const list = useList((q) => api.admin.communities.list(q), { tab: 'all', q: '', category: '', privacy: '', sort: 'newest' }, { preselect: true });
  const [editing, setEditing] = createSignal<AdminCommunity | 'new' | null>(null);
  const [detailKey, setDetailKey] = createSignal(0);
  const isAdmin = () => atLeast(me()?.role, 'admin');
  onMount(() => { if (here().query.get('new') && isAdmin()) { setEditing('new'); setQuery('new', null); } });
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [
      { id: 'all', label: 'All', count: c.all }, { id: 'active', label: 'Active', count: c.active ?? 0 }, { id: 'pending', label: 'Pending', count: c.pending ?? 0 },
      { id: 'reported', label: 'Reported', count: c.reported ?? 0 }, { id: 'archived', label: 'Archived', count: c.archived ?? 0 },
    ];
  };

  return (
    <>
      <PageHeader title="Communities" crumb="Communities" subtitle="Approve, feature and look after member communities" actions={isAdmin() ? <button type="button" class="btn-primary" onClick={() => setEditing('new')}><Plus size={15} /> Create Community</button> : undefined} />

      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Show when={list.data()?.kpis} fallback={<KpiSkeleton count={4} />}>
          {(k) => (
            <>
              <Kpi icon={<UsersRound size={22} />} label="Total Communities" value={k().total.value} change={k().total.change} spark={k().total.spark} />
              <Kpi icon={<CircleCheck size={22} />} label="Active" value={k().active} />
              <Kpi icon={<Clock size={22} />} label="Pending Approval" value={k().pending} />
              <Kpi icon={<Flag size={22} />} label="Reported" value={k().reported} tone="red" />
            </>
          )}
        </Show>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel pad={false}>
          <div class="border-b border-line px-5 py-3"><Tabs items={tabs()} value={list.f('tab')} onChange={(t) => list.set('tab', t)} /></div>
          <div class="flex flex-wrap items-center gap-2 px-5 py-3">
            <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search communities" />
            <Select label="Category" value={list.f('category')} onChange={(v) => list.set('category', v)} placeholder="All categories" options={COMMUNITY_CATEGORIES.map((c) => ({ value: c, label: c }))} />
            <Select label="Privacy" value={list.f('privacy')} onChange={(v) => list.set('privacy', v)} placeholder="Any privacy" options={[{ value: 'public', label: 'Public' }, { value: 'private', label: 'Private' }]} />
            <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest first' }, { value: 'members', label: 'Most members' }, { value: 'name', label: 'Name A–Z' }, { value: 'oldest', label: 'Oldest first' }]} />
          </div>
          <div class="px-5 pb-5">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No communities match" body="Try another tab or filter." />}>
                  <Table minWidth={760}>
                    <thead><tr><th class={th}>Community</th><th class={th}>Category</th><th class={th}>Members</th><th class={th}>Posts</th><th class={th}>Privacy</th><th class={th}>Status</th><th class={th}>Created</th><th class={th}><span class="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                      <For each={list.data()!.items}>
                        {(c) => (
                          <tr class={rowClass(list.selected() === c.id)} onClick={() => list.select(c.id)}>
                            <td class={td}>
                              <span class="flex max-w-[20rem] items-center gap-3">
                                <Thumb src={c.image} class="size-11" />
                                <span class="min-w-0"><span class="flex items-center gap-1 font-medium">{c.name}<Show when={c.featured}><Star size={13} class="fill-gold-400 text-gold-500" /></Show></span><span class="block truncate text-xs text-ink-500">{c.tagline}</span></span>
                              </span>
                            </td>
                            <td class={`${td} text-ink-700`}>{c.category}</td>
                            <td class={td}>{num(c.memberCount)}<Show when={c.pendingRequests}><span class="ml-1 text-xs text-amber-700">+{c.pendingRequests} waiting</span></Show></td>
                            <td class={td}>{num(c.postCount)}</td>
                            <td class={td}><Badge value={c.privacy} /></td>
                            <td class={td}><Badge value={c.status} /><Show when={c.reports}><span class="ml-1 text-xs text-red-600">· {c.reports}</span></Show></td>
                            <td class={`${td} whitespace-nowrap text-ink-700`}>{date(c.createdAt)}</td>
                            <td class={`${td} text-right`}>
                              <RowMenu items={[
                                { label: 'View details', onClick: () => list.select(c.id) },
                                { label: 'Approve', hidden: c.status !== 'pending', onClick: () => void setStatus(c, 'active', reload) },
                                { label: c.featured ? 'Remove from featured' : 'Feature', hidden: c.status !== 'active', onClick: async () => { try { await api.admin.communities.update(c.id, { featured: !c.featured }); toast(c.featured ? 'No longer featured.' : `${c.name} is featured.`); reload(); } catch (e) { toast(errorMessage(e), 'error'); } } },
                                { label: 'Edit', onClick: () => setEditing(c) },
                                { label: 'Restore', hidden: c.status !== 'archived', onClick: () => void setStatus(c, 'active', reload) },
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

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select a community" body="See members, join requests and send announcements." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <CommunityDetail id={id()} onEdit={(c) => setEditing(c)} onChanged={reload} onDeleted={() => { list.select(null); reload(); }} onClose={() => list.select(null)} />}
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

function CommunityDetail(props: { id: string; onEdit: (c: AdminCommunity) => void; onChanged: () => void; onDeleted: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.communities.get(props.id));
  const [announcing, setAnnouncing] = createSignal(false);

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
            <Panel pad={false}>
              <div class="relative">
                <img src={mediaUrl(x().community.image)} alt="" class="h-32 w-full rounded-t-2xl object-cover" />
                <button type="button" class="absolute right-2 top-2 grid size-7 place-items-center rounded-md bg-white/90 hover:bg-white" aria-label="Close details" onClick={props.onClose}><X size={16} /></button>
              </div>
              <div class="p-5">
                <p class="flex items-center gap-1.5 text-lg font-semibold">{x().community.name}<Show when={x().community.featured}><Star size={15} class="fill-gold-400 text-gold-500" /></Show></p>
                <p class="text-[0.84rem] text-ink-700">{x().community.tagline}</p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <Badge value={x().community.status} />
                  <span class="inline-flex items-center gap-1 rounded-md bg-cream-200/70 px-2 py-0.5 text-[0.72rem]">{x().community.privacy === 'private' ? <Lock size={11} /> : <Globe size={11} />}{cap(x().community.privacy)}</span>
                  <Badge value="cat" tone="gray" label={x().community.category} />
                </div>
                <div class="mt-4 grid grid-cols-3 divide-x divide-line rounded-xl border border-line text-center text-[0.8rem]">
                  <div class="py-2"><p class="font-semibold">{num(x().stats.members)}</p><p class="text-ink-500">Members</p></div>
                  <div class="py-2"><p class="font-semibold">{num(x().stats.posts)}</p><p class="text-ink-500">Posts</p></div>
                  <div class="py-2"><p class="font-semibold">{num(x().stats.postsToday)}</p><p class="text-ink-500">Posts today</p></div>
                </div>
                <Show when={x().community.owner}>
                  {(o) => <a href={`#/users?id=${o().id}`} class="mt-3 flex items-center gap-2 text-[0.84rem] hover:underline"><Avatar src={o().avatar} name={o().name} size={24} /> Owned by {o().name}</a>}
                </Show>
                <div class="mt-4 grid grid-cols-2 gap-2">
                  <Show when={x().community.status === 'pending'}>
                    <button type="button" class="btn-primary" onClick={() => void setStatus(x().community, 'active', props.onChanged)}><Check size={14} /> Approve</button>
                  </Show>
                  <Show when={x().community.status === 'active'}>
                    <button type="button" class="btn-outline" onClick={async () => { try { await api.admin.communities.update(props.id, { featured: !x().community.featured }); toast(x().community.featured ? 'No longer featured.' : 'Community featured.'); props.onChanged(); } catch (e) { toast(errorMessage(e), 'error'); } }}>
                      <Star size={14} /> {x().community.featured ? 'Unfeature' : 'Feature'}
                    </button>
                  </Show>
                  <button type="button" class="btn-outline" onClick={() => props.onEdit(x().community)}><Pencil size={14} /> Edit</button>
                  <button type="button" class="btn-outline" onClick={() => setAnnouncing(true)}><Megaphone size={14} /> Announce</button>
                  <Show when={x().community.status === 'archived'} fallback={<button type="button" class="btn-danger" onClick={() => void setStatus(x().community, 'archived', props.onChanged)}><Archive size={14} /> Archive</button>}>
                    <button type="button" class="btn-outline" onClick={() => void setStatus(x().community, 'active', props.onChanged)}>Restore</button>
                  </Show>
                  <Show when={atLeast(me()?.role, 'admin')}>
                    <button type="button" class="btn-ghost col-span-2 text-red-600" onClick={() => void remove(x().community)}>Delete community</button>
                  </Show>
                </div>
              </div>
            </Panel>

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

            <Panel title={`Members (${x().members.length})`}>
              <ul class="max-h-72 space-y-2 overflow-y-auto">
                <For each={x().members}>
                  {(m) => (
                    <li>
                      <a href={`#/users?id=${m.id}`} class="flex items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-cream-50">
                        <Avatar src={m.avatar} name={m.name} size={30} />
                        <span class="min-w-0 flex-1 truncate text-[0.86rem]">{m.name}</span>
                        <Show when={m.role !== 'member'}><Badge value={m.role} tone="gold" /></Show>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </Panel>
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
