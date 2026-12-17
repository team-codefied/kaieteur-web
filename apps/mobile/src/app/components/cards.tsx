import { For, Show, createSignal } from 'solid-js';
import Heart from '@lucide/solid/icons/heart';
import MessageCircle from '@lucide/solid/icons/message-circle';
import Send from '@lucide/solid/icons/send';
import Bookmark from '@lucide/solid/icons/bookmark';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import MapPin from '@lucide/solid/icons/map-pin';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Users from '@lucide/solid/icons/users';
import Check from '@lucide/solid/icons/check';
import Flag from '@lucide/solid/icons/flag';
import Trash2 from '@lucide/solid/icons/trash';
import Link2 from '@lucide/solid/icons/link-horizontal';
import Star from '@lucide/solid/icons/star';
import Monitor from '@lucide/solid/icons/monitor';
import Lock from '@lucide/solid/icons/lock';
import Globe from '@lucide/solid/icons/globe';
import Clock from '@lucide/solid/icons/clock';
import {
  compact, formatDate, formatMoney, timeAgo, validateComment, APP_LIMITS,
  type CommentView, type CommunityView, type Destination, type EventView, type Experience, type FeedPost, type PersonView,
} from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { navigate } from '../lib/router.ts';
import { api, me } from '../lib/session.ts';
import { errorMessage, useData } from '../lib/data.ts';
import { shareLink, tap, toast } from '../lib/ui.ts';
import { Async, Avatar, Empty, Sheet, Spinner, Verified, useConfirm } from './ui.tsx';

