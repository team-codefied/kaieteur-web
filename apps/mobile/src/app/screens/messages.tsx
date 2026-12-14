import { For, Show, createSignal, onCleanup, onSettled, untrack } from 'solid-js';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import Send from '@lucide/solid/icons/send';
import ImagePlus from '@lucide/solid/icons/image-plus';
import MessageCircleMore from '@lucide/solid/icons/message-circle-more';
import Check from '@lucide/solid/icons/check';
import CheckCheck from '@lucide/solid/icons/check-check';
import Users from '@lucide/solid/icons/users';
import PenSquare from '@lucide/solid/icons/square-pen';
import UserPlus from '@lucide/solid/icons/user-plus';
import EllipsisVertical from '@lucide/solid/icons/ellipsis-vertical';
import { APP_LIMITS, timeAgo, validateMessage, type Message, type PersonView, type PublicUser, type ThreadSummary } from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api, me, refreshCounts } from '../lib/session.ts';
import { errorMessage, useData } from '../lib/data.ts';
import { pickAndUpload } from '../lib/images.ts';
import { toast } from '../lib/ui.ts';
import { AppHeader, HeaderIcon, PageTitle } from '../components/chrome.tsx';
import { Async, Avatar, Empty, ErrorBox, SearchField, Sheet, SkeletonRows, Spinner, Tabs } from '../components/ui.tsx';

const M_TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'groups', label: 'Groups' },
  { id: 'requests', label: 'Requests' },
] as const;
type MTab = (typeof M_TABS)[number]['id'];

export function Messages() {
  const [tab, setTab] = createSignal<MTab>('all');
  const [q, setQ] = createSignal('');
  const [term, setTerm] = createSignal('');
  const [compose, setCompose] = createSignal(false);
  const [more, setMore] = createSignal(false);
  let t: ReturnType<typeof setTimeout>;
  const list = useData(() => api().threads.list(tab(), term() || undefined), () => [tab(), term()]);
  void refreshCounts();
  return (
    <div class="pb-6">
      <AppHeader actions={<>
        <HeaderIcon label="New message" onClick={() => setCompose(true)}><UserPlus size={17} /></HeaderIcon>
        <HeaderIcon label="More options" onClick={() => setMore(true)}><EllipsisVertical size={17} /></HeaderIcon>
      </>} />
      <PageTitle title="Messages" text="Connect, plan and share experiences with like-minded explorers around the world." />
      <div class="space-y-3 px-[1.15rem]">
        <SearchField value={q()} onInput={(v) => { setQ(v); clearTimeout(t); t = setTimeout(() => setTerm(v.trim()), 250); }} placeholder="Search messages, people..." />
        <div class="grid grid-cols-4 gap-2">
          <For each={M_TABS}>{(x) => <button type="button" class="chip justify-center !px-2" aria-pressed={tab() === x.id ? 'true' : 'false'} onClick={() => setTab(x.id)}>{x.label}</button>}</For>
        </div>
      </div>
      <Async data={list.data()} loading={list.loading()} error={list.error()} retry={() => list.reload()} skeleton={<SkeletonRows count={7} />}>
        {(items: ThreadSummary[]) => (
          <Show when={items.length} fallback={
            <Empty icon={<MessageCircleMore size={28} />} title={tab() === 'requests' ? 'No message requests' : term() ? 'No conversations found' : 'No messages yet'}
              text={tab() === 'requests' ? 'Messages from people you don\'t follow appear here.' : 'Start a conversation with someone you follow.'}
              action={tab() === 'all' && !term() ? <button type="button" class="btn-primary btn-sm" onClick={() => setCompose(true)}>New message</button> : undefined} />
          }>
            <ul class="divide-y divide-[#eceae4] px-[1.15rem] pt-2">
              <For each={items}>
                {(th) => (
                  <li>
                    <button type="button" class="press flex w-full items-center gap-3 py-2.5 text-left" onClick={() => navigate(`/messages/${th.id}`)}>
                      <Avatar src={th.image} name={th.title} size={46} online={th.online} />
                      <span class="min-w-0 flex-1">
                        <span class="flex items-center gap-2">
                          <span class="truncate text-[1rem] font-semibold text-ink-900">{th.title}</span>
                          <Show when={th.isGroup}><Users size={14} class="shrink-0 text-ink-500" /></Show>
                          <span class="ml-auto shrink-0 text-[0.75rem] text-ink-500">{th.last ? timeAgo(th.last.createdAt) : ''}</span>
                        </span>
                        <span class="flex items-center gap-2">
                          <span class={`line-clamp-2 text-[0.85rem] leading-snug ${th.unread ? 'text-ink-900' : 'text-ink-500'}`}>
                            {th.last ? `${th.last.mine ? 'You: ' : th.isGroup ? `${th.last.senderName.split(' ')[0]}: ` : ''}${th.last.text || 'Photo'}` : 'No messages yet'}
                          </span>
                          <Show when={th.unread} fallback={<Show when={th.last?.mine}>{th.last!.readByOthers ? <CheckCheck size={16} class="ml-auto shrink-0 text-forest-600" /> : <Check size={16} class="ml-auto shrink-0 text-ink-500" />}</Show>}>
                            <span class="ml-auto grid size-[1.35rem] shrink-0 place-items-center rounded-full bg-emerald-700 text-[0.72rem] text-white">{th.unread}</span>
                          </Show>
                        </span>
                      </span>
                    </button>
                  </li>
                )}
              </For>
            </ul>
          </Show>
        )}
      </Async>
      <NewMessage open={compose()} onClose={() => setCompose(false)} />
      <Sheet open={more()} onClose={() => setMore(false)} title="Messages">
        <div class="grid gap-1 px-3 pb-5 pt-1">
          <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left" onClick={() => { setMore(false); setCompose(true); }}><PenSquare size={20} /> New message</button>
          <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left" onClick={() => { setMore(false); setTab('unread'); }}><MessageCircleMore size={20} /> Show unread only</button>
        </div>
      </Sheet>
    </div>
  );
}

