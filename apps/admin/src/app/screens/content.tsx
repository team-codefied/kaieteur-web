import { createSignal, For, Show } from 'solid-js';
import Plus from '@lucide/solid/icons/plus';
import FileText from '@lucide/solid/icons/file-text';
import CircleCheck from '@lucide/solid/icons/circle-check';
import Clock from '@lucide/solid/icons/clock';
import Flag from '@lucide/solid/icons/flag';
import Trash from '@lucide/solid/icons/trash';
import Heart from '@lucide/solid/icons/heart';
import MessageCircle from '@lucide/solid/icons/message-circle';
import Eye from '@lucide/solid/icons/eye';
import EyeOff from '@lucide/solid/icons/eye-off';
import Download from '@lucide/solid/icons/download';
import Pencil from '@lucide/solid/icons/pencil';
import X from '@lucide/solid/icons/x';
import Funnel from '@lucide/solid/icons/funnel';
import ImageIcon from '@lucide/solid/icons/image';
import Video from '@lucide/solid/icons/video';
import Radio from '@lucide/solid/icons/radio';
import LinkIcon from '@lucide/solid/icons/link';
import ClockIcon from '@lucide/solid/icons/clock-3';
import { validatePost, type AdminPost, type PostStatus } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList, useSelection } from '../lib/list.ts';
import { errorMessage, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { atLeast, here, setQuery } from '../lib/router.ts';
import { ago, cap, date, dateTime, num, short, time } from '../lib/format.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { Avatar, Badge, DateRange, Empty, ErrorBox, Kpi, KpiSkeleton, Modal, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, rowClass, td, th } from '../components/ui.tsx';
import { PageHeader } from '../components/shell.tsx';
import { mediaUrl } from '../lib/config.ts';

const TYPES = [{ value: 'text', label: 'Text' }, { value: 'image', label: 'Image' }, { value: 'video', label: 'Video' }, { value: 'live', label: 'Live' }, { value: 'link', label: 'Link' }];

/** Applies a status change with the right confirmation and message. */
export async function setPostStatus(p: Pick<AdminPost, 'id'>, status: PostStatus): Promise<boolean> {
  if (status === 'removed' && !(await confirm({ title: 'Remove this post?', body: 'It disappears from the app and the author is told it didn\'t meet the Community Guidelines. You can restore it later.', confirm: 'Remove post', danger: true }))) return false;
  try {
    await api.admin.posts.update(p.id, { status });
    toast({ published: 'Post published.', hidden: 'Post hidden from the feed.', removed: 'Post removed.', flagged: 'Post flagged for review.', pending: 'Post moved to pending.' }[status]);
    return true;
  } catch (e) {
    toast(errorMessage(e), 'error');
    return false;
  }
}

export async function deletePost(p: Pick<AdminPost, 'id'>): Promise<boolean> {
  if (!(await confirm({ title: 'Delete this post permanently?', body: 'The post, its comments and likes are deleted. This can\'t be undone. To keep a record, remove it instead.', confirm: 'Delete permanently', danger: true }))) return false;
  try {
    await api.admin.posts.remove(p.id);
    toast('Post deleted.');
    return true;
  } catch (e) {
    toast(errorMessage(e), 'error');
    return false;
  }
}

const KIND = {
  text: { label: 'Text', icon: FileText, tone: 'bg-sky-50 text-sky-600' },
  image: { label: 'Image', icon: ImageIcon, tone: 'bg-emerald-50 text-emerald-700' },
  video: { label: 'Video', icon: Video, tone: 'bg-red-50 text-red-600' },
  live: { label: 'Live Stream', icon: Radio, tone: 'bg-rose-50 text-rose-600' },
  link: { label: 'Link', icon: LinkIcon, tone: 'bg-violet-50 text-violet-600' },
} as const;

const snippet = (p: AdminPost) => p.text.trim() || (p.media.length ? `${p.media.length} photo${p.media.length === 1 ? '' : 's'}` : 'Empty post');

export default function Content() {
  const list = useList((q) => api.admin.posts.list(q), { status: '', type: '', community: '', q: '', from: '', to: '', sort: 'newest' }, { preselect: true });
  const sel = useSelection();
  const [detailKey, setDetailKey] = createSignal(0);
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };
  const isAdmin = () => atLeast(me()?.role, 'admin');
  const [creating, setCreating] = createSignal(false);
  const [filtersOpen, setFiltersOpen] = createSignal(true);
  onMount(() => { if (here().query.get('new')) { setCreating(true); setQuery('new', null); } });

  const tabs = () => [
    { id: '', label: 'All Content' }, { id: 'text', label: 'Text Posts' }, { id: 'image', label: 'Images' },
    { id: 'video', label: 'Videos' }, { id: 'live', label: 'Live Streams' }, { id: 'link', label: 'Shared Links' },
  ];

  async function bulk(status: PostStatus) {
    const ids = [...sel.ids()];
    if (status === 'removed' && !(await confirm({ title: `Remove ${ids.length} post${ids.length === 1 ? '' : 's'}?`, body: 'Each author is told their post didn\'t meet the Community Guidelines.', confirm: 'Remove posts', danger: true }))) return;
    let ok = 0;
    for (const id of ids) {
      try { await api.admin.posts.update(id, { status }); ok++; } catch { /* counted below */ }
    }
    sel.clear();
    toast(`${ok} of ${ids.length} post${ids.length === 1 ? '' : 's'} ${status === 'published' ? 'published' : status}.`, ok === ids.length ? 'ok' : 'error');
    reload();
  }

  async function exportCsv() {
    try {
      const rows = await fetchAll((page) => api.admin.posts.list({ ...list.filters(), page, pageSize: 100 }));
      const ok = downloadCsv(`kaieteur-posts-${new Date().toISOString().slice(0, 10)}.csv`, rows.map((p) => ({ id: p.id, author: p.author.name, username: p.author.username, type: p.type, status: p.status, text: p.text, community: p.communityName ?? '', likes: p.likes, comments: p.comments, views: p.views, reports: p.reports, created: p.createdAt })));
      if (!ok) toast('There are no posts to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  const pageIds = () => (list.data()?.items ?? []).map((p) => p.id);

  return (
    <>
      <PageHeader title="Posts & Content" crumb="Posts & Content" subtitle="Manage, moderate and grow content across Kaieteur" slogan={'PEOPLE  PLACES  PURPOSE\nA STRONGER TOMORROW TOGETHER'} actions={
        <button type="button" class="btn-primary" onClick={() => setCreating(true)}><Plus size={15} /> Create Post</button>
      } />
      <Show when={creating()}><CreatePost onClose={() => setCreating(false)} onSaved={(id) => { setCreating(false); list.select(id); reload(); }} /></Show>

      <div class="relative grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <Show when={list.data()} fallback={<KpiSkeleton count={5} />}>
          {(d) => (
            <>
              <Kpi valueFirst icon={<FileText size={22} />} label="Total Posts" value={d().kpis.total.value} change={d().kpis.total.change} />
              <Kpi valueFirst icon={<CircleCheck size={22} />} label="Published" value={d().kpis.published} change={d().changes.published} />
              <Kpi valueFirst icon={<Clock size={22} />} label="Pending Review" value={d().kpis.pending} change={d().changes.pending} />
              <Kpi valueFirst icon={<Flag size={22} />} label="Flagged" value={d().kpis.flagged} change={d().changes.flagged} tone="red" />
              <Kpi valueFirst icon={<Trash size={22} />} label="Removed" value={d().kpis.removed} change={d().changes.removed} />
            </>
          )}
        </Show>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_300px] min-[1700px]:grid-cols-[minmax(0,1fr)_340px]">
        <Panel pad={false}>
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
            <Tabs items={tabs()} value={list.f('type')} onChange={(t) => list.set('type', t)} />
            <div class="flex gap-2">
              <button type="button" class="btn-outline" aria-expanded={filtersOpen() ? 'true' : 'false'} onClick={() => setFiltersOpen(!filtersOpen())}><Funnel size={15} /> Filter</button>
              <button type="button" class="btn-outline" onClick={() => void exportCsv()}><Download size={15} /> Export</button>
            </div>
          </div>
          <Show when={filtersOpen()}>
            <div class="filters flex flex-wrap items-center gap-2 px-3 py-3">
              <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search posts, captions, or users…" class="min-w-52 flex-1" />
              <Select label="Status" value={list.f('status')} onChange={(v) => list.set('status', v)} placeholder="All Statuses" options={['published', 'pending', 'flagged', 'hidden', 'removed'].map((s) => ({ value: s, label: cap(s) }))} />
              <Select label="Type" value={list.f('type')} onChange={(v) => list.set('type', v)} placeholder="All Content Types" options={TYPES} />
              <Select label="Community" value={list.f('community')} onChange={(v) => list.set('community', v)} placeholder="All Communities" options={(list.data()?.communities ?? []).map((c) => ({ value: c, label: c }))} />
              <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest First' }, { value: 'oldest', label: 'Oldest First' }, { value: 'engagement', label: 'Most Engagement' }]} />
              <DateRange from={list.f('from')} to={list.f('to')} allowEmpty onChange={(f, t) => { list.set('from', f); list.set('to', t); }} />
            </div>
          </Show>
          <Show when={sel.size()}>
            <div class="mx-5 mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-forest-100/60 px-3 py-2 text-[0.84rem]">
              <span class="font-medium">{sel.size()} selected</span>
              <button type="button" class="btn-outline btn-sm" onClick={() => void bulk('published')}><CircleCheck size={13} /> Publish</button>
              <button type="button" class="btn-outline btn-sm" onClick={() => void bulk('hidden')}><EyeOff size={13} /> Hide</button>
              <button type="button" class="btn-danger btn-sm" onClick={() => void bulk('removed')}><Trash size={13} /> Remove</button>
              <button type="button" class="btn-ghost btn-sm ml-auto" onClick={() => sel.clear()}><X size={13} /> Clear</button>
            </div>
          </Show>
          <div class="px-3 pb-4">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={52} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No posts match" body="Try another tab, type or date range." />}>
                  <Table minWidth={690}>
                    <thead>
                      <tr>
                        <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={pageIds().length > 0 && pageIds().every((id) => sel.has(id))} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                        <th class={th}>Content</th><th class={th}>Author</th><th class={th}>Type</th><th class={th}>Community</th><th class={th}>Status</th><th class={th}>Engagement</th><th class={th}>Date</th><th class={th}>Actions</th>
                      </tr>
                    </thead>
                    <tbody class="text-[0.76rem]">
                      <For each={list.data()!.items}>
                        {(p) => {
                          const k = KIND[p.type];
                          return (
                            <tr class={rowClass(list.selected() === p.id)} onClick={() => list.select(p.id)}>
                              <td class={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label="Select post" checked={sel.has(p.id)} onChange={() => sel.toggle(p.id)} /></td>
                              <td class={td}>
                                <span class="flex items-center gap-2">
                                  <span class="relative shrink-0"><Thumb src={p.media[0]} class="h-9 w-14" /><Show when={p.type === 'live'}><span class="absolute right-0.5 top-0.5 rounded bg-red-600 px-1 text-[0.55rem] font-bold text-white">LIVE</span></Show></span>
                                  <span class="block w-36 min-[1700px]:w-44">
                                    <span class="block truncate font-semibold">{p.title ?? snippet(p)}</span>
                                    <span class="block truncate text-[0.7rem] text-ink-500">{p.title ? p.text : p.communityName}</span>
                                  </span>
                                </span>
                              </td>
                              <td class={td}><span class="flex items-center gap-1.5"><Avatar src={p.author.avatar} name={p.author.name} size={24} /><span class="whitespace-nowrap">{p.author.name}</span></span></td>
                              <td class={td}><span class="flex items-center gap-1.5 whitespace-nowrap"><span class={`grid size-6 place-items-center rounded-md ${k.tone}`}><k.icon size={13} /></span>{k.label}</span></td>
                              <td class={`${td} text-ink-700`}>{p.communityName ?? '—'}</td>
                              <td class={td}><Badge value={p.status} /></td>
                              <td class={`${td} whitespace-nowrap`}>
                                <span class="inline-flex items-center gap-1"><Heart size={13} class="fill-red-600 text-red-600" /> {short(p.likes)}</span>
                                <span class="ml-2 inline-flex items-center gap-1"><MessageCircle size={13} /> {short(p.comments)}</span>
                              </td>
                              <td class={`${td} whitespace-nowrap`}>{date(p.createdAt)}<span class="block text-ink-500">{time(p.createdAt)}</span></td>
                              <td class={`${td} text-right`}>
                                <RowMenu items={[
                                  { label: 'View details', onClick: () => list.select(p.id) },
                                  { label: 'Publish', hidden: p.status === 'published', onClick: async () => (await setPostStatus(p, 'published')) && reload() },
                                  { label: 'Hide from feed', hidden: p.status === 'hidden', onClick: async () => (await setPostStatus(p, 'hidden')) && reload() },
                                  { label: 'Remove', danger: true, hidden: p.status === 'removed', onClick: async () => (await setPostStatus(p, 'removed')) && reload() },
                                  { label: 'Delete permanently', danger: true, hidden: !isAdmin(), onClick: async () => { if (await deletePost(p)) { list.select(null); reload(); } } },
                                ]} />
                              </td>
                            </tr>
                          );
                        }}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="posts" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        <Side>
          <Show when={list.selected()} fallback={
            <Panel title="Content by type">
              <Show when={list.data()?.types} fallback={<SkeletonRows rows={4} height={28} />}>
                {(t) => (
                  <ul class="space-y-2 text-[0.86rem]">
                    <For each={TYPES}>{(x) => <li><button type="button" class="flex w-full items-center justify-between rounded-lg px-2 py-1.5 hover:bg-cream-50" onClick={() => list.set('type', x.value)}><span>{x.label}</span><span class="font-semibold">{t()[x.value] ?? 0}</span></button></li>}</For>
                  </ul>
                )}
              </Show>
              <p class="mt-3 text-xs text-ink-500">Select a post to review it.</p>
            </Panel>
          }>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <PostDetail id={id()} onChanged={reload} onDeleted={() => { list.select(null); reload(); }} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
        </Side>
      </div>
    </>
  );
}

function PostDetail(props: { id: string; onChanged: () => void; onDeleted: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.posts.get(props.id));
  const [editing, setEditing] = createSignal(false);
  const act = async (status: PostStatus) => (await setPostStatus({ id: props.id }, status)) && props.onChanged();
  return (
    <Show when={!d.error()} fallback={<Panel><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></Panel>}>
      <Show when={d.data()} fallback={<Panel><SkeletonRows rows={6} /></Panel>}>
        {(x) => (
          <>
            <Panel class="!p-4">
              <div class="flex items-center justify-between">
                <h2 class="font-sans text-[1.02rem] font-semibold">Post Preview</h2>
                <RowMenu label="More about this post" items={[
                  { label: 'View author', onClick: () => { location.hash = `/users?id=${x().post.author.id}`; } },
                  { label: 'See reports', hidden: !x().post.reports, onClick: () => { location.hash = '/moderation?tab=pending'; } },
                  { label: 'Close preview', onClick: props.onClose },
                ]} />
              </div>
              <Show when={x().post.media.length}>
                <div class={`mt-2 grid gap-1.5 ${x().post.media.length > 1 ? 'grid-cols-2' : ''}`}>
                  <For each={x().post.media.slice(0, 4)}>{(m) => <img src={mediaUrl(m)} alt="" class="aspect-[5/3] w-full rounded-lg object-cover" />}</For>
                </div>
              </Show>
              <Show when={x().post.title}><p class="mt-3 text-[0.9rem] font-semibold">{x().post.title}</p></Show>
              <Show when={x().post.text}><p class="mt-1 whitespace-pre-line text-[0.82rem] leading-relaxed text-ink-700">{x().post.text}</p></Show>
              <Show when={x().post.tags.length}><p class="mt-1 text-[0.78rem] text-sky-700">{x().post.tags.map((t) => `#${t}`).join(' ')}</p></Show>
              <a href={`#/users?id=${x().post.author.id}`} class="mt-3 flex items-center gap-2.5 hover:underline">
                <Avatar src={x().post.author.avatar} name={x().post.author.name} size={34} />
                <span class="text-[0.82rem]"><span class="block font-semibold">{x().post.author.name}</span><span class="block text-xs text-ink-500">Posted on {date(x().post.createdAt)} at {time(x().post.createdAt)}</span></span>
              </a>
              <div class="mt-3 flex flex-wrap items-center gap-4 text-[0.82rem]">
                <span class="flex items-center gap-1.5" title={`${num(x().post.likes)} likes`}><Heart size={15} class="fill-red-600 text-red-600" /> {short(x().post.likes)}</span>
                <span class="flex items-center gap-1.5" title={`${num(x().post.comments)} comments`}><MessageCircle size={15} /> {short(x().post.comments)}</span>
                <span class="flex items-center gap-1.5" title={`${num(x().post.views)} views`}><Eye size={15} /> {short(x().post.views)}</span>
                <span class="ml-auto"><Badge value={x().post.status} /></span>
              </div>
              <div class="mt-3 grid grid-cols-2 gap-2">
                <button type="button" class="btn-outline" onClick={() => setEditing(true)}><Pencil size={14} /> Edit Post</button>
                <button type="button" class="btn-danger" disabled={x().post.status === 'removed'} onClick={() => void act('removed')}><Trash size={14} /> Remove Post</button>
              </div>
            </Panel>
            <Panel title="Moderation Tools" class="!p-4">
              <div class="space-y-1.5">
                <button type="button" class="tool" disabled={x().post.status === 'published'} onClick={() => void act('published')}><CircleCheck size={15} /> Approve</button>
                <button type="button" class="tool" disabled={x().post.status === 'pending'} onClick={() => void act('pending')}><ClockIcon size={15} /> Send to Review</button>
                <button type="button" class="tool" disabled={x().post.status === 'hidden'} onClick={() => void act('hidden')}><EyeOff size={15} /> Hide from Feed</button>
                <Show when={atLeast(me()?.role, 'admin')}>
                  <button type="button" class="tool tool-danger" onClick={async () => (await deletePost({ id: props.id })) && props.onDeleted()}><Trash size={15} /> Delete Post</button>
                </Show>
              </div>
            </Panel>
            <Panel title={`Comments (${x().comments.length})`}>
              <Show when={x().comments.length} fallback={<p class="text-[0.84rem] text-ink-500">No comments yet.</p>}>
                <ul class="max-h-80 space-y-3 overflow-y-auto">
                  <For each={x().comments}>
                    {(c) => (
                      <li class="flex gap-2.5">
                        <Avatar src={c.author?.avatar} name={c.author?.name} size={28} />
                        <span class="min-w-0 flex-1 rounded-xl bg-cream-50 px-3 py-2 text-[0.84rem]">
                          <span class="block text-xs font-medium">{c.author?.name ?? 'Deleted user'} <span class="font-normal text-ink-500">· {ago(c.createdAt)}</span></span>
                          {c.text}
                        </span>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </Panel>
            <Show when={editing()}>
              <EditText post={x().post} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); props.onChanged(); }} />
            </Show>
          </>
        )}
      </Show>
    </Show>
  );
}

/** Publishes a text post as the signed-in staff member, through the same endpoint the app uses. */
function CreatePost(props: { onClose: () => void; onSaved: (id: string) => void }) {
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let ta!: HTMLTextAreaElement;
  async function save() {
    const input = { text: ta.value.trim(), media: [], tags: [...ta.value.matchAll(/#([\p{L}\p{N}_]+)/gu)].map((m) => m[1]!), audience: 'public' as const };
    const invalid = Object.values(validatePost(input))[0];
    if (invalid) return setError(invalid);
    setBusy(true);
    setError('');
    try {
      const post = await api.posts.create(input);
      toast('Your post is live.');
      props.onSaved(post.id);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open title="Create post" onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="button" class="btn-primary" disabled={busy()} onClick={() => void save()}>{busy() ? 'Publishing…' : 'Publish'}</button></>}>
      <p class="mb-2 text-xs text-ink-500">Published publicly under your own name. Photos can be added from the mobile app.</p>
      <textarea ref={ta} class="field min-h-40" aria-label="Post text" placeholder="Share an update with the community…" aria-invalid={error() ? 'true' : undefined} />
      <Show when={error()}><p class="field-error">{error()}</p></Show>
    </Modal>
  );
}

function EditText(props: { post: AdminPost; onClose: () => void; onSaved: () => void }) {
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let ta!: HTMLTextAreaElement;
  async function save() {
    const text = ta.value.trim();
    if (!text && !props.post.media.length) return setError('A post without photos needs some text.');
    if (text.length > 2000) return setError('Keep it under 2,000 characters.');
    setBusy(true);
    try {
      await api.admin.posts.update(props.post.id, { text });
      toast('Post text updated.');
      props.onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open title="Edit post text" onClose={props.onClose} footer={<><button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button><button type="button" class="btn-primary" disabled={busy()} onClick={() => void save()}>{busy() ? 'Saving…' : 'Save'}</button></>}>
      <p class="mb-2 text-xs text-ink-500">Use this to remove personal details or broken links. The author isn't notified of edits.</p>
      <textarea ref={ta} class="field min-h-40" aria-invalid={error() ? 'true' : undefined}>{props.post.text}</textarea>
      <Show when={error()}><p class="field-error">{error()}</p></Show>
      <p class="mt-1 flex items-center gap-1 text-xs text-ink-500"><Eye size={12} /> Posted {date(props.post.createdAt)}</p>
    </Modal>
  );
}
