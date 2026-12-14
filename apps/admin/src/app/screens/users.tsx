import { createSignal, For, Show } from 'solid-js';
import UsersIcon from '@lucide/solid/icons/users';
import UserCheck from '@lucide/solid/icons/user-check';
import UserPlus from '@lucide/solid/icons/user-plus';
import UserX from '@lucide/solid/icons/user-x';
import Flag from '@lucide/solid/icons/flag';
import Ban from '@lucide/solid/icons/ban';
import Download from '@lucide/solid/icons/download';
import Mail from '@lucide/solid/icons/mail';
import Phone from '@lucide/solid/icons/phone';
import MapPin from '@lucide/solid/icons/map-pin';
import BadgeCheck from '@lucide/solid/icons/badge-check';
import Pencil from '@lucide/solid/icons/pencil';
import X from '@lucide/solid/icons/x';
import Clock from '@lucide/solid/icons/clock';
import Funnel from '@lucide/solid/icons/funnel';
import User from '@lucide/solid/icons/user';
import AtSign from '@lucide/solid/icons/at-sign';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Globe from '@lucide/solid/icons/globe';
import Send from '@lucide/solid/icons/send';
import ShieldCheck from '@lucide/solid/icons/shield-check';
import { validateAdminUser, isValid, type AdminUser, type AdminUserInput, type Role } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList, useSelection } from '../lib/list.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { here, setQuery } from '../lib/router.ts';
import { ago, cap, date, num, place } from '../lib/format.ts';
import { downloadCsv, fetchAll } from '../lib/csv.ts';
import { Avatar, Badge, Empty, ErrorBox, Field, Kpi, KpiSkeleton, Modal, Pagination, Panel, RowMenu, SearchInput, Select, Side, SkeletonRows, Table, Tabs, Thumb, onMount, rowClass, td, th } from '../components/ui.tsx';
import { PageHeader } from '../components/shell.tsx';
import { ActivityList } from './overview.tsx';

const ROLES: { value: Role; label: string }[] = [
  { value: 'member', label: 'User' }, { value: 'creator', label: 'Creator' }, { value: 'moderator', label: 'Moderator' }, { value: 'admin', label: 'Admin' }, { value: 'owner', label: 'Owner' },
];
const STATUSES = ['active', 'pending', 'inactive', 'banned'] as const;

const toRow = (u: AdminUser) => ({ id: u.id, name: u.name, username: u.username, email: u.email, role: u.role, status: u.status, country: u.country, location: u.location, verified: u.verified, followers: u.followers, posts: u.postsCount, reports: u.reportsAgainst, joined: u.joinedAt, lastActive: u.lastActiveAt });

/** Who the signed-in admin may give a role to (mirrors the API's checkRoleChange). */
const assignable = () => ROLES.filter((r) => me()?.role === 'owner' || (r.value !== 'admin' && r.value !== 'owner'));