// ── Posts ─────────────────────────────────────────────────────────────────
export function PostCard(props: { post: FeedPost; onRemoved?: (id: string) => void; flat?: boolean }) {
  const [liked, setLiked] = createSignal(props.post.liked);
  const [likes, setLikes] = createSignal(props.post.likes);
  const [shares, setShares] = createSignal(props.post.shares);
  const [saved, setSaved] = createSignal(props.post.saved);
  const [comments, setComments] = createSignal(props.post.comments);
  const [slide, setSlide] = createSignal(0);
  const [showComments, setShowComments] = createSignal(false);
  const [menu, setMenu] = createSignal(false);
  const [pop, setPop] = createSignal(false);
  const confirm = useConfirm();
  const p = () => props.post;

  async function toggleLike() {
    const next = !liked();
    tap();
    setLiked(next);
    setLikes(likes() + (next ? 1 : -1));
    if (next) { setPop(true); setTimeout(() => setPop(false), 320); }
    try {
      const r = await api().posts.like(p().id, next);
      setLikes(r.likes);
    } catch (e) {
      setLiked(!next);
      setLikes(likes() + (next ? -1 : 1));
      toast(errorMessage(e), 'error');
    }
  }

  async function toggleSave() {
    const next = !saved();
    tap();
    setSaved(next);
    try {
      await api().save('post', p().id, next);
      toast(next ? 'Saved to your collection.' : 'Removed from saved.', 'info');
    } catch (e) {
      setSaved(!next);
      toast(errorMessage(e), 'error');
    }
  }

  async function share() {
    if (!(await shareLink('Kaieteur', '/download', `${p().author.name} on Kaieteur: ${p().text.slice(0, 100)}`))) return;
    setShares(shares() + 1);
    try { setShares((await api().posts.share(p().id)).shares); } catch { setShares(shares() - 1); }
  }

  async function report() {
    setMenu(false);
    try {
      await api().report('post', p().id, 'Reported from the app');
      toast('Thanks. Our moderators will review this post.');
    } catch (e) { toast(errorMessage(e), 'error'); }
  }

  async function remove() {
    setMenu(false);
    if (!(await confirm.ask('Delete this post?', 'It will be removed from your profile and feeds. This can\'t be undone.', 'Delete post'))) return;
    try {
      await api().posts.remove(p().id);
      toast('Post deleted.');
      props.onRemoved?.(p().id);
    } catch (e) { toast(errorMessage(e), 'error'); }
  }

  let track!: HTMLDivElement;
  const onScroll = () => setSlide(Math.round(track.scrollLeft / track.clientWidth));

  return (
    <article class={props.flat ? 'bg-white' : 'mx-[0.9rem] overflow-hidden rounded-[1.25rem] border border-[#eeece6] bg-white shadow-[0_6px_18px_-14px_rgb(6_36_26/0.25)]'}>
      <header class="flex items-center gap-2.5 px-3.5 pb-1.5 pt-3.5">
        <button type="button" onClick={() => navigate(p().mine ? '/profile' : `/u/${p().author.username}`)} aria-label={`${p().author.name}'s profile`}>
          <Avatar src={p().author.avatar} name={p().author.name} size={42} />
        </button>
        <div class="min-w-0 flex-1">
          <p class="flex items-center gap-1 text-[1rem] font-semibold leading-tight text-ink-900">
            <span class="truncate">{p().author.name}</span><Show when={p().author.verified}><Verified /></Show>
          </p>
          <p class="text-[0.82rem] text-ink-500">@{p().author.username} · {timeAgo(p().createdAt)}</p>
        </div>
        <button type="button" class="grid size-9 place-items-center rounded-full text-ink-700" aria-label="Post options" onClick={() => setMenu(true)}><Ellipsis size={18} /></button>
      </header>
      <Show when={p().text}>
        <p class="selectable whitespace-pre-line px-3.5 text-[0.98rem] leading-snug text-ink-900">{p().text}</p>
      </Show>
      <Show when={p().location || p().feeling}>
        <p class="mt-1.5 flex items-center gap-1 px-3.5 text-[0.82rem] text-ink-500">
          <Show when={p().location}><MapPin size={13} class="text-forest-700" />{p().location}</Show>
          <Show when={p().feeling}><span class="text-ink-500">· feeling {p().feeling}</span></Show>
        </p>
      </Show>
      <Show when={p().media.length}>
        <div class="relative mt-2.5 px-2.5">
          <div ref={track} class="flex snap-x snap-mandatory overflow-x-auto rounded-[0.95rem] scrollbar-none" onScroll={onScroll} onDblClick={() => !liked() && toggleLike()}>
            <For each={p().media}>
              {(m, i) => <img src={mediaUrl(m)} alt={`Photo ${i() + 1} of ${p().media.length}`} loading="lazy" class="aspect-[1.85] w-full shrink-0 snap-center object-cover" />}
            </For>
          </div>
          <Show when={p().media.length > 1}>
            <span class="absolute right-5 top-2.5 rounded-full bg-black/50 px-2 py-0.5 text-[0.75rem] text-white">{slide() + 1}/{p().media.length}</span>
            <div class="mt-1.5 flex justify-center gap-1" aria-hidden="true">
              <For each={p().media}>{(_, i) => <span class={`size-[0.38rem] rounded-full ${i() === slide() ? 'bg-forest-800' : 'bg-ink-500/25'}`} />}</For>
            </div>
          </Show>
        </div>
      </Show>
      <div class="flex items-center gap-[1.15rem] px-3.5 pb-1 pt-2.5 text-ink-700">
        <button type="button" class="press flex items-center gap-1.5" aria-pressed={liked() ? 'true' : 'false'} aria-label={liked() ? 'Unlike' : 'Like'} onClick={toggleLike}>
          <Heart size={20} class={`${liked() ? 'fill-like text-like' : ''} ${pop() ? 'pop' : ''}`} />
          <span class={`text-[0.9rem] ${liked() ? 'font-medium text-like' : ''}`}>{compact(likes())}</span>
        </button>
        <button type="button" class="press flex items-center gap-1.5" aria-label="Comments" onClick={() => setShowComments(true)}>
          <MessageCircle size={20} /><span class="text-[0.9rem]">{compact(comments())}</span>
        </button>
        <button type="button" class="press flex items-center gap-1.5" aria-label="Share" onClick={share}>
          <Send size={19} /><span class="text-[0.9rem]">{compact(shares())}</span>
        </button>
        <button type="button" class="press ml-auto" aria-pressed={saved() ? 'true' : 'false'} aria-label={saved() ? 'Remove from saved' : 'Save'} onClick={toggleSave}>
          <Bookmark size={20} class={saved() ? 'fill-forest-700 text-forest-700' : ''} />
        </button>
      </div>
      <div class="space-y-1.5 px-3.5 pb-3.5 pt-1">
        <For each={p().previewComments}>
          {(c) => (
            <p class="flex items-center gap-1.5 text-[0.85rem]">
              <Avatar src={c.author.avatar} name={c.author.name} size={20} />
              <span class="font-semibold">{c.author.name}</span><span class="truncate text-ink-700">{c.text}</span>
            </p>
          )}
        </For>
        <Show when={comments() > 0}>
          <button type="button" class="text-[0.85rem] text-forest-700" onClick={() => setShowComments(true)}>View all {comments()} comments</button>
        </Show>
      </div>

      <CommentsSheet open={showComments()} postId={p().id} onClose={() => setShowComments(false)} onAdded={() => setComments(comments() + 1)} />
      <Sheet open={menu()} onClose={() => setMenu(false)}>
        <div class="grid gap-1 px-3 pb-5 pt-3">
          <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left" onClick={() => { setMenu(false); navigate(`/post/${p().id}`); }}><MessageCircle size={20} /> Open post</button>
          <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left" onClick={() => { setMenu(false); void share(); }}><Link2 size={20} /> Share link</button>
          <Show when={p().mine} fallback={<button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left text-red-600" onClick={report}><Flag size={20} /> Report post</button>}>
            <button type="button" class="press flex items-center gap-3 rounded-xl px-4 py-3.5 text-left text-red-600" onClick={remove}><Trash2 size={20} /> Delete post</button>
          </Show>
        </div>
      </Sheet>
      {confirm.view()}
    </article>
  );
}

export function CommentsSheet(props: { open: boolean; postId: string; onClose: () => void; onAdded: () => void }) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title="Comments" full>
      <CommentsPanel postId={props.postId} onAdded={props.onAdded} />
    </Sheet>
  );
}

