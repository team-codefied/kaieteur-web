import { For, Show, createSignal, onSettled, untrack } from 'solid-js';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import MapPin from '@lucide/solid/icons/map-pin';
import Settings from '@lucide/solid/icons/settings';
import Share2 from '@lucide/solid/icons/share-2';
import Grid3x3 from '@lucide/solid/icons/grid-3x3';
import Bookmark from '@lucide/solid/icons/bookmark';
import Heart from '@lucide/solid/icons/heart';
import MessageCircle from '@lucide/solid/icons/message-circle';
import Camera from '@lucide/solid/icons/camera';
import Flag from '@lucide/solid/icons/flag';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import ImagePlus from '@lucide/solid/icons/image-plus';
import Check from '@lucide/solid/icons/check';
import {
  INTERESTS, compact, isValid, validateProfile,
  type Destination, type EventView, type Experience, type FeedPost, type PersonView,
} from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api, counts, me, updateMe } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { pickAndUpload } from '../lib/images.ts';
import { shareLink, tap, toast } from '../lib/ui.ts';
import { Async, Avatar, Empty, Field, Logo, Sheet, Spinner, Tabs, Verified } from '../components/ui.tsx';
import { DestinationCard, EventRow, ExperienceCard, FollowButton, PostCard } from '../components/cards.tsx';
import { HeaderIcon } from '../components/chrome.tsx';
import Bell from '@lucide/solid/icons/bell';

type ProfileUser = Pick<PersonView, 'id' | 'name' | 'username' | 'avatar' | 'cover' | 'bio' | 'location' | 'verified' | 'followers' | 'following' | 'postsCount' | 'interests'>;

function ProfileHeader(props: { user: ProfileUser; actions: any; topRight: any; backTo?: string; own?: boolean }) {
  return (
    <>
      <div class="relative h-[12.4rem]">
        <img src={mediaUrl(props.user.cover || '/media/story-rainforest-river.webp')} alt="" class="absolute inset-0 size-full object-cover" />
        <span class="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-transparent" />
        <Show when={props.own}><span class="pointer-events-none absolute bottom-[2.3rem] right-[1.4rem] -rotate-12 font-script text-[1.45rem] leading-[1.05] text-white/95 [text-shadow:0_1px_6px_rgb(0_0_0/0.4)]">Explore.<br />Connect.<br />Belong.</span></Show>
        <div class="absolute inset-x-0 top-0 flex items-center justify-between px-[1.15rem] pt-safe">
          <Show when={props.backTo} fallback={<Logo />}>
            <HeaderIcon label="Back" onClick={() => back(props.backTo!)}><ChevronLeft size={19} /></HeaderIcon>
          </Show>
          <div class="flex gap-2">{props.topRight}</div>
        </div>
      </div>
      <div class="relative -mt-7 rounded-t-[1.9rem] bg-paper px-[1.15rem]">
        <div class="flex items-start justify-between">
          <span class="relative -mt-[2.6rem] block">
            <span class="block rounded-full border-[3px] border-white shadow-sm"><Avatar src={props.user.avatar} name={props.user.name} size={84} /></span>
            <Show when={props.own}>
              <button type="button" class="press absolute bottom-0 right-0 grid size-[1.7rem] place-items-center rounded-full border-2 border-white bg-forest-800 text-white" aria-label="Change photo" onClick={() => navigate('/profile/edit')}><Camera size={13} /></button>
            </Show>
          </span>
          <div class="flex gap-2 pt-2.5">{props.actions}</div>
        </div>
        <h1 class="mt-2.5 flex items-center gap-1.5 text-[1.55rem] leading-tight text-ink-900">{props.user.name}<Show when={props.user.verified}><Verified /></Show></h1>
        <p class="text-[0.9rem] text-ink-500">@{props.user.username}</p>
        <Show when={props.user.location}><p class="mt-1.5 flex items-center gap-1 text-[0.85rem] text-ink-700"><MapPin size={13} class="text-forest-700" /> {props.user.location}</p></Show>
        <Show when={props.user.bio}><p class="selectable mt-1 text-[0.92rem] leading-snug text-ink-700">{props.user.bio}</p></Show>
        <Show when={props.user.interests.length}>
          <div class="-mx-[1.15rem] mt-3 flex gap-2 overflow-x-auto px-[1.15rem] scrollbar-none"><For each={props.user.interests}>{(i) => <span class="shrink-0 rounded-[0.6rem] bg-[#e6ebe7] px-3 py-[0.35rem] text-[0.8rem] text-forest-800">{i}</span>}</For></div>
        </Show>
        <div class="mt-4 grid grid-cols-3 text-center">
          <div><p class="text-[1.05rem] font-semibold text-ink-900">{compact(props.user.postsCount)}</p><p class="text-[0.8rem] text-ink-500">Posts</p></div>
          <div class="border-x border-[#e3e1db]"><p class="text-[1.05rem] font-semibold text-ink-900">{compact(props.user.followers)}</p><p class="text-[0.8rem] text-ink-500">Followers</p></div>
          <div><p class="text-[1.05rem] font-semibold text-ink-900">{compact(props.user.following)}</p><p class="text-[0.8rem] text-ink-500">Following</p></div>
        </div>
      </div>
    </>
  );
}