export default function Users() {
  const list = useList((q) => api.admin.users.list(q), { tab: 'all', q: '', role: '', status: '', country: '', sort: 'newest' }, { preselect: true });
  const sel = useSelection();
  const [editing, setEditing] = createSignal<AdminUser | 'new' | null>(null);
  const [filtersOpen, setFiltersOpen] = createSignal(true);
  onMount(() => { if (here().query.get('new')) { setEditing('new'); setQuery('new', null); } });

  const [detailKey, setDetailKey] = createSignal(0);
  /** Refreshes the table quietly and re-mounts the detail panel. */
  const reload = () => {
    void list.reload(true);
    setDetailKey((n) => n + 1);
  };

  async function exportCsv(onlySelected: boolean) {
    try {
      const rows = onlySelected
        ? (list.data()?.items ?? []).filter((u) => sel.has(u.id))
        : await fetchAll((page) => api.admin.users.list({ ...list.filters(), page, pageSize: 100 }));
      if (!downloadCsv(`kaieteur-users-${new Date().toISOString().slice(0, 10)}.csv`, rows.map(toRow))) toast('There are no users to export.', 'info');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  async function bulkBan() {
    const ids = [...sel.ids()];
    if (!(await confirm({ title: `Ban ${ids.length} user${ids.length === 1 ? '' : 's'}?`, body: 'They will be signed out and won\'t be able to sign in until unbanned.', confirm: 'Ban users', danger: true }))) return;
    let ok = 0;
    const failed: string[] = [];
    for (const id of ids) {
      try { await api.admin.users.ban(id, true); ok++; } catch (e) { failed.push(errorMessage(e)); }
    }
    sel.clear();
    toast(`${ok} user${ok === 1 ? '' : 's'} banned${failed.length ? `; ${failed.length} skipped (${failed[0]})` : ''}.`, failed.length ? 'error' : 'ok');
    reload();
  }

  const tabs = () => [
    { id: 'all', label: 'All Users' }, { id: 'active', label: 'Active' }, { id: 'inactive', label: 'Inactive' },
    { id: 'pending', label: 'Pending Verification' }, { id: 'reported', label: 'Reported' }, { id: 'banned', label: 'Banned' },
  ];
  const pageIds = () => (list.data()?.items ?? []).map((u) => u.id);
  const allChecked = () => pageIds().length > 0 && pageIds().every((id) => sel.has(id));

  return (
    <>
      <PageHeader title="Users" crumb="Users" subtitle="Manage and grow the Kaieteur community" slogan={'A GLOBAL COMMUNITY\nFOR A BRIGHTER TOMORROW'} actions={
        <button type="button" class="btn-primary" onClick={() => setEditing('new')}><UserPlus size={15} /> Add New User</button>
      } />

      <div class="relative grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Show when={list.data()} fallback={<KpiSkeleton count={6} />}>
          {(d) => (
            <>
              <Kpi icon={<UsersIcon size={22} />} label="Total Users" value={d().kpis.total.value} change={d().kpis.total.change} />
              <Kpi icon={<UserCheck size={22} />} label="Active Users" value={d().kpis.active} change={d().changes.active} />
              <Kpi icon={<UserPlus size={22} />} label="New Users" value={d().kpis.newUsers} change={d().changes.newUsers} />
              <Kpi icon={<Clock size={22} />} label="Inactive Users" value={d().kpis.inactive} change={d().changes.inactive} />
              <Kpi icon={<Flag size={22} />} label="Reported Users" value={d().kpis.reported} change={d().changes.reported} />
              <Kpi icon={<ShieldCheck size={22} />} label="Banned Users" value={d().kpis.banned} change={d().changes.banned} invert />
            </>
          )}
        </Show>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Panel pad={false}>
          <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
            <Tabs items={tabs()} value={list.f('tab')} onChange={(t) => list.set('tab', t)} />
            <div class="flex gap-2">
              <button type="button" class="btn-outline" onClick={() => void exportCsv(false)}><Download size={15} /> Export</button>
              <button type="button" class="btn-outline" aria-expanded={filtersOpen() ? 'true' : 'false'} onClick={() => setFiltersOpen(!filtersOpen())}><Funnel size={15} /> Filter</button>
            </div>
          </div>
          <Show when={filtersOpen()}>
            <div class="filters flex flex-wrap items-center gap-2 px-3 py-3">
              <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search users by name, email or username…" class="min-w-52 flex-1" />
              <Select label="Role" value={list.f('role')} onChange={(v) => list.set('role', v)} placeholder="All Roles" options={ROLES} />
              <Select label="Status" value={list.f('status')} onChange={(v) => list.set('status', v)} placeholder="All Statuses" options={STATUSES.map((s) => ({ value: s, label: cap(s) }))} />
              <Select label="Country" value={list.f('country')} onChange={(v) => list.set('country', v)} placeholder="All Countries" options={(list.data()?.countries ?? []).map((c) => ({ value: c, label: c }))} />
              <label class="flex items-center gap-1.5 text-[0.82rem] text-ink-700">Sort by
                <Select label="Sort" value={list.f('sort')} onChange={(v) => list.set('sort', v)} options={[{ value: 'newest', label: 'Newest First' }, { value: 'oldest', label: 'Oldest First' }, { value: 'active', label: 'Recently Active' }, { value: 'name', label: 'Name A–Z' }]} />
              </label>
            </div>
          </Show>
          <Show when={sel.size()}>
            <div class="mx-5 mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-forest-100/60 px-3 py-2 text-[0.84rem]">
              <span class="font-medium">{sel.size()} selected</span>
              <button type="button" class="btn-outline btn-sm" onClick={() => void exportCsv(true)}><Download size={13} /> Export selected</button>
              <button type="button" class="btn-danger btn-sm" onClick={() => void bulkBan()}><Ban size={13} /> Ban selected</button>
              <button type="button" class="btn-ghost btn-sm ml-auto" onClick={() => sel.clear()}><X size={13} /> Clear</button>
            </div>
          </Show>
          <div class="px-3 pb-4">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No users match" body="Try a different tab, search or filter." />}>
                  <Table minWidth={680}>
                    <thead>
                      <tr>
                        <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={allChecked()} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                        <th class={th}>User</th><th class={th}>Username</th><th class={th}>Email</th><th class={th}>Role</th><th class={th}>Status</th><th class={th}>Joined</th><th class={th}>Last Active</th><th class={th}>Actions</th>
                      </tr>
                    </thead>
                    <tbody class="text-[0.78rem]">
                      <For each={list.data()!.items}>
                        {(u) => (
                          <tr class={rowClass(list.selected() === u.id)} onClick={() => list.select(u.id)}>
                            <td class={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${u.name}`} checked={sel.has(u.id)} onChange={() => sel.toggle(u.id)} /></td>
                            <td class={td}>
                              <span class="flex items-center gap-2">
                                <Avatar src={u.avatar} name={u.name} size={32} />
                                <span class="min-w-0 leading-tight"><span class="block whitespace-nowrap font-medium">{u.name}</span><span class="block text-[0.72rem] text-ink-500">{u.country || '—'}</span></span>
                              </span>
                            </td>
                            <td class={`${td} text-ink-700`}>{u.username}</td>
                            <td class={`${td} text-ink-700`}><span class="block max-w-[11rem] truncate" title={u.email}>{u.email}</span></td>
                            <td class={td}><Badge value={u.role} /></td>
                            <td class={td}><Badge value={u.status} /></td>
                            <td class={`${td} whitespace-nowrap`}>{date(u.joinedAt)}</td>
                            <td class={`${td} whitespace-nowrap text-ink-700`}>{ago(u.lastActiveAt)}</td>
                            <td class={`${td} text-right`}>
                              <RowMenu label={`Actions for ${u.name}`} items={[
                                { label: 'View details', onClick: () => list.select(u.id) },
                                { label: 'Edit user', onClick: () => setEditing(u) },
                                { label: u.status === 'banned' ? 'Unban user' : 'Ban user', danger: u.status !== 'banned', hidden: u.id === me()?.id, onClick: () => void banToggle(u, reload) },
                              ]} />
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="users" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        <Side>
          <Show when={list.selected()} fallback={<Panel><Empty title="Select a user" body="Choose someone in the table to see their profile, activity and reports." /></Panel>}>
            {(id) => (
              <Show when={`${id()}:${detailKey()}`} keyed>
                {(_k: string) => <UserDetail id={id()} onEdit={(u) => setEditing(u)} onChanged={reload} onClose={() => list.select(null)} />}
              </Show>
            )}
          </Show>
        </Side>
      </div>

      <Show when={editing()} keyed>
        {(u: AdminUser | 'new') => <UserForm user={u === 'new' ? null : u} onClose={() => setEditing(null)} onSaved={(saved) => { setEditing(null); list.select(saved.id); reload(); }} />}
      </Show>
    </>
  );
}

async function banToggle(u: AdminUser, done: () => void) {
  const banning = u.status !== 'banned';
  if (banning && !(await confirm({ title: `Ban ${u.name}?`, body: `${u.name} will be signed out everywhere and won't be able to sign in until you unban them.`, confirm: 'Ban user', danger: true }))) return;
  try {
    await api.admin.users.ban(u.id, banning);
    toast(banning ? `${u.name} was banned.` : `${u.name} was unbanned.`);
    done();
  } catch (e) {
    toast(errorMessage(e), 'error');
  }
}

const DETAIL_TABS = [{ id: 'overview', label: 'Overview' }, { id: 'activity', label: 'Activity' }, { id: 'content', label: 'Content' }, { id: 'reports', label: 'Reports' }];

function UserDetail(props: { id: string; onEdit: (u: AdminUser) => void; onChanged: () => void; onClose: () => void }) {
  const d = useData(() => api.admin.users.get(props.id));
  const [tab, setTab] = createSignal('overview');
  const [profile, setProfile] = createSignal(false);
  async function verify(u: AdminUser) {
    try {
      await api.admin.users.update(u.id, { verified: !u.verified });
      toast(u.verified ? 'Verification removed.' : `${u.name} is now verified.`);
      props.onChanged();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }
  const rows = (u: AdminUser) => [
    [User, 'Full Name', u.name], [AtSign, 'Username', u.username], [Mail, 'Email', u.email], [Phone, 'Phone', u.phone || '—'],
    [MapPin, 'Location', place(u.location, u.country)], [CalendarDays, 'Joined', date(u.joinedAt)], [Clock, 'Last Active', ago(u.lastActiveAt)],
    [UsersIcon, 'Role', ROLES.find((r) => r.value === u.role)?.label ?? u.role], [Globe, 'Language', u.language],
  ] as const;
  return (
    <Show when={!d.error()} fallback={<Panel><ErrorBox message={d.error()!} onRetry={() => d.reload()} /></Panel>}>
      <Show when={d.data()} fallback={<Panel><SkeletonRows rows={6} /></Panel>}>
        {(x) => (
          <Panel class="!p-4">
            <div class="flex items-start gap-3">
              <Avatar src={x().user.avatar} name={x().user.name} size={72} />
              <div class="min-w-0 flex-1">
                <p class="flex items-center gap-1 text-[1.05rem] font-semibold">{x().user.name}<Show when={x().user.verified}><BadgeCheck size={16} class="text-sky-600" /></Show></p>
                <p class="text-[0.82rem] text-ink-500">@{x().user.username}</p>
                <div class="mt-1.5"><Badge value={x().user.status} /></div>
              </div>
              <RowMenu label={`More for ${x().user.name}`} items={[
                { label: x().user.verified ? 'Remove verification' : 'Verify user', onClick: () => void verify(x().user) },
                { label: 'Close panel', onClick: props.onClose },
              ]} />
            </div>

            <div class="detail-tabs mt-3 grid grid-cols-4" role="tablist">
              <For each={DETAIL_TABS}>{(t) => <button type="button" role="tab" aria-selected={tab() === t.id ? 'true' : 'false'} onClick={() => setTab(t.id)}>{t.label}</button>}</For>
            </div>

            <Show when={tab() === 'overview'}>
              <dl class="divide-y divide-line/70 text-[0.82rem]">
                <For each={rows(x().user)}>
                  {([Icon, label, value]) => (
                    <div class="flex items-center gap-3 py-2">
                      <Icon size={16} class="shrink-0 text-ink-900" />
                      <dt class="w-20 shrink-0 text-ink-500">{label}</dt>
                      <dd class="min-w-0 flex-1 break-words">{value}</dd>
                    </div>
                  )}
                </For>
              </dl>
            </Show>
            <Show when={tab() === 'activity'}><div class="pt-1"><ActivityList items={x().activity.slice(0, 8)} /></div></Show>
            <Show when={tab() === 'content'}>
              <div class="mt-3 grid grid-cols-4 divide-x divide-line rounded-xl border border-line text-center">
                <For each={[['Posts', x().stats.posts], ['Comments', x().stats.comments], ['Followers', x().stats.followers], ['Following', x().stats.following]] as const}>
                  {([l, v]) => <div class="py-2"><p class="font-semibold">{num(v)}</p><p class="text-[0.68rem] text-ink-500">{l}</p></div>}
                </For>
              </div>
              <Show when={x().posts.length} fallback={<p class="py-6 text-center text-[0.82rem] text-ink-500">No posts yet.</p>}>
                <ul class="mt-2 divide-y divide-line/70">
                  <For each={x().posts}>{(p) => <li><a href={`#/content?id=${p.id}`} class="flex items-center gap-2.5 py-2 hover:bg-cream-50"><Thumb src={p.media[0]} class="size-10" /><span class="line-clamp-2 flex-1 text-[0.8rem]">{p.title ?? p.text}</span><Badge value={p.status} /></a></li>}</For>
                </ul>
              </Show>
            </Show>
            <Show when={tab() === 'reports'}>
              <Show when={x().reports.length} fallback={<p class="py-6 text-center text-[0.82rem] text-ink-500">No reports against this user.</p>}>
                <ul class="space-y-1 pt-2">
                  <For each={x().reports}>{(r) => <li><a href={`#/moderation?id=${r.id}`} class="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[0.82rem] hover:bg-cream-50"><span class="truncate">{r.reason}</span><Badge value={r.status} /></a></li>}</For>
                </ul>
              </Show>
            </Show>

            <div class="mt-3 grid grid-cols-2 gap-2">
              <a class="btn-primary" href={`mailto:${x().user.email}`}><Send size={14} /> Send Message</a>
              <button type="button" class="btn-outline" onClick={() => setProfile(true)}><User size={14} /> View Profile</button>
              <button type="button" class="btn-outline" onClick={() => props.onEdit(x().user)}><Pencil size={14} /> Edit User</button>
              <Show when={x().user.id !== me()?.id}>
                <button type="button" class={x().user.status === 'banned' ? 'btn-outline' : 'btn-danger'} onClick={() => void banToggle(x().user, props.onChanged)}>
                  <Ban size={14} /> {x().user.status === 'banned' ? 'Unban User' : 'Ban User'}
                </button>
              </Show>
            </div>

            <Show when={profile()}>
              <Modal open title="Public profile" onClose={() => setProfile(false)}>
                <div class="flex flex-col items-center text-center">
                  <Avatar src={x().user.avatar} name={x().user.name} size={96} />
                  <p class="mt-2 text-lg font-semibold">{x().user.name}</p>
                  <p class="text-[0.84rem] text-ink-500">@{x().user.username} · {place(x().user.location, x().user.country)}</p>
                  <p class="mt-3 max-w-sm text-[0.86rem]">{x().user.bio || 'No bio yet.'}</p>
                  <p class="mt-3 text-[0.84rem]"><b>{num(x().stats.followers)}</b> followers · <b>{num(x().stats.following)}</b> following</p>
                  <div class="mt-2 flex flex-wrap justify-center gap-1.5"><For each={x().user.interests}>{(i) => <Badge value="tag" tone="gray" label={i} />}</For></div>
                </div>
              </Modal>
            </Show>
          </Panel>
        )}
      </Show>
    </Show>
  );
}

function UserForm(props: { user: AdminUser | null; onClose: () => void; onSaved: (u: AdminUser) => void }) {
  const u = props.user;
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const self = u?.id === me()?.id;
  const protectedRole = !!u && (u.role === 'admin' || u.role === 'owner') && me()?.role !== 'owner';
  let form!: HTMLFormElement;

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    const input: AdminUserInput = { name: s('name'), username: s('username').toLowerCase(), email: s('email').toLowerCase(), role: s('role') || u?.role, status: s('status') || u?.status, country: s('country'), location: s('location'), phone: s('phone') || undefined };
    if (!u) input.password = String(fd.get('password') ?? '');
    const v = validateAdminUser(input, !u);
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setError('');
    try {
      const saved = u ? await api.admin.users.update(u.id, input) : await api.admin.users.create(input);
      toast(u ? 'User updated.' : `${saved.name} was added.`);
      props.onSaved(saved);
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(Object.keys(fieldErrors(err)).length ? '' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open title={u ? `Edit ${u.name}` : 'Add a user'} onClose={props.onClose} wide footer={
      <>
        <button type="button" class="btn-outline" onClick={props.onClose}>Cancel</button>
        <button type="submit" form="user-form" class="btn-primary" disabled={busy()}>{busy() ? 'Saving…' : u ? 'Save changes' : 'Add user'}</button>
      </>
    }>
      <form id="user-form" ref={form} novalidate class="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
        <Show when={error()}><div class="sm:col-span-2"><ErrorBox message={error()} /></div></Show>
        <Field label="Full name" error={errors().name}><input name="name" class="field" defaultValue={u?.name ?? ''} aria-invalid={errors().name ? 'true' : undefined} /></Field>
        <Field label="Username" error={errors().username} hint="3–24 lowercase letters, numbers, dots or underscores"><input name="username" class="field" defaultValue={u?.username ?? ''} aria-invalid={errors().username ? 'true' : undefined} /></Field>
        <Field label="Email" error={errors().email}><input name="email" type="email" class="field" defaultValue={u?.email ?? ''} aria-invalid={errors().email ? 'true' : undefined} /></Field>
        <Field label="Phone (optional)" error={errors().phone}><input name="phone" type="tel" class="field" defaultValue={u?.phone ?? ''} /></Field>
        <Field label="Role" error={errors().role} hint={self ? 'You can\'t change your own role.' : protectedRole ? 'Only the owner can change an admin.' : undefined}>
          <select name="role" class="field" disabled={self || protectedRole} value={u?.role ?? 'member'}>
            <For each={self || protectedRole ? ROLES : assignable()}>{(r) => <option value={r.value}>{r.label}</option>}</For>
          </select>
        </Field>
        <Field label="Status" error={errors().status} hint={self ? 'You can\'t change your own status.' : 'Banned and inactive users are signed out.'}>
          <select name="status" class="field" disabled={self || protectedRole} value={u?.status ?? 'active'}>
            <For each={STATUSES}>{(s) => <option value={s}>{cap(s)}</option>}</For>
          </select>
        </Field>
        <Field label="Location" error={errors().location}><input name="location" class="field" defaultValue={u?.location ?? ''} placeholder="e.g. Georgetown" /></Field>
        <Field label="Country" error={errors().country}><input name="country" class="field" defaultValue={u?.country ?? ''} placeholder="e.g. Guyana" /></Field>
        <Show when={!u}>
          <Field label="Temporary password" error={errors().password} hint="At least 8 characters. Share it with them privately; it's stored hashed." class="sm:col-span-2">
            <input name="password" type="password" autocomplete="new-password" class="field" aria-invalid={errors().password ? 'true' : undefined} />
          </Field>
          <p class="text-xs text-ink-500 sm:col-span-2">No welcome email is sent in the beta.</p>
        </Show>
      </form>
    </Modal>
  );
}
