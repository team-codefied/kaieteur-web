import { For, Show, createEffect, createSignal, onCleanup, onSettled, untrack } from 'solid-js';
import Plus from '@lucide/solid/icons/plus';
import Sparkles from '@lucide/solid/icons/sparkles';
import Users from '@lucide/solid/icons/users';
import Leaf from '@lucide/solid/icons/leaf';
import Mountain from '@lucide/solid/icons/mountain';
import UtensilsCrossed from '@lucide/solid/icons/utensils-crossed';
import Landmark from '@lucide/solid/icons/landmark';
import Newspaper from '@lucide/solid/icons/newspaper';
import X from '@lucide/solid/icons/x';
import Bell from '@lucide/solid/icons/bell';
import CheckCheck from '@lucide/solid/icons/check-check';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import SearchIcon from '@lucide/solid/icons/search';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import UserPlus from '@lucide/solid/icons/user-plus';
import Heart from '@lucide/solid/icons/heart';
import AtSign from '@lucide/solid/icons/at-sign';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Star from '@lucide/solid/icons/star';
import MessageCircle from '@lucide/solid/icons/message-circle';
import { timeAgo, type FeedPost, type NotificationView, type StoryGroup } from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api, me, refreshCounts } from '../lib/session.ts';
import { errorMessage, useData } from '../lib/data.ts';
import { tap, toast } from '../lib/ui.ts';
import { AppHeader, DefaultActions, HeaderIcon, PageTitle } from '../components/chrome.tsx';
import { Async, Avatar, Chips, Empty, ErrorBox, Sheet, Spinner, Tabs } from '../components/ui.tsx';
import type { JSX } from '@solidjs/web';
import { CommentsPanel, PostCard } from '../components/cards.tsx';
import { pickAndUpload } from '../lib/images.ts';

const FILTERS = [
  { id: 'for-you', label: 'For You' },
  { id: 'following', label: 'Following' },
  { id: 'Nature', label: 'Nature' },
  { id: 'Travel', label: 'Travel' },
  { id: 'People', label: 'People' },
  { id: 'Events', label: 'Events' },
];

/** The design lists Sophie, Liam, Amara, Noah, then the Kaieteur account as "Explore". */
const STORY_ORDER = ['sophie', 'liam', 'amara', 'noah', 'kaieteur'];
const ordered = (groups: StoryGroup[]) => {
  const rank = (g: StoryGroup) => { const i = STORY_ORDER.indexOf(g.author.name.split(' ')[0].toLowerCase()); return i < 0 ? 99 : i; };
  return [...groups].sort((a, b) => rank(a) - rank(b));
};
const isOfficial = (g: StoryGroup) => g.author.name.split(' ')[0].toLowerCase() === 'kaieteur';

// Story circle: 2px forest ring with the photo filling it edge to edge, no gap (59px in total), so about six fit across a phone.
const RING = 'flex overflow-hidden rounded-full border-2 leading-none';
const ITEM = 'flex w-[60px] shrink-0 flex-col items-center gap-[6px]';
const LABEL = 'whitespace-nowrap text-center text-[13px] leading-none text-ink-900';