function ProfileTabs<T extends string>(props: { items: { id: T; label: string; icon: any }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" class="mt-3 flex border-b border-[#e3e1db]">
      <For each={props.items}>
        {(it) => (
          <button type="button" role="tab" aria-selected={props.value === it.id ? 'true' : 'false'} class={`press flex flex-1 items-center justify-center gap-1.5 border-b-2 py-2.5 text-[0.95rem] ${props.value === it.id ? 'border-forest-800 font-medium text-forest-800' : 'border-transparent text-ink-500'}`} onClick={() => props.onChange(it.id)}>{it.icon}{it.label}</button>
        )}
      </For>
    </div>
  );
}

function PostGrid(props: { posts: FeedPost[]; empty: any }) {
  const [open, setOpen] = createSignal<FeedPost | null>(null);
  return (
    <Show when={props.posts.length} fallback={props.empty}>
      <div class="grid grid-cols-3 gap-[0.3rem] px-[0.3rem] pt-[0.3rem]">
        <For each={props.posts}>
          {(p) => (
            <button type="button" class="relative aspect-square overflow-hidden rounded-[0.65rem] bg-cream-200" aria-label={p.text.slice(0, 60) || 'Post'} onClick={() => navigate(`/post/${p.id}`)}>
              <Show when={p.media[0]} fallback={<span class="block p-2 text-left text-xs leading-snug text-ink-700 line-clamp-5">{p.text}</span>}>
                <img src={mediaUrl(p.media[0])} alt="" loading="lazy" class="size-full object-cover" />
              </Show>
              <span class="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/55 to-transparent px-1.5 pb-1 pt-4 text-[0.75rem] font-medium text-white"><span class="flex items-center gap-1"><Heart size={11} fill="currentColor" /> {compact(p.likes)}</span><Show when={p.media.length > 1}><ImagePlus size={12} /></Show></span>
            </button>
          )}
        </For>
      </div>
      <Sheet open={!!open()} onClose={() => setOpen(null)}>{open() ? <PostCard post={open()!} flat /> : null}</Sheet>
    </Show>
  );
}

export function MyProfile() {
  const [tab, setTab] = createSignal<'posts' | 'saved' | 'liked'>('posts');
  const profile = useData(() => api().users.get(me()!.username), () => me()?.username);
  const saved = useData(() => (tab() === 'saved' ? api().me.saved() : Promise.resolve(null)), () => tab());
  const liked = useData(() => (tab() === 'liked' ? api().me.liked() : Promise.resolve(null)), () => tab());
  return (
    <div class="pb-8">
      <Async data={profile.data()} loading={profile.loading()} error={profile.error()} retry={() => profile.reload()}>
        {(d: { user: PersonView; posts: FeedPost[] }) => (
          <>
            <ProfileHeader user={{ ...d.user, ...me()! }}
              topRight={<>
                <HeaderIcon label="Settings" onClick={() => navigate('/settings')}><Settings size={17} /></HeaderIcon>
                <HeaderIcon label="Notifications" dot={counts().notifications} onClick={() => navigate('/notifications')}><Bell size={17} /></HeaderIcon>
              </>}
              own
              actions={<button type="button" class="press rounded-full bg-[#e6ebe7] px-4 py-[0.55rem] text-[0.92rem] font-medium text-ink-900" onClick={() => navigate('/profile/edit')}>Edit Profile</button>} />
            <ProfileTabs items={[{ id: 'posts', label: 'Posts', icon: <Grid3x3 size={15} /> }, { id: 'saved', label: 'Saved', icon: <Bookmark size={15} /> }, { id: 'liked', label: 'Liked', icon: <Heart size={15} /> }]} value={tab()} onChange={setTab} />
            <Show when={tab() === 'posts'}>
              <PostGrid posts={d.posts} empty={<Empty icon={<Camera size={28} />} title="Share your first moment" text="Photos and stories you post appear here." action={<button type="button" class="btn-primary btn-sm" onClick={() => navigate('/create')}>Create a post</button>} />} />
            </Show>
            <Show when={tab() === 'saved'}>
              <Async data={saved.data() ?? undefined} loading={saved.loading()} error={saved.error()} retry={() => saved.reload()}>
                {(s: { posts: FeedPost[]; destinations: Destination[]; experiences: Experience[]; events: EventView[] }) => <SavedLists s={s} />}
              </Async>
            </Show>
            <Show when={tab() === 'liked'}>
              <Async data={liked.data() ?? undefined} loading={liked.loading()} error={liked.error()} retry={() => liked.reload()}>
                {(ps: FeedPost[]) => <PostGrid posts={ps} empty={<Empty icon={<Heart size={28} />} title="No liked posts" text="Posts you like appear here." />} />}
              </Async>
            </Show>
          </>
        )}
      </Async>
    </div>
  );
}

function SavedLists(props: { s: { posts: FeedPost[]; destinations: Destination[]; experiences: Experience[]; events: EventView[] } }) {
  const total = () => props.s.posts.length + props.s.destinations.length + props.s.experiences.length + props.s.events.length;
  return (
    <Show when={total()} fallback={<Empty icon={<Bookmark size={28} />} title="Nothing saved yet" text="Tap the bookmark or heart on posts, places and experiences to save them." />}>
      <Show when={props.s.destinations.length || props.s.experiences.length}>
        <h2 class="px-4 pt-5 font-sans text-sm font-semibold text-ink-700">Places & experiences</h2>
        <div class="flex gap-3 overflow-x-auto px-4 pt-2 scrollbar-none">
          <For each={props.s.destinations}>{(d) => <DestinationCard d={{ ...d, saved: true }} />}</For>
          <For each={props.s.experiences}>{(x) => <ExperienceCard x={{ ...x, saved: true }} />}</For>
        </div>
      </Show>
      <Show when={props.s.events.length}>
        <h2 class="px-4 pt-5 font-sans text-sm font-semibold text-ink-700">Events</h2>
        <div class="divide-y divide-line px-4"><For each={props.s.events}>{(e) => <EventRow event={e} />}</For></div>
      </Show>
      <Show when={props.s.posts.length}>
        <h2 class="px-4 pt-5 font-sans text-sm font-semibold text-ink-700">Posts</h2>
        <PostGrid posts={props.s.posts} empty={null} />
      </Show>
    </Show>
  );
}

export function Saved() {
  const saved = useData(() => api().me.saved());
  return (
    <div class="min-h-dvh pb-8">
      <div class="flex items-center gap-3 px-4 pb-2 pt-safe">
        <HeaderIcon label="Back" onClick={() => back('/more')}><ChevronLeft size={22} /></HeaderIcon>
        <h1 class="text-3xl text-forest-900">Saved</h1>
      </div>
      <Async data={saved.data()} loading={saved.loading()} error={saved.error()} retry={() => saved.reload()}>
        {(s: { posts: FeedPost[]; destinations: Destination[]; experiences: Experience[]; events: EventView[] }) => <SavedLists s={s} />}
      </Async>
    </div>
  );
}

export function UserProfile() {
  const username = here().params.username;
  onSettled(() => { if (username === me()?.username) navigate('/profile', { replace: true }); });
  const data = useData(() => api().users.get(username));
  const [menu, setMenu] = createSignal(false);
  const [followers, setFollowers] = createSignal<number | null>(null);
  async function message(id: string) {
    try { const t = await api().threads.start(id); navigate(`/messages/${t.id}`); } catch (e) { toast(errorMessage(e), 'error'); }
  }
  async function report(id: string) {
    setMenu(false);
    try { await api().report('user', id, 'Reported from profile'); toast('Thanks. Our moderators will review this profile.'); } catch (e) { toast(errorMessage(e), 'error'); }
  }
  return (
    <div class="pb-8">
      <Async data={data.data()} loading={data.loading()} error={data.error()} retry={() => data.reload()}>
        {(d: { user: PersonView; posts: FeedPost[] }) => (
          <>
            <ProfileHeader user={{ ...d.user, followers: followers() ?? d.user.followers }} backTo="/"
              topRight={<>
                <HeaderIcon label="Share profile" onClick={() => shareLink(d.user.name, '/download', `${d.user.name} (@${d.user.username}) on Kaieteur`)}><Share2 size={19} /></HeaderIcon>
                <HeaderIcon label="More options" onClick={() => setMenu(true)}><Ellipsis size={19} /></HeaderIcon>
              </>}
              actions={<>
                <FollowButton person={d.user} onChange={(on) => setFollowers((followers() ?? d.user.followers) + (on ? 1 : -1))} />
                <button type="button" class="btn-outline btn-sm" onClick={() => message(d.user.id)} aria-label={`Message ${d.user.name}`}><MessageCircle size={16} /></button>
              </>} />
            <h2 class="px-4 pt-6 font-sans text-sm font-semibold text-ink-700">Posts</h2>
            <PostGrid posts={d.posts} empty={<Empty icon={<Camera size={28} />} title="No posts yet" text={`${d.user.name.split(' ')[0]} hasn't shared anything you can see.`} />} />
            <Sheet open={menu()} onClose={() => setMenu(false)}>
              <div class="px-3 pb-5 pt-3">
                <button type="button" class="press flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-red-600" onClick={() => report(d.user.id)}><Flag size={20} /> Report @{d.user.username}</button>
              </div>
            </Sheet>
          </>
        )}
      </Async>
    </div>
  );
}

export function ProfileEdit() {
  const u = untrack(me)!;
  let values = { name: u.name, username: u.username, bio: u.bio, location: u.location, interests: [...u.interests] };
  const [v, setV] = createSignal(values);
  const [avatar, setAvatar] = createSignal(u.avatar);
  const [cover, setCover] = createSignal(u.cover ?? '');
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [busy, setBusy] = createSignal(false);
  const [uploading, setUploading] = createSignal<'' | 'avatar' | 'cover'>('');
  const set = (k: keyof typeof values, val: unknown) => { values = { ...values, [k]: val }; setV(values); setErrors(validateProfile(values)); };

  async function pick(kind: 'avatar' | 'cover') {
    if (uploading()) return;
    setUploading(kind);
    try {
      const [url] = await pickAndUpload({ source: 'prompt' });
      if (url) (kind === 'avatar' ? setAvatar : setCover)(url);
    } catch (e) {
      if (!String((e as Error)?.message).toLowerCase().includes('cancel')) toast(errorMessage(e), 'error');
    } finally { setUploading(''); }
  }
  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    const errs = validateProfile(values);
    setErrors(errs);
    if (!isValid(errs)) return;
    setBusy(true);
    try {
      updateMe(await api().me.update({ ...values, avatar: avatar(), cover: cover() || undefined }));
      toast('Profile updated.');
      back('/profile');
    } catch (er) { setErrors(fieldErrors(er)); toast(errorMessage(er), 'error'); } finally { setBusy(false); }
  }
  const inv = (k: string) => (errors()[k] ? 'true' : 'false');
  return (
    <form class="min-h-dvh pb-10" onSubmit={save} novalidate>
      <header class="sticky top-0 z-30 flex items-center gap-3 bg-cream-100/95 px-4 pb-3 pt-safe backdrop-blur">
        <HeaderIcon label="Cancel" onClick={() => back('/profile')}><ChevronLeft size={22} /></HeaderIcon>
        <h1 class="flex-1 text-2xl text-forest-900">Edit Profile</h1>
        <button type="submit" class="btn-primary btn-sm" disabled={busy() || !!uploading()}>{busy() ? <Spinner size={16} class="text-white" /> : <>Save <Check size={16} /></>}</button>
      </header>
      <button type="button" class="relative block h-40 w-full overflow-hidden bg-cream-200" onClick={() => pick('cover')} aria-label="Change cover photo">
        <Show when={cover()}><img src={mediaUrl(cover())} alt="" class="size-full object-cover" /></Show>
        <span class="absolute inset-0 grid place-items-center bg-black/25 text-white">{uploading() === 'cover' ? <Spinner class="text-white" /> : <span class="flex items-center gap-2 text-sm"><ImagePlus size={20} /> Change cover</span>}</span>
      </button>
      <div class="-mt-12 px-4">
        <button type="button" class="relative rounded-full border-4 border-cream-100" onClick={() => pick('avatar')} aria-label="Change profile photo">
          <Avatar src={avatar()} name={v().name} size={96} />
          <span class="absolute inset-0 grid place-items-center rounded-full bg-black/35 text-white">{uploading() === 'avatar' ? <Spinner class="text-white" /> : <Camera size={24} />}</span>
        </button>
      </div>
      <div class="space-y-4 px-4 pt-4">
        <Field label="Full name" error={errors().name}><input class="field" value={v().name} autocomplete="name" aria-invalid={inv('name')} onInput={(e) => set('name', e.currentTarget.value)} /></Field>
        <Field label="Username" error={errors().username} hint="Lowercase letters, numbers, dots and underscores.">
          <div class="relative"><span class="absolute left-4 top-1/2 -translate-y-1/2 text-ink-500">@</span>
            <input class="field pl-8" value={v().username} autocapitalize="none" autocomplete="username" aria-invalid={inv('username')} onInput={(e) => set('username', e.currentTarget.value.toLowerCase())} />
          </div>
        </Field>
        <Field label="Bio" error={errors().bio} count={[v().bio.length, 160]}><textarea class="field min-h-24" value={v().bio} aria-invalid={inv('bio')} onInput={(e) => set('bio', e.currentTarget.value)} /></Field>
        <Field label="Location" error={errors().location}><input class="field" value={v().location} placeholder="City, Country" aria-invalid={inv('location')} onInput={(e) => set('location', e.currentTarget.value)} /></Field>
        <div>
          <span class="label">Interests</span>
          <div class="flex flex-wrap gap-2">
            <For each={INTERESTS}>
              {(i) => <button type="button" class="chip" aria-pressed={v().interests.includes(i.id) ? 'true' : 'false'} onClick={() => { tap(); set('interests', v().interests.includes(i.id) ? v().interests.filter((x) => x !== i.id) : [...v().interests, i.id]); }}>{i.id}</button>}
            </For>
          </div>
          <Show when={errors().interests}><p class="field-error">{errors().interests}</p></Show>
        </div>
      </div>
    </form>
  );
}
