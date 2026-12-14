import { createSignal, For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import Bell from '@lucide/solid/icons/bell';
import Shield from '@lucide/solid/icons/shield';
import UsersRound from '@lucide/solid/icons/users-round';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import ShoppingBag from '@lucide/solid/icons/shopping-bag';
import Settings from '@lucide/solid/icons/settings';
import UserPlus from '@lucide/solid/icons/user-plus';
import Heart from '@lucide/solid/icons/heart';
import MessageCircle from '@lucide/solid/icons/message-circle';
import Archive from '@lucide/solid/icons/archive';
import ArchiveRestore from '@lucide/solid/icons/archive-arrow-up';
import CheckCheck from '@lucide/solid/icons/check-check';
import Mail from '@lucide/solid/icons/mail';
import MailOpen from '@lucide/solid/icons/mail-open';
import Check from '@lucide/solid/icons/check';
import Gear from '@lucide/solid/icons/settings';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import Smartphone from '@lucide/solid/icons/bell-ring';
import Clock from '@lucide/solid/icons/clock';
import Gift from '@lucide/solid/icons/gift';
import Lock from '@lucide/solid/icons/lock';
import AtSign from '@lucide/solid/icons/at-sign';
import type { NotificationType, NotificationView } from '@kaieteur/shared';
import { api } from '../lib/session.ts';
import { useList, useSelection } from '../lib/list.ts';
import { errorMessage } from '../lib/data.ts';
import { toast } from '../lib/ui.ts';
import { MODULES, navigate } from '../lib/router.ts';
import { cap, date, time } from '../lib/format.ts';
import { Avatar, Empty, ErrorBox, Modal, Pagination, Panel, RowMenu, SkeletonRows, Table, Tabs, Thumb, td, th } from '../components/ui.tsx';
import { PageHeader, refreshUnread } from '../components/shell.tsx';

const ICON: Record<NotificationType, () => JSX.Element> = {
  moderation: () => <Shield size={18} />, community: () => <UsersRound size={18} />, event: () => <CalendarDays size={18} />, marketplace: () => <ShoppingBag size={18} />,
  system: () => <Settings size={18} />, follow: () => <UserPlus size={18} />, like: () => <Heart size={18} />, comment: () => <MessageCircle size={18} />, mention: () => <AtSign size={18} />, tip: () => <Gift size={18} />,
};
const TONE: Partial<Record<NotificationType, string>> = { moderation: 'bg-red-50 text-red-600', community: 'bg-indigo-50 text-indigo-600', event: 'bg-blue-50 text-blue-600', marketplace: 'bg-emerald-50 text-emerald-700', system: 'bg-sand-200 text-gold-600' };

/** Links in staff notifications point at dashboard screens; anything else is shown but not followed. */
const adminLink = (link?: string) => {
  if (!link) return null;
  const path = link.split('?')[0];
  return MODULES.some((m) => m.path === path) ? link : null;
};

export default function Notifications() {
  const list = useList((q) => api.admin.notifications.list(q), { type: 'all', archived: '' });
  const [busy, setBusy] = createSignal(false);
  const reload = () => {
    void list.reload(true);
    void refreshUnread();
  };

  async function update(n: NotificationView, change: { read?: boolean; archived?: boolean }) {
    try {
      await api.admin.notifications.update(n.id, change);
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }
  async function open(n: NotificationView) {
    const to = adminLink(n.link);
    if (!n.read) await api.admin.notifications.update(n.id, { read: true }).catch(() => {});
    void refreshUnread();
    if (to) navigate(to);
    else void list.reload(true);
  }
  async function readAll() {
    setBusy(true);
    try {
      const r = await api.admin.notifications.readAll();
      toast(r.updated ? `${r.updated} notification${r.updated === 1 ? '' : 's'} marked as read.` : 'Everything is already read.');
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }

  const archived = () => list.f('archived') === 'true';
  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [
      { id: 'all', label: 'All Notifications', count: c.unread ?? 0 }, { id: 'unread', label: 'Unread', count: c.unread ?? 0 },
      ...SUMMARY.map((s) => ({ id: s.id, label: s.label, count: c[s.id] ?? 0 })),
    ];
  };
  const sel = useSelection();
  const [dialog, setDialog] = createSignal<string | null>(null);
  const pageIds = () => (list.data()?.items ?? []).map((n) => n.id);
  async function bulk(change: { read?: boolean; archived?: boolean }) {
    try {
      for (const id of sel.ids()) await api.admin.notifications.update(id, change);
      sel.clear();
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }

  return (
    <>
      <PageHeader title="Notifications" crumb="Notifications" subtitle="Stay updated with everything happening on Kaieteur." />

      <div class="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/80 bg-white/95 px-3 py-2.5">
        <Show when={!archived()} fallback={<p class="px-2 font-medium">Archived notifications</p>}>
          <Tabs items={tabs()} value={list.f('type')} onChange={(t) => list.set('type', t)} />
        </Show>
        <button type="button" class="btn-outline" disabled={busy() || !list.data()?.counts.unread} onClick={() => void readAll()}><Check size={15} /> Mark All as Read</button>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_270px] min-[1700px]:grid-cols-[minmax(0,1fr)_320px]">
        <Panel pad={false}>
          <Show when={sel.size()}>
            <div class="m-3 flex flex-wrap items-center gap-2 rounded-lg bg-forest-100/60 px-3 py-2 text-[0.84rem]">
              <span class="font-medium">{sel.size()} selected</span>
              <button type="button" class="btn-outline btn-sm" onClick={() => void bulk({ read: true })}>Mark as read</button>
              <button type="button" class="btn-outline btn-sm" onClick={() => void bulk({ archived: !archived(), read: true })}>{archived() ? 'Move to inbox' : 'Archive'}</button>
              <button type="button" class="btn-ghost btn-sm ml-auto" onClick={() => sel.clear()}>Clear</button>
            </div>
          </Show>
          <div class="px-3 pb-4 pt-1">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={60} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title={archived() ? 'Nothing archived' : "You're all caught up"} body={archived() ? 'Archived notifications show up here.' : 'New reports, approvals and messages will appear here.'} />}>
                  <Table minWidth={640}>
                    <thead><tr>
                      <th class={`${th} w-7`}><input type="checkbox" aria-label="Select all on this page" checked={pageIds().length > 0 && pageIds().every((id) => sel.has(id))} onChange={(e) => sel.setAll(pageIds(), e.currentTarget.checked)} /></th>
                      <th class={th}>Notification</th><th class={th}>Type</th><th class={th}>Related To</th><th class={th}>Date & Time</th><th class={th}>Actions</th>
                    </tr></thead>
                    <tbody class="text-[0.78rem]">
                      <For each={list.data()!.items}>
                        {(n) => (
                          <tr class={`cursor-pointer hover:bg-cream-50 ${n.read ? '' : 'bg-forest-100/20'}`} onClick={() => void open(n)}>
                            <td class={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${n.title}`} checked={sel.has(n.id)} onChange={() => sel.toggle(n.id)} /></td>
                            <td class={td}>
                              <span class="flex items-center gap-3">
                                <Show when={n.actor} fallback={<span class={`grid size-10 shrink-0 place-items-center rounded-full ${TONE[n.type] ?? 'bg-cream-200 text-ink-700'}`}>{ICON[n.type]()}</span>}>
                                  {(a) => <Avatar src={a().avatar} name={a().name} size={40} />}
                                </Show>
                                <span class="min-w-0 max-w-[20rem]">
                                  <span class={`block leading-snug ${n.read ? 'font-medium' : 'font-bold'}`}>{n.title}<Show when={!n.read}><span class="ml-1.5 inline-block size-2 rounded-full bg-red-600" aria-label="Unread" /></Show></span>
                                  <span class="block text-[0.74rem] text-ink-700">{n.body}</span>
                                </span>
                              </span>
                            </td>
                            <td class={td}><span class={`chip ${CHIP[n.type] ?? ''}`}>{cap(n.type)}</span></td>
                            <td class={td}>
                              <Show when={n.related} fallback={<span class="text-ink-500">—</span>}>
                                {(r) => (
                                  <span class="flex items-center gap-2.5">
                                    <Show when={r().image} fallback={<span class="grid size-10 shrink-0 place-items-center rounded-lg bg-cream-200"><Lock size={16} /></span>}><Thumb src={r().image} class="size-10" /></Show>
                                    <span class="min-w-0"><span class="block max-w-[11rem] truncate font-medium">{r().title}</span><span class="block text-[0.72rem] text-ink-500">{r().kind}</span></span>
                                  </span>
                                )}
                              </Show>
                            </td>
                            <td class={`${td} whitespace-nowrap`}>{date(n.createdAt)}<span class="block text-ink-500">{time(n.createdAt)}</span></td>
                            <td class={`${td} text-right`}>
                              <RowMenu label={`Actions for ${n.title}`} items={[
                                { label: 'Open', hidden: !adminLink(n.link), onClick: () => void open(n) },
                                { label: n.read ? 'Mark as unread' : 'Mark as read', onClick: () => void update(n, { read: !n.read }) },
                                { label: n.archived ? 'Move back to inbox' : 'Archive', onClick: () => void update(n, { archived: !n.archived, read: true }) },
                              ]} />
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </Table>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="notifications" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        <aside class="space-y-3">
          <Panel class="!p-3" title="Notification Preferences" action={<button type="button" class="grid size-7 place-items-center rounded-md hover:bg-cream-200" aria-label="Notification settings" onClick={() => navigate('/settings?section=notifications')}><Gear size={16} /></button>}>
            <p class="-mt-2 mb-2 text-[0.74rem] text-ink-500">Manage what notifications you receive.</p>
            <ul class="space-y-1">
              <For each={PREFS}>
                {([Icon, title, sub, info]) => (
                  <li><button type="button" class="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-cream-50" onClick={() => setDialog(info)}>
                    <span class="grid size-8 shrink-0 place-items-center rounded-full bg-sand-200/80 text-forest-800"><Icon size={15} /></span>
                    <span class="min-w-0 flex-1"><span class="block text-[0.8rem] font-medium">{title}</span><span class="block text-[0.7rem] text-ink-500">{sub}</span></span>
                    <ChevronRight size={14} />
                  </button></li>
                )}
              </For>
            </ul>
          </Panel>
          <Panel class="!p-3" title="Unread Summary">
            <p class="text-[1.6rem] font-bold leading-none">{list.data()?.counts.unread ?? 0}</p>
            <p class="text-[0.74rem] text-ink-500">Total Unread</p>
            <ul class="mt-2">
              <For each={SUMMARY}>
                {(s) => (
                  <li><button type="button" class="flex w-full items-center gap-2 rounded-md px-1 py-1 text-[0.78rem] hover:bg-cream-50" onClick={() => { list.set('archived', ''); list.set('type', s.id); }}>
                    <span class="size-2.5 rounded-full" style={{ background: s.color }} /><span class="flex-1 text-left">{list.data()?.counts[s.id] ?? 0} {s.label}</span><ChevronRight size={13} />
                  </button></li>
                )}
              </For>
            </ul>
          </Panel>
          <Panel class="!p-3" title="Quick Actions">
            <div class="space-y-1.5">
              <button type="button" class="tool" disabled={busy() || !list.data()?.counts.unread} onClick={() => void readAll()}><Check size={14} /> Mark All as Read</button>
              <button type="button" class="tool" onClick={() => navigate('/settings?section=notifications')}><Gear size={14} /> View Notification Settings</button>
              <button type="button" class="tool" onClick={() => list.set('archived', archived() ? '' : 'true')}><Archive size={14} /> {archived() ? 'Back to Inbox' : `See Archived Notifications (${list.data()?.archived ?? 0})`}</button>
            </div>
          </Panel>
        </aside>
      </div>

      <Show when={dialog()}>
        {(text) => <Modal open title="Notification preferences" onClose={() => setDialog(null)}><p class="text-[0.88rem]">{text()}</p></Modal>}
      </Show>
    </>
  );
}

const SUMMARY = [
  { id: 'mention', label: 'Mentions', color: '#2e90fa' }, { id: 'comment', label: 'Comments', color: '#e5484d' }, { id: 'follow', label: 'Follows', color: '#067647' },
  { id: 'event', label: 'Events', color: '#7c66dc' }, { id: 'marketplace', label: 'Marketplace', color: '#f5a524' }, { id: 'moderation', label: 'Moderation', color: '#b91c1c' }, { id: 'system', label: 'System', color: '#98a2b3' },
];
const CHIP: Partial<Record<NotificationType, string>> = { mention: 'chip-adventure', follow: 'chip-environment', community: 'chip-business', marketplace: 'chip-food', like: 'chip-photography', comment: 'chip-adventure', event: 'chip-travel', moderation: 'chip-photography', tip: 'chip-culture' };
const PREFS = [
  [Mail, 'Email Notifications', 'Configure email alerts', 'Email alerts are not connected in this beta, so no emails are sent yet. Notifications appear here in the dashboard.'],
  [Smartphone, 'Push Notifications', 'Manage push alerts', 'Push alerts are not connected in this beta. Notifications appear here in the dashboard.'],
  [MessageCircle, 'In-App Notifications', 'Customize in-app alerts', 'In-app notifications are on for reports, approvals, orders and messages that need the team.'],
  [Clock, 'Notification Frequency', 'Set how often you receive updates', 'Dashboard notifications arrive immediately. Digest emails are not available in this beta.'],
] as const;