function StoriesRow() {
  const stories = useData(() => api().stories.list());
  const [busy, setBusy] = createSignal(false);
  async function addStory() {
    if (busy()) return;
    try {
      setBusy(true);
      const [url] = await pickAndUpload({ source: 'prompt' });
      if (!url) return;
      await api().stories.create(url);
      toast('Story shared. It disappears after 24 hours.');
      void stories.reload(true);
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  }
  return (
    <div class="flex gap-[7px] overflow-x-auto px-[16px] pb-3 pt-1 scrollbar-none">
      <button type="button" class={ITEM} onClick={addStory} aria-label="Add to your story">
        <span class="relative">
          <span class={`${RING} border-forest-600`}><Avatar src="/media/splash-falls.webp" name="Add story" size={55} /></span>
          <span class="absolute -bottom-0.5 -right-1 grid size-[24px] place-items-center rounded-full border-2 border-white bg-forest-700 text-white">{busy() ? <Spinner size={10} class="text-white" /> : <Plus size={13} />}</span>
        </span>
        <span class={LABEL}>Add Story</span>
      </button>
      <Show when={!stories.loading()} fallback={<For each={[1, 2, 3, 4]}>{() => <span class="skeleton size-[59px] shrink-0 rounded-full" />}</For>}>
        <For each={ordered(stories.data() ?? []).filter((g) => g.author.id !== me()?.id || g.stories.length)}>
          {(g: StoryGroup) => (
            <button type="button" class={ITEM} onClick={() => navigate(`/stories/${g.author.id}`)} aria-label={`${g.author.name}'s story${g.seen ? '' : ', new'}`}>
              <span class={`${RING} ${g.seen ? 'border-ink-500/30' : 'border-forest-600'}`}>
                <Avatar src={isOfficial(g) ? '/media/av-explore.webp' : g.author.avatar} name={g.author.name} size={55} />
              </span>
              <span class={LABEL}>{g.author.id === me()?.id ? 'You' : isOfficial(g) ? 'Explore' : g.author.name.split(' ')[0]}</span>
            </button>
          )}
        </For>
      </Show>
    </div>
  );
}

export function Feed() {
  const [filter, setFilter] = createSignal('for-you');
  const [items, setItems] = createSignal<FeedPost[]>([]);
  const [page, setPage] = createSignal(1);
  const [pages, setPages] = createSignal(1);
  const [loading, setLoading] = createSignal(true);
  const [more, setMore] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);
  let seq = 0;

  async function load(f: string, p: number) {
    const my = ++seq;
    p === 1 ? setLoading(true) : setMore(true);
    setError(null);
    try {
      const r = await api().feed(f, p);
      if (my !== seq) return;
      setItems(p === 1 ? r.items : [...items(), ...r.items.filter((x) => !items().some((y) => y.id === x.id))]);
      setPage(r.page);
      setPages(r.pages);
    } catch (e) {
      if (my === seq) setError(errorMessage(e));
    } finally {
      if (my === seq) { setLoading(false); setMore(false); }
    }
  }
  const change = (f: string) => { setFilter(f); setItems([]); void load(f, 1); };

  // Infinite scroll
  let sentinel!: HTMLDivElement;
  onSettled(() => {
    void load('for-you', 1);
    void refreshCounts();
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting && !loading() && !more() && !error() && page() < pages()) void load(filter(), page() + 1);
    }, { rootMargin: '400px' });
    io.observe(sentinel);
    return () => io.disconnect();
  });

  return (
    <div>
      <AppHeader actions={<DefaultActions avatar={false} />} />
      <div class="px-[1.15rem] pb-2.5 pt-1"><Chips items={FILTERS} value={filter()} onChange={change} /></div>
      <StoriesRow />
      <Show when={!error() || items().length} fallback={<ErrorBox message={error()!} onRetry={() => load(filter(), 1)} />}>
        <Show when={!loading()} fallback={<FeedSkeleton />}>
          <Show when={items().length} fallback={
            <Empty icon={<Newspaper size={28} />} title={filter() === 'following' ? 'Nothing from people you follow yet' : 'No posts here yet'}
              text={filter() === 'following' ? 'Follow travellers to see their stories and photos here.' : 'Be the first to share something.'}
              action={<button type="button" class="btn-primary btn-sm" onClick={() => navigate(filter() === 'following' ? '/explore' : '/create')}>{filter() === 'following' ? 'Find people' : 'Create a post'}</button>} />
          }>
            <div class="space-y-4 pb-4">
              <For each={items()}>{(p) => <PostCard post={p} onRemoved={(id) => setItems(items().filter((x) => x.id !== id))} />}</For>
            </div>
          </Show>
        </Show>
      </Show>
      <div ref={sentinel} class="grid h-16 place-items-center">
        <Show when={more()}><Spinner /></Show>
        <Show when={!loading() && items().length > 0 && page() >= pages()}><p class="text-xs text-ink-500">You're all caught up.</p></Show>
        <Show when={error() && items().length}><button type="button" class="text-sm text-forest-700" onClick={() => load(filter(), page() + 1)}>Couldn't load more. Retry</button></Show>
      </div>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div class="space-y-4" aria-hidden="true">
      <For each={[1, 2]}>
        {() => (
          <div class="mx-3 rounded-[1.5rem] bg-white p-4">
            <div class="flex items-center gap-3"><span class="skeleton size-11 rounded-full" /><span class="skeleton h-3.5 w-32 rounded-full" /></div>
            <div class="skeleton mt-4 h-3 w-4/5 rounded-full" />
            <div class="skeleton mt-3 aspect-[4/3] w-full rounded-2xl" />
          </div>
        )}
      </For>
    </div>
  );
}

