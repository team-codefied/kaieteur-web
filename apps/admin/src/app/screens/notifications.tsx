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
import type { NotificationType, NotificationView } from '@kaieteur/shared';
import { api } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage } from '../lib/data.ts';
import { toast } from '../lib/ui.ts';
import { MODULES, navigate } from '../lib/router.ts';
import { ago, dateTime } from '../lib/format.ts';
import { Avatar, Empty, ErrorBox, Notice, Pagination, Panel, SkeletonRows, Tabs } from '../components/ui.tsx';
import { PageHeader, refreshUnread } from '../components/shell.tsx';

const ICON: Record<NotificationType, () => JSX.Element> = {
  moderation: () => <Shield size={18} />, community: () => <UsersRound size={18} />, event: () => <CalendarDays size={18} />, marketplace: () => <ShoppingBag size={18} />,
  system: () => <Settings size={18} />, follow: () => <UserPlus size={18} />, like: () => <Heart size={18} />, comment: () => <MessageCircle size={18} />, mention: () => <MessageCircle size={18} />, tip: () => <Bell size={18} />,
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
      { id: 'all', label: 'All', count: c.all }, { id: 'unread', label: 'Unread', count: c.unread ?? 0 }, { id: 'moderation', label: 'Moderation', count: c.moderation ?? 0 },
      { id: 'event', label: 'Events', count: c.event ?? 0 }, { id: 'community', label: 'Communities', count: c.community ?? 0 }, { id: 'marketplace', label: 'Marketplace', count: c.marketplace ?? 0 }, { id: 'system', label: 'System', count: c.system ?? 0 },
    ];
  };

  return (
    <>
      <PageHeader title="Notifications" crumb="Notifications" subtitle="Reports, approvals and platform alerts for the team" actions={
        <>
          <button type="button" class="btn-outline" onClick={() => list.set('archived', archived() ? '' : 'true')}>{archived() ? <><Bell size={15} /> Back to inbox</> : <><Archive size={15} /> Archived ({list.data()?.archived ?? 0})</>}</button>
          <button type="button" class="btn-primary" disabled={busy() || !list.data()?.counts.unread} onClick={() => void readAll()}><CheckCheck size={15} /> Mark all as read</button>
        </>
      } />

      <Panel pad={false}>
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <Show when={!archived()} fallback={<p class="font-medium">Archived notifications</p>}>
            <Tabs items={tabs()} value={list.f('type')} onChange={(t) => list.set('type', t)} />
          </Show>
          <p class="text-xs text-ink-500">Tab counts show unread notifications.</p>
        </div>
        <div class="px-5 pb-5 pt-2">
          <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
            <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={8} height={60} />}>
              <Show when={list.data()?.items.length} fallback={<Empty title={archived() ? 'Nothing archived' : 'You\'re all caught up'} body={archived() ? 'Archived notifications show up here.' : 'New reports, approvals and messages will appear here.'} />}>
                <ul class="divide-y divide-line/70">
                  <For each={list.data()!.items}>
                    {(n) => (
                      <li class={`group flex items-start gap-3 py-3.5 ${n.read ? '' : 'bg-forest-100/25 -mx-5 px-5'}`}>
                        <Show when={n.actor} fallback={<span class={`grid size-10 shrink-0 place-items-center rounded-full ${TONE[n.type] ?? 'bg-cream-200 text-ink-700'}`}>{ICON[n.type]()}</span>}>
                          {(a) => <Avatar src={a().avatar} name={a().name} size={40} />}
                        </Show>
                        <button type="button" class="min-w-0 flex-1 text-left" onClick={() => void open(n)}>
                          <span class="flex items-center gap-2"><span class={`text-[0.9rem] ${n.read ? 'font-medium' : 'font-semibold'}`}>{n.title}</span><Show when={!n.read}><span class="size-2 rounded-full bg-red-600" aria-label="Unread" /></Show></span>
                          <span class="mt-0.5 block text-[0.84rem] text-ink-700">{n.body}</span>
                          <span class="mt-1 block text-xs text-ink-500" title={dateTime(n.createdAt)}>{ago(n.createdAt)}{adminLink(n.link) ? ' · Open' : ''}</span>
                        </button>
                        <div class="flex shrink-0 gap-1">
                          <button type="button" class="grid size-8 place-items-center rounded-lg text-ink-700 hover:bg-cream-200" aria-label={n.read ? 'Mark as unread' : 'Mark as read'} title={n.read ? 'Mark as unread' : 'Mark as read'} onClick={() => void update(n, { read: !n.read })}>
                            {n.read ? <Mail size={16} /> : <MailOpen size={16} />}
                          </button>
                          <button type="button" class="grid size-8 place-items-center rounded-lg text-ink-700 hover:bg-cream-200" aria-label={n.archived ? 'Move back to inbox' : 'Archive'} title={n.archived ? 'Move back to inbox' : 'Archive'} onClick={() => void update(n, { archived: !n.archived, read: true })}>
                            {n.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                          </button>
                        </div>
                      </li>
                    )}
                  </For>
                </ul>
                <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="notifications" onPage={list.setPage} onPageSize={list.setPageSize} />
              </Show>
            </Show>
          </Show>
        </div>
      </Panel>
      <div class="mt-3"><Notice>Notifications are in-app only. Email and push alerts aren't connected in the beta.</Notice></div>
    </>
  );
}