function NewMessage(props: { open: boolean; onClose: () => void }) {
  const [q, setQ] = createSignal('');
  const people = useData(() => (props.open ? api().users.list({ q: q().trim() || undefined, limit: 20 }) : Promise.resolve([] as PersonView[])), () => [props.open, q()]);
  async function start(p: PersonView) {
    try {
      const t = await api().threads.start(p.id);
      props.onClose();
      navigate(`/messages/${t.id}`);
    } catch (e) { toast(errorMessage(e), 'error'); }
  }
  return (
    <Sheet open={props.open} onClose={props.onClose} title="New message" full>
      <div class="px-4 pb-2"><SearchField value={q()} onInput={setQ} placeholder="Search people" /></div>
      <Async data={people.data()} loading={people.loading()} error={people.error()} retry={() => people.reload()} skeleton={<SkeletonRows />}>
        {(list: PersonView[]) => (
          <Show when={list.filter((p) => !p.isMe).length} fallback={<p class="py-10 text-center text-sm text-ink-500">No people found.</p>}>
            <For each={list.filter((p) => !p.isMe)}>
              {(p) => (
                <button type="button" class="press flex w-full items-center gap-3 px-4 py-2.5 text-left" onClick={() => start(p)}>
                  <Avatar src={p.avatar} name={p.name} size={46} />
                  <span><span class="block font-medium">{p.name}</span><span class="text-xs text-ink-500">@{p.username}</span></span>
                </button>
              )}
            </For>
          </Show>
        )}
      </Async>
    </Sheet>
  );
}

type ThreadData = { thread: ThreadSummary; members: PublicUser[]; messages: Message[] };