export function PostDetail() {
  const id = here().params.id;
  const post = useData(() => api().posts.get(id));
  return (
    <div class="flex min-h-dvh flex-col">
      <AppHeader back="/" plain actions={<span />} />
      <Async data={post.data()} loading={post.loading()} error={post.error()} retry={() => post.reload()}>
        {(p: FeedPost) => (
          <>
            <PostCard post={p} flat onRemoved={() => back('/')} />
            <h2 class="px-4 pb-1 pt-4 font-sans text-sm font-semibold text-ink-700">Comments</h2>
            <div class="flex min-h-[50dvh] flex-1 flex-col"><CommentsPanel postId={p.id} /></div>
          </>
        )}
      </Async>
    </div>
  );
}

const STORY_MS = 5000;
export function StoryViewer() {
  const groups = useData(() => api().stories.list());
  const [gi, setGi] = createSignal(-1);
  const [si, setSi] = createSignal(0);
  const [paused, setPaused] = createSignal(false);
  const [elapsed, setElapsed] = createSignal(0);
  const list = () => (groups.data() ?? []).filter((g) => g.stories.length);
  const group = () => list()[gi()];
  const story = () => group()?.stories[si()];

  const start = () => {
    const i = list().findIndex((g) => g.author.id === here().params.userId);
    setGi(i);
    setSi(0);
  };
  let last = performance.now();
  let raf = 0;
  const tick = (t: number) => {
    const dt = t - last;
    last = t;
    if (gi() >= 0 && !paused() && story()) {
      const e = elapsed() + dt;
      if (e >= STORY_MS) next(); else setElapsed(e);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  onCleanup(() => cancelAnimationFrame(raf));

  createEffect(() => groups.data(), (d) => untrack(() => { if (d && gi() === -1) { start(); markViewed(); } }));
  const viewed = new Set<string>();
  const markViewed = () => {
    const s = story();
    if (s && !viewed.has(s.id)) { viewed.add(s.id); void api().stories.view(s.id).catch(() => {}); }
  };
  function next() {
    setElapsed(0);
    if (si() < group()!.stories.length - 1) setSi(si() + 1);
    else if (gi() < list().length - 1) { setGi(gi() + 1); setSi(0); }
    else return back('/');
    markViewed();
  }
  function prev() {
    setElapsed(0);
    if (si() > 0) setSi(si() - 1);
    else if (gi() > 0) { setGi(gi() - 1); setSi(0); }
  }

  return (
    <div class="fixed inset-0 z-50 bg-black text-white">
      <Show when={!groups.loading()} fallback={<div class="grid h-full place-items-center"><Spinner class="text-white" /></div>}>
        <Show when={groups.error()}><ErrorBox message={groups.error()!} onRetry={() => groups.reload()} /></Show>
        <Show when={story()} fallback={<Show when={groups.data()}><Empty icon={<X size={28} />} title="This story has expired" action={<button type="button" class="btn-primary btn-sm" onClick={() => back('/')}>Back to feed</button>} /></Show>}>
          <img src={mediaUrl(story()!.media)} alt={`Story by ${group()!.author.name}`} class="absolute inset-0 size-full object-cover" />
          <span class="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/60 to-transparent" />
          <div class="absolute inset-x-0 top-0 px-3 pt-safe">
            <div class="flex gap-1 pt-2">
              <For each={group()!.stories}>
                {(_, i) => (
                  <span class="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
                    <span class="block h-full bg-white" style={{ width: `${i() < si() ? 100 : i() === si() ? (elapsed() / STORY_MS) * 100 : 0}%` }} />
                  </span>
                )}
              </For>
            </div>
            <div class="mt-3 flex items-center gap-3">
              <Avatar src={group()!.author.avatar} name={group()!.author.name} size={38} />
              <p class="text-sm font-medium">{group()!.author.name} <span class="font-normal text-white/70">· {timeAgo(story()!.createdAt)}</span></p>
              <button type="button" class="ml-auto grid size-10 place-items-center" aria-label="Close story" onClick={() => back('/')}><X size={26} /></button>
            </div>
          </div>
          <button type="button" class="absolute bottom-0 left-0 top-24 w-1/3" aria-label="Previous" onClick={prev} />
          <button type="button" class="absolute bottom-0 right-0 top-24 w-2/3" aria-label="Next" onClick={next}
            onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)} />
          <Show when={group()!.author.id !== me()?.id}>
            <div class="absolute inset-x-0 bottom-0 flex gap-2 px-4 pb-safe">
              <button type="button" class="btn mb-4 w-full border border-white/50 bg-black/20 text-white backdrop-blur" onClick={async () => {
                try { const t = await api().threads.start(group()!.author.id); navigate(`/messages/${t.id}`); } catch (e) { toast(errorMessage(e), 'error'); }
              }}><MessageCircle size={18} /> Send message</button>
            </div>
          </Show>
        </Show>
      </Show>
    </div>
  );
}

