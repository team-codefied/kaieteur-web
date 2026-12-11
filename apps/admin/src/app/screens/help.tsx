import { createSignal, For, Show } from 'solid-js';
import Mail from '@lucide/solid/icons/mail';
import Reply from '@lucide/solid/icons/reply';
import Archive from '@lucide/solid/icons/archive';
import Check from '@lucide/solid/icons/check';
import ChevronDown from '@lucide/solid/icons/chevron-down';
import ExternalLink from '@lucide/solid/icons/external-link';
import X from '@lucide/solid/icons/x';
import type { ContactMessage } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useList } from '../lib/list.ts';
import { errorMessage } from '../lib/data.ts';
import { toast } from '../lib/ui.ts';
import { ago, dateTime } from '../lib/format.ts';
import { SITE_URL } from '../lib/config.ts';
import { Badge, Empty, ErrorBox, Notice, Pagination, Panel, SearchInput, Side, SkeletonRows, Tabs } from '../components/ui.tsx';
import { PageHeader } from '../components/shell.tsx';

const GUIDE = [
  { q: 'How do I approve an event or community?', a: 'Open Events or Communities and choose the Pending tab. Select one and press Approve. The organiser or owner gets an in-app notification.' },
  { q: 'What happens when I remove a post?', a: 'It\'s hidden from everyone and the author is told it didn\'t meet the Community Guidelines. Removed posts can be published again from Posts & Content. Only admins can delete a post permanently.' },
  { q: 'How do reports work?', a: 'Members report posts, comments, people, communities, listings and streams from the app. Each report lands in Moderation and alerts the team. Approve the content, take it down, dismiss the report or escalate it to the admins.' },
  { q: 'Who can do what?', a: 'Moderators review content, reports, events and communities. Admins can also manage users, the marketplace, orders, streams and platform settings. Only the owner can appoint admins, turn on maintenance mode or reset the demo data.' },
  { q: 'What isn\'t connected in the beta?', a: 'Payments, email, push notifications, video streaming and two-factor sign-in. Screens that depend on them say so. Orders and streams are records only.' },
];