export function Thread() {
  const id = here().params.id;
  const [data, setData] = createSignal<ThreadData | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  const [text, setText] = createSignal('');
  const [sending, setSending] = createSignal(false);
  const [uploading, setUploading] = createSignal(false);
  let scroller!: HTMLDivElement;
  const atBottom = () => !scroller || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
  const toBottom = () => requestAnimationFrame(() => scroller && (scroller.scrollTop = scroller.scrollHeight));

  async function load(first = false) {
    try {
      const stick = first || atBottom();
      const d = await api().threads.get(id);
      const before = data()?.messages.length ?? 0;
      setData(d);
      setError(null);
      if (stick || d.messages.length !== before) { if (stick) toBottom(); }
      if (first) void refreshCounts();
    } catch (e) { if (first || !data()) setError(errorMessage(e)); }
  }
  void load(true);
  // No realtime socket in the beta: poll for new messages while the chat is open.
  const timer = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 5000);
  onCleanup(() => clearInterval(timer));

  const member = (uid: string) => data()?.members.find((m) => m.id === uid);

  async function send(image?: string) {
    const value = image ? '' : text();
    if (validateMessage({ text: value, image }).text) return;
    if (sending()) return;
    setSending(true);
    try {
      const m = await api().threads.send(id, value.trim(), image);
      setData({ ...data()!, messages: [...data()!.messages, m] });
      if (!image) setText('');
      toBottom();
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setSending(false); }
  }
  async function photo() {
    if (uploading()) return;
    setUploading(true);
    try {
      const [url] = await pickAndUpload({ source: 'prompt' });
      if (url) await send(url);
    } catch (e) {
      if (!String((e as Error)?.message).toLowerCase().includes('cancel')) toast(errorMessage(e), 'error');
    } finally { setUploading(false); }
  }

  let input!: HTMLTextAreaElement;
  onSettled(() => { input?.focus({ preventScroll: true }); });

  return (
    <div class="flex h-dvh flex-col bg-cream-100">
      <header class="flex items-center gap-3 border-b border-line bg-cream-50 px-3 pb-2.5 pt-safe">
        <button type="button" class="grid size-10 place-items-center rounded-full" aria-label="Back" onClick={() => back('/messages')}><ChevronLeft size={24} /></button>
        <Show when={data()} fallback={<span class="skeleton h-10 w-40 rounded-full" />}>
          <button type="button" class="flex min-w-0 items-center gap-3 text-left" onClick={() => {
            const other = data()!.members.find((m) => m.id !== me()?.id);
            if (!data()!.thread.isGroup && other) navigate(`/u/${other.username}`);
          }}>
            <Avatar src={data()!.thread.image} name={data()!.thread.title} size={42} online={data()!.thread.online} />
            <span class="min-w-0">
              <span class="block truncate font-medium">{data()!.thread.title}</span>
              <span class="block text-xs text-ink-500">{data()!.thread.isGroup ? `${data()!.thread.memberCount} members` : data()!.thread.online ? 'Active now' : 'Offline'}</span>
            </span>
          </button>
        </Show>
      </header>
      <div ref={scroller} class="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <Show when={!error()} fallback={<ErrorBox message={error()!} onRetry={() => load(true)} />}>
          <Show when={data()} fallback={<div class="grid h-full place-items-center"><Spinner /></div>}>
            <Show when={data()!.thread.isRequest}>
              <p class="mx-auto mb-4 max-w-xs rounded-2xl bg-sand-200/70 p-3 text-center text-xs text-ink-700">This is a message request. Replying moves it to your inbox. You can report people from their profile.</p>
            </Show>
            <Show when={data()!.messages.length} fallback={<Empty icon={<MessageCircleMore size={28} />} title="Say hello" text="Send the first message." />}>
              <ul class="space-y-1.5">
                <For each={data()!.messages}>
                  {(m, i) => {
                    const mine = m.senderId === untrack(me)?.id;
                    const prev = () => data()!.messages[i() - 1];
                    const showName = () => data()!.thread.isGroup && !mine && prev()?.senderId !== m.senderId;
                    const gap = () => !prev() || Date.parse(m.createdAt) - Date.parse(prev()!.createdAt) > 36e5;
                    return (
                      <li>
                        <Show when={gap()}><p class="py-2 text-center text-[0.7rem] text-ink-500">{new Date(m.createdAt).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</p></Show>
                        <div class={`flex items-end gap-2 ${mine ? 'justify-end' : ''}`}>
                          <Show when={!mine && data()!.thread.isGroup}><Avatar src={member(m.senderId)?.avatar} name={member(m.senderId)?.name} size={28} /></Show>
                          <div class={`max-w-[78%] ${mine ? 'items-end' : ''} flex flex-col`}>
                            <Show when={showName()}><span class="mb-0.5 ml-2 text-[0.7rem] text-ink-500">{member(m.senderId)?.name}</span></Show>
                            <Show when={m.image}><img src={mediaUrl(m.image)} alt="Shared photo" class="mb-1 max-h-64 rounded-2xl object-cover" /></Show>
                            <Show when={m.text}>
                              <p class={`selectable whitespace-pre-line rounded-[1.2rem] px-3.5 py-2 text-[0.93rem] ${mine ? 'rounded-br-md bg-forest-700 text-white' : 'rounded-bl-md bg-white text-ink-900 shadow-sm'}`}>{m.text}</p>
                            </Show>
                          </div>
                        </div>
                      </li>
                    );
                  }}
                </For>
              </ul>
            </Show>
          </Show>
        </Show>
      </div>
      <form class="flex items-end gap-2 border-t border-line bg-cream-50 px-3 pb-safe pt-2.5" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <button type="button" class="mb-2.5 grid size-10 shrink-0 place-items-center rounded-full text-forest-800" aria-label="Send a photo" disabled={uploading() || !data()} onClick={photo}>{uploading() ? <Spinner size={18} /> : <ImagePlus size={22} />}</button>
        <label class="mb-2.5 flex-1">
          <span class="sr-only">Message</span>
          <textarea ref={input} rows="1" class="field max-h-32 resize-none rounded-3xl py-2.5" placeholder="Message…" maxlength={APP_LIMITS.message} value={text()}
            onInput={(e) => { setText(e.currentTarget.value); e.currentTarget.style.height = 'auto'; e.currentTarget.style.height = `${e.currentTarget.scrollHeight}px`; }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); void send(); } }} />
        </label>
        <button type="submit" class="mb-2.5 grid size-11 shrink-0 place-items-center rounded-full bg-forest-700 text-white disabled:opacity-50" aria-label="Send" disabled={!text().trim() || sending() || !data()}>{sending() ? <Spinner size={18} class="text-white" /> : <Send size={19} />}</button>
      </form>
    </div>
  );
}