const N_TABS = [
  { id: 'all', label: 'All' },
  { id: 'following', label: 'Following' },
  { id: 'mentions', label: 'Mentions' },
  { id: 'updates', label: 'Updates' },
] as const;
type NTab = (typeof N_TABS)[number]['id'];

const NOTE_BADGE: Record<string, { bg: string; icon: JSX.Element }> = {
  follow: { bg: 'bg-emerald-600', icon: <UserPlus size={11} /> },
  like: { bg: 'bg-rose-500', icon: <Heart size={11} fill="currentColor" /> },
  comment: { bg: 'bg-blue-500', icon: <MessageCircle size={11} /> },
  mention: { bg: 'bg-violet-500', icon: <AtSign size={11} /> },
  community: { bg: 'bg-emerald-600', icon: <Users size={11} /> },
  event: { bg: 'bg-forest-800', icon: <CalendarDays size={22} /> },
  tip: { bg: 'bg-amber-500', icon: <Star size={11} fill="currentColor" /> },
  marketplace: { bg: 'bg-amber-500', icon: <Star size={11} fill="currentColor" /> },
  moderation: { bg: 'bg-forest-800', icon: <Bell size={11} /> },
  system: { bg: 'bg-forest-800', icon: <Bell size={11} /> },
};

export function Notifications() {
  const [tab, setTab] = createSignal<NTab>('all');
  const list = useData(() => api().notifications.list(tab()), () => tab());
  async function readAll() {
    tap();
    try {
      await api().notifications.readAll();
      list.mutate((list.data() ?? []).map((n) => ({ ...n, read: true })));
      void refreshCounts();
      toast('All caught up.', 'info');
    } catch (e) { toast(errorMessage(e), 'error'); }
  }
  async function open(n: NotificationView) {
    if (!n.read) {
      list.mutate((list.data() ?? []).map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      void api().notifications.read(n.id).then(refreshCounts).catch(() => {});
    }
    if (n.link) navigate(n.link);
  }
  const [menu, setMenu] = createSignal(false);
  return (
    <div class="pb-4">
      <AppHeader back={false} actions={<>
        <HeaderIcon label="Search" onClick={() => navigate('/search')}><SearchIcon size={17} /></HeaderIcon>
        <HeaderIcon label="More options" onClick={() => setMenu(true)}><Ellipsis size={17} /></HeaderIcon>
      </>} />
      <PageTitle title="Notifications" text="Stay updated with new followers, messages and exciting content." />
      <div class="px-[1.15rem]"><Chips items={N_TABS.map((t) => ({ ...t }))} value={tab()} onChange={setTab} /></div>
      <Async data={list.data()} loading={list.loading()} error={list.error()} retry={() => list.reload()}>
        {(items: NotificationView[]) => (
          <Show when={items.length} fallback={<Empty icon={<Bell size={28} />} title="No notifications" text="When people interact with you, you'll see it here." />}>
            <div class="mt-2 divide-y divide-[#eceae4] px-[1.15rem]">
              <For each={items}>
                {(n) => {
                  const k = () => NOTE_BADGE[n.type] ?? NOTE_BADGE.system;
                  const who = () => (n.actor?.name && n.title.startsWith(n.actor.name) ? n.actor.name : null);
                  const headline = () => (who() ?? n.title);
                  const rest = () => (who() ? [n.title.slice(who()!.length).trim(), n.body].filter(Boolean).join(' ') : n.body);
                  return (
                    <button type="button" class="press flex w-full items-center gap-3 py-2.5 text-left" onClick={() => open(n)}>
                      <span class="relative shrink-0">
                        <Show when={n.actor || n.image && n.type !== 'event'} fallback={<span class="grid size-[2.9rem] place-items-center rounded-full bg-forest-800 text-white">{k().icon}</span>}>
                          <Avatar src={n.actor?.avatar ?? n.image} name={n.actor?.name ?? 'Kaieteur'} size={46} />
                        </Show>
                        <Show when={n.actor || n.image}>
                          <span class={`absolute -bottom-0.5 -right-0.5 grid size-[1.3rem] place-items-center rounded-full border-2 border-white text-white ${k().bg}`}>{k().icon}</span>
                        </Show>
                      </span>
                      <span class="min-w-0 flex-1">
                        <span class="flex items-baseline justify-between gap-2">
                          <span class="truncate text-[1rem] font-semibold text-ink-900">{headline()}</span>
                          <span class="flex shrink-0 items-center gap-1.5 text-[0.75rem] text-ink-500">{timeAgo(n.createdAt)}<Show when={!n.read}><span class="size-[0.45rem] rounded-full bg-emerald-600" aria-label="Unread" /></Show></span>
                        </span>
                        <span class="line-clamp-2 block text-[0.85rem] leading-snug text-ink-500">{rest()}</span>
                      </span>
                      <Show when={n.image && n.actor} fallback={<Show when={n.link}><ChevronRight size={15} class="shrink-0 text-ink-500" /></Show>}>
                        <img src={mediaUrl(n.image)} alt="" class="size-[2.9rem] shrink-0 rounded-[0.65rem] object-cover" />
                      </Show>
                    </button>
                  );
                }}
              </For>
            </div>
          </Show>
        )}
      </Async>
      <Sheet open={menu()} onClose={() => setMenu(false)} title="Notifications">
        <div class="grid gap-1 px-3 pb-5 pt-1">
          <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left" onClick={() => { setMenu(false); void readAll(); }}><CheckCheck size={20} /> Mark all as read</button>
          <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left" onClick={() => { setMenu(false); navigate('/settings/notifications'); }}><Bell size={20} /> Notification settings</button>
        </div>
      </Sheet>
    </div>
  );
}