export default function Help() {
  const list = useList((q) => api.admin.contactMessages.list(q), { status: '', q: '' });
  const reload = () => void list.reload(true);

  async function setStatus(m: ContactMessage, status: ContactMessage['status'], quiet = false) {
    try {
      await api.admin.contactMessages.update(m.id, status);
      if (!quiet) toast({ new: 'Marked as new.', read: 'Marked as read.', replied: 'Marked as replied.', archived: 'Message archived.' }[status]);
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  }
  function select(m: ContactMessage) {
    list.select(m.id);
    if (m.status === 'new') void setStatus(m, 'read', true);
  }
  const current = () => list.data()?.items.find((m) => m.id === list.selected()) ?? null;

  const tabs = () => {
    const c = list.data()?.counts ?? {};
    return [{ id: '', label: 'All', count: c.all }, { id: 'new', label: 'New', count: c.new ?? 0 }, { id: 'read', label: 'Read', count: c.read ?? 0 }, { id: 'replied', label: 'Replied', count: c.replied ?? 0 }, { id: 'archived', label: 'Archived', count: c.archived ?? 0 }];
  };

  return (
    <>
      <PageHeader title="Help & Support" crumb="Help & Support" subtitle="Messages from the website's contact form and a guide for the team" actions={<a href={`${SITE_URL}/contact`} target="_blank" rel="noopener" class="btn-outline"><ExternalLink size={15} /> Website contact page</a>} />

      <div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Panel pad={false}>
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
            <Tabs items={tabs()} value={list.f('status')} onChange={(t) => list.set('status', t)} />
            <SearchInput value={list.f('q')} onSearch={(v) => list.set('q', v)} placeholder="Search name, email or message" />
          </div>
          <div class="px-5 pb-5 pt-1">
            <Show when={!list.error()} fallback={<ErrorBox message={list.error()!} onRetry={() => list.reload()} />}>
              <Show when={!list.loading() || list.data()} fallback={<SkeletonRows rows={6} height={60} />}>
                <Show when={list.data()?.items.length} fallback={<Empty title="No messages here" body="Messages sent through the website's contact form appear here." />}>
                  <ul class="divide-y divide-line/70">
                    <For each={list.data()!.items}>
                      {(m) => (
                        <li>
                          <button type="button" class={`flex w-full items-start gap-3 py-3 text-left ${list.selected() === m.id ? 'bg-forest-100/50 -mx-5 px-5' : 'hover:bg-cream-50/70'}`} onClick={() => select(m)}>
                            <span class={`mt-1.5 size-2 shrink-0 rounded-full ${m.status === 'new' ? 'bg-red-600' : 'bg-transparent'}`} />
                            <span class="min-w-0 flex-1">
                              <span class="flex items-center justify-between gap-2"><span class={m.status === 'new' ? 'font-semibold' : 'font-medium'}>{m.firstName} {m.lastName}</span><span class="shrink-0 text-xs text-ink-500">{ago(m.createdAt)}</span></span>
                              <span class="block text-[0.82rem] text-ink-700">{m.subject}</span>
                              <span class="block truncate text-xs text-ink-500">{m.message}</span>
                            </span>
                            <Badge value={m.status} />
                          </button>
                        </li>
                      )}
                    </For>
                  </ul>
                  <Pagination page={list.page()} pages={list.data()!.pages} total={list.data()!.total} pageSize={list.pageSize()} noun="messages" onPage={list.setPage} onPageSize={list.setPageSize} />
                </Show>
              </Show>
            </Show>
          </div>
        </Panel>

        <Side>
          <Show when={current()} fallback={<Guide />}>
            {(m) => (
              <Panel>
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h2 class="font-sans text-[1.02rem] font-semibold">{m().subject}</h2>
                    <p class="text-xs text-ink-500">{dateTime(m().createdAt)}</p>
                  </div>
                  <button type="button" class="grid size-7 place-items-center rounded-md hover:bg-cream-200" aria-label="Close message" onClick={() => list.select(null)}><X size={16} /></button>
                </div>
                <p class="mt-3 font-medium">{m().firstName} {m().lastName}</p>
                <p class="flex items-center gap-1.5 text-[0.84rem] text-ink-700"><Mail size={14} /> {m().email}</p>
                <p class="mt-3 whitespace-pre-line rounded-xl bg-cream-50 p-3 text-[0.88rem] leading-relaxed">{m().message}</p>
                <div class="mt-4 grid grid-cols-2 gap-2">
                  <a class="btn-primary col-span-2" href={`mailto:${m().email}?subject=${encodeURIComponent(`Re: ${m().subject}`)}&body=${encodeURIComponent(`Hi ${m().firstName},\n\n\n\n${me()?.name ?? ''}\nKaieteur El Dorado`)}`}>
                    <Reply size={15} /> Reply by email
                  </a>
                  <Show when={m().status !== 'replied'}><button type="button" class="btn-outline" onClick={() => void setStatus(m(), 'replied')}><Check size={15} /> Mark replied</button></Show>
                  <Show when={m().status !== 'archived'} fallback={<button type="button" class="btn-outline" onClick={() => void setStatus(m(), 'read')}>Move to inbox</button>}>
                    <button type="button" class="btn-outline" onClick={() => void setStatus(m(), 'archived')}><Archive size={15} /> Archive</button>
                  </Show>
                </div>
                <p class="mt-3 text-xs text-ink-500">"Reply by email" opens your own email app. The dashboard doesn't send email in the beta, so mark the message as replied once you've sent it.</p>
              </Panel>
            )}
          </Show>
          <Show when={current()}><Guide /></Show>
        </Side>
      </div>
    </>
  );
}

function Guide() {
  const [open, setOpen] = createSignal<number | null>(0);
  return (
    <Panel title="Staff guide">
      <ul class="divide-y divide-line/70">
        <For each={GUIDE}>
          {(g, i) => (
            <li>
              <button type="button" class="flex w-full items-center justify-between gap-3 py-3 text-left text-[0.88rem] font-medium" aria-expanded={open() === i() ? 'true' : 'false'} onClick={() => setOpen(open() === i() ? null : i())}>
                {g.q}<ChevronDown size={16} class={`shrink-0 transition ${open() === i() ? 'rotate-180' : ''}`} />
              </button>
              <Show when={open() === i()}><p class="pb-3 text-[0.84rem] leading-relaxed text-ink-700">{g.a}</p></Show>
            </li>
          )}
        </For>
      </ul>
      <div class="mt-3"><Notice>Something broken in the dashboard? Note the page and what you did, and pass it to the development team.</Notice></div>
    </Panel>
  );
}