export function CommentsPanel(props: { postId: string; onAdded?: () => void }) {
  const list = useData(() => api().posts.comments(props.postId));
  const [text, setText] = createSignal('');
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  async function send(e: SubmitEvent) {
    e.preventDefault();
    const value = (e.currentTarget as HTMLFormElement).querySelector('input')!.value;
    const errs = validateComment({ text: value });
    if (errs.text) return setError(errs.text);
    if (busy()) return;
    setBusy(true);
    try {
      const c = await api().posts.comment(props.postId, value);
      list.mutate([...(list.data() ?? []), c]);
      setText('');
      setError('');
      props.onAdded?.();
    } catch (er) { setError(errorMessage(er)); } finally { setBusy(false); }
  }
  return (
    <div class="flex h-full flex-col">
      <div class="min-h-0 flex-1 overflow-y-auto px-4">
        <Async data={list.data()} loading={list.loading()} error={list.error()} retry={() => list.reload()}>
          {(items: CommentView[]) => (
            <Show when={items.length} fallback={<Empty icon={<MessageCircle size={28} />} title="No comments yet" text="Start the conversation." />}>
              <ul class="space-y-4 py-2">
                <For each={items}>
                  {(c) => (
                    <li class="flex gap-3">
                      <Avatar src={c.author.avatar} name={c.author.name} size={36} />
                      <div class="min-w-0 rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 shadow-sm">
                        <p class="text-sm font-medium">{c.author.name} <span class="font-normal text-ink-500">· {timeAgo(c.createdAt)}</span></p>
                        <p class="selectable text-sm text-ink-700">{c.text}</p>
                      </div>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          )}
        </Async>
      </div>
      <form class="flex items-center gap-2 border-t border-line bg-cream-50 px-3 py-3" onSubmit={send}>
        <Avatar src={me()?.avatar} name={me()?.name} size={36} />
        <label class="flex-1">
          <span class="sr-only">Add a comment</span>
          <input class="field rounded-full py-2.5" placeholder="Add a comment…" maxlength={APP_LIMITS.comment} value={text()} aria-invalid={error() ? 'true' : 'false'}
            onInput={(e) => { setText(e.currentTarget.value); setError(''); }} />
        </label>
        <button type="submit" class="btn-primary btn-sm" disabled={busy()} aria-label="Post comment">{busy() ? <Spinner size={16} class="text-white" /> : <Send size={16} />}</button>
      </form>
      <Show when={error()}><p class="field-error px-4 pb-2" role="alert">{error()}</p></Show>
    </div>
  );
}

// ── People ────────────────────────────────────────────────────────────────
export function FollowButton(props: { person: PersonView; onChange?: (following: boolean) => void; small?: boolean }) {
  const [on, setOn] = createSignal(props.person.isFollowing);
  const [busy, setBusy] = createSignal(false);
  async function toggle() {
    if (busy()) return;
    const next = !on();
    tap();
    setOn(next);
    setBusy(true);
    try {
      await api().users.follow(props.person.id, next);
      props.onChange?.(next);
    } catch (e) {
      setOn(!next);
      toast(errorMessage(e), 'error');
    } finally { setBusy(false); }
  }
  return (
    <button type="button" class={`${on() ? 'btn-outline' : 'btn-primary'} ${props.small ? 'btn-sm' : 'btn-sm min-w-[6.5rem]'}`} aria-pressed={on() ? 'true' : 'false'} onClick={toggle}>
      {on() ? 'Following' : 'Follow'}
    </button>
  );
}

export function PersonRow(props: { person: PersonView }) {
  return (
    <div class="flex items-center gap-3 py-3">
      <button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => navigate(`/u/${props.person.username}`)}>
        <Avatar src={props.person.avatar} name={props.person.name} size={54} />
        <span class="min-w-0">
          <span class="flex items-center gap-1 font-medium text-ink-900"><span class="truncate">{props.person.name}</span><Show when={props.person.verified}><Verified /></Show></span>
          <span class="block truncate text-xs text-ink-500">@{props.person.username}</span>
          <span class="block truncate text-xs text-ink-700">{props.person.bio}</span>
        </span>
      </button>
      <Show when={!props.person.isMe}><FollowButton person={props.person} /></Show>
    </div>
  );
}

// ── Communities ───────────────────────────────────────────────────────────
export function JoinButton(props: { community: CommunityView; onChange?: (c: CommunityView) => void; light?: boolean; label?: string }) {
  const [state, setState] = createSignal({ joined: props.community.joined, requested: props.community.requested });
  const [busy, setBusy] = createSignal(false);
  async function toggle(e: MouseEvent) {
    e.stopPropagation();
    if (busy()) return;
    tap();
    setBusy(true);
    try {
      const leaving = state().joined || state().requested;
      const r = await api().membership.join(props.community.id, !leaving);
      setState({ joined: r.joined, requested: r.requested });
      props.onChange?.({ ...props.community, joined: r.joined, requested: r.requested, memberCount: r.memberCount });
      toast(r.joined ? `You joined ${props.community.name}.` : r.requested ? 'Request sent. An admin will review it.' : `You left ${props.community.name}.`, r.joined || r.requested ? 'ok' : 'info');
    } catch (er) { toast(errorMessage(er), 'error'); } finally { setBusy(false); }
  }
  return (
    <button type="button" disabled={busy()} onClick={toggle}
      class={`btn-sm !px-4 !py-[0.5rem] !text-[0.9rem] ${state().joined || state().requested ? 'btn-soft !bg-[#e6ebe7]' : props.light ? 'btn bg-forest-800/90 text-white ring-1 ring-white/40 backdrop-blur' : 'btn-primary !bg-forest-800'}`}
      aria-pressed={state().joined ? 'true' : 'false'}>
      {state().joined ? <>Joined <Check size={15} /></> : state().requested ? 'Requested' : props.community.privacy === 'private' ? 'Request' : (props.label ?? 'Join')}
    </button>
  );
}

const faces = ['/media/av-sophie.webp', '/media/av-liam.webp', '/media/av-amara.webp', '/media/av-noah.webp'];
export const Faces = (props: { n?: number; big?: boolean }) => (
  <span class="flex -space-x-2">
    <For each={faces.slice(0, props.n ?? 4)}>{(f) => <img src={f} alt="" class={`${props.big ? 'size-[1.7rem]' : 'size-[1.35rem]'} rounded-full border-[1.5px] border-white object-cover`} />}</For>
  </span>
);

export function CommunityRow(props: { community: CommunityView }) {
  const c = () => props.community;
  return (
    <div class="press flex cursor-pointer items-center gap-3 py-2.5" role="link" tabindex="0" onClick={() => navigate(`/communities/${c().slug}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/communities/${c().slug}`)}>
      <img src={mediaUrl(c().image)} alt="" loading="lazy" class="h-[4.4rem] w-[6.7rem] shrink-0 rounded-[0.9rem] object-cover" />
      <div class="min-w-0 flex-1">
        <p class="flex items-center gap-1 text-[1rem] font-semibold text-ink-900"><span class="truncate">{c().name}</span><Show when={c().privacy === 'private'}><Lock size={13} class="shrink-0 text-ink-500" /></Show></p>
        <p class="line-clamp-2 text-[0.82rem] leading-snug text-ink-500">{c().description}</p>
        <p class="mt-1 flex items-center gap-2 text-[0.78rem] text-ink-500"><Faces n={3} /> {compact(c().memberCount)} members</p>
      </div>
      <JoinButton community={c()} />
    </div>
  );
}

// ── Events ────────────────────────────────────────────────────────────────
export function RsvpButton(props: { event: EventView; onChange?: (e: EventView) => void }) {
  const [ev, setEv] = createSignal(props.event);
  const [busy, setBusy] = createSignal(false);
  const past = () => new Date(ev().endDate) < new Date();
  async function toggle(e: MouseEvent) {
    e.stopPropagation();
    if (busy() || past()) return;
    tap();
    setBusy(true);
    try {
      const r = await api().rsvp(ev().id, ev().rsvp === 'going' ? null : 'going');
      setEv(r);
      props.onChange?.(r);
      toast(r.rsvp === 'going' ? `You're going to ${r.title}!` : 'RSVP cancelled.', r.rsvp ? 'ok' : 'info');
    } catch (er) { toast(errorMessage(er), 'error'); } finally { setBusy(false); }
  }
  return (
    <Show when={!past()} fallback={<span class="rounded-full bg-cream-200 px-3 py-1.5 text-xs text-ink-500">Ended</span>}>
      <button type="button" class={`btn-sm !px-4 !py-[0.5rem] !text-[0.9rem] ${ev().rsvp === 'going' ? 'btn-soft !bg-[#e6ebe7]' : 'btn-primary !bg-forest-800'}`} disabled={busy() || ev().status === 'pending'} aria-pressed={ev().rsvp === 'going' ? 'true' : 'false'} onClick={toggle}>
        {ev().status === 'pending' ? 'In review' : ev().rsvp === 'going' ? <>Going <Check size={15} /></> : ev().goingCount >= ev().capacity ? 'Full' : 'Join'}
      </button>
    </Show>
  );
}

export function EventRow(props: { event: EventView }) {
  const e = () => props.event;
  return (
    <div class="press flex cursor-pointer items-center gap-3 py-2.5" role="link" tabindex="0" onClick={() => navigate(`/events/${e().slug}`)} onKeyDown={(k) => k.key === 'Enter' && navigate(`/events/${e().slug}`)}>
      <div class="relative shrink-0">
        <img src={mediaUrl(e().image)} alt="" loading="lazy" class="h-[5rem] w-[6.7rem] rounded-[0.9rem] object-cover" />
        <Show when={e().online}><span class="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[0.65rem] text-white"><Monitor size={11} /> Online</span></Show>
      </div>
      <div class="min-w-0 flex-1 space-y-0.5">
        <p class="truncate text-[1rem] font-semibold text-ink-900">{e().title}</p>
        <p class="flex items-center gap-1.5 text-[0.78rem] text-ink-500"><CalendarDays size={12} /> {formatDate(e().startDate)}</p>
        <p class="flex items-center gap-1.5 truncate text-[0.78rem] text-ink-500"><MapPin size={12} /> {e().online ? 'Online event' : `${e().location.name}, ${e().location.country}`}</p>
        <p class="flex items-center gap-1.5 text-[0.78rem] text-ink-500"><Users size={12} /> {e().goingCount} going</p>
      </div>
      <RsvpButton event={e()} />
    </div>
  );
}

// ── Explore ───────────────────────────────────────────────────────────────
export function SaveHeart(props: { kind: 'destination' | 'experience' | 'event'; id: string; saved: boolean; class?: string }) {
  const [on, setOn] = createSignal(props.saved);
  async function toggle(e: MouseEvent) {
    e.stopPropagation();
    const next = !on();
    tap();
    setOn(next);
    try {
      await api().save(props.kind, props.id, next);
    } catch (er) {
      setOn(!next);
      toast(errorMessage(er), 'error');
    }
  }
  return (
    <button type="button" class={`grid size-8 place-items-center rounded-full bg-black/25 backdrop-blur ${props.class ?? ''}`} aria-pressed={on() ? 'true' : 'false'} aria-label={on() ? 'Remove from saved' : 'Save'} onClick={toggle}>
      <Heart size={18} class={on() ? 'fill-like text-like' : 'text-white'} />
    </button>
  );
}

export function DestinationCard(props: { d: Destination & { saved?: boolean }; wide?: boolean }) {
  return (
    <div class={`press relative shrink-0 cursor-pointer overflow-hidden rounded-2xl ${props.wide ? 'h-48 w-full' : 'h-[11.7rem] w-[7.7rem]'}`} role="link" tabindex="0"
      onClick={() => navigate(`/destination/${props.d.slug}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/destination/${props.d.slug}`)}>
      <img src={mediaUrl(props.d.image)} alt="" loading="lazy" class="absolute inset-0 size-full object-cover" />
      <span class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <SaveHeart kind="destination" id={props.d.id} saved={!!props.d.saved} class="absolute right-2 top-2" />
      <span class="absolute inset-x-0 bottom-0 p-2.5 text-white">
        <span class="block text-[0.85rem] font-semibold leading-tight">{props.d.name}</span>
        <span class="block text-[0.72rem] text-white/80">{props.d.country}</span>
        <Show when={props.d.reviews > 0}><span class="mt-1 flex items-center gap-1 text-[0.7rem]"><MapPin size={10} /> {props.d.rating.toFixed(1)} ({compact(props.d.reviews)})</span></Show>
      </span>
    </div>
  );
}

export function ExperienceCard(props: { x: Experience & { saved?: boolean } }) {
  return (
    <div class="press relative h-[11.7rem] w-[7.7rem] shrink-0 cursor-pointer overflow-hidden rounded-2xl" role="link" tabindex="0"
      onClick={() => navigate(`/experience/${props.x.slug}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/experience/${props.x.slug}`)}>
      <img src={mediaUrl(props.x.image)} alt="" loading="lazy" class="absolute inset-0 size-full object-cover" />
      <span class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <SaveHeart kind="experience" id={props.x.id} saved={!!props.x.saved} class="absolute right-2 top-2" />
      <span class="absolute inset-x-0 bottom-0 p-2.5 text-white">
        <span class="block text-[0.85rem] font-semibold leading-tight">{props.x.title}</span>
        <Show when={props.x.interested > 0}><span class="mt-1 flex items-center gap-1 text-[0.7rem] text-white/85"><Users size={10} /> {compact(props.x.interested)} interested</span></Show>
      </span>
    </div>
  );
}

export const PrivacyIcon = (props: { audience: string }) => (props.audience === 'public' ? <Globe size={14} /> : props.audience === 'followers' ? <Users size={14} /> : <Lock size={14} />);
export const EventMeta = (props: { e: EventView }) => (
  <span class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
    <span class="flex items-center gap-1.5"><CalendarDays size={15} /> {formatDate(props.e.startDate)}</span>
    <span class="flex items-center gap-1.5"><Clock size={15} /> {new Date(props.e.startDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
    <span class="flex items-center gap-1.5"><Users size={15} /> {props.e.goingCount} going</span>
    <span>{formatMoney(props.e.price)}</span>
  </span>
);
