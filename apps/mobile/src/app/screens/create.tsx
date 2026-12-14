import { For, Show, createSignal } from 'solid-js';
import X from '@lucide/solid/icons/x';
import ImagePlus from '@lucide/solid/icons/image-plus';
import Camera from '@lucide/solid/icons/camera';
import MapPin from '@lucide/solid/icons/map-pin';
import Smile from '@lucide/solid/icons/face-slightly-smiling';
import Globe from '@lucide/solid/icons/globe';
import Users from '@lucide/solid/icons/users';
import Lock from '@lucide/solid/icons/lock';
import Hash from '@lucide/solid/icons/hash';
import CircleCheck from '@lucide/solid/icons/circle-check';
import Trash2 from '@lucide/solid/icons/trash';
import ArrowRight from '@lucide/solid/icons/arrow-right';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import ChevronDown from '@lucide/solid/icons/chevron-down';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import Plus from '@lucide/solid/icons/plus';
import UserPlus from '@lucide/solid/icons/user-plus';
import Footprints from '@lucide/solid/icons/footprints';
import Link2 from '@lucide/solid/icons/link-horizontal';
import { APP_LIMITS, isValid, validatePost, type FeedPost, type PersonView } from '@kaieteur/shared';
import { mediaUrl } from '../lib/config.ts';
import { back, navigate, here } from '../lib/router.ts';
import { api, me } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { pickAndUpload } from '../lib/images.ts';
import { openExternal, shareLink, toast } from '../lib/ui.ts';
import { SITE_URL } from '../lib/config.ts';
import { PostCard } from '../components/cards.tsx';
import Check from '@lucide/solid/icons/check';
import Ellipsis from '@lucide/solid/icons/ellipsis';
import { HeaderIcon } from '../components/chrome.tsx';
import { Async, Avatar, Logo, Sheet, Spinner, Toggle } from '../components/ui.tsx';

const ACTIVITIES = ['hiking', 'travelling', 'exploring', 'eating', 'swimming', 'camping'];
const FEELINGS = ['happy', 'adventurous', 'grateful', 'relaxed', 'inspired', 'excited'];
const AUDIENCES = [
  { id: 'public', label: 'Public', text: 'Anyone on Kaieteur', icon: <Globe size={20} /> },
  { id: 'followers', label: 'Followers', text: 'People who follow you', icon: <Users size={20} /> },
  { id: 'private', label: 'Only me', text: 'Visible only to you', icon: <Lock size={20} /> },
];

export function CreatePost() {
  const storyMode = here().query.get('story') === '1';
  const [text, setText] = createSignal('');
  const [media, setMedia] = createSignal<string[]>([]);
  const [location, setLocation] = createSignal('');
  const [feeling, setFeeling] = createSignal('');
  const [tags, setTags] = createSignal('');
  const [audience, setAudience] = createSignal('public');
  const [activity, setActivity] = createSignal('');
  const [link, setLink] = createSignal('');
  const [community, setCommunity] = createSignal(true);
  const open = { get tag() { return sheet() === 'tag'; } };
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [uploading, setUploading] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [sheet, setSheet] = createSignal<'' | 'location' | 'feeling' | 'tags' | 'audience' | 'tag' | 'activity' | 'link'>('');

  async function add(source: 'camera' | 'gallery') {
    if (uploading()) return;
    const room = storyMode ? 1 : APP_LIMITS.postMedia - media().length;
    if (room <= 0) return toast(`You can add up to ${APP_LIMITS.postMedia} photos.`, 'error');
    setUploading(true);
    try {
      const urls = await pickAndUpload({ multiple: !storyMode && source === 'gallery', source });
      setMedia(storyMode ? urls.slice(0, 1) : [...media(), ...urls].slice(0, APP_LIMITS.postMedia));
      setErrors({});
    } catch (e) {
      if (!String((e as Error)?.message).toLowerCase().includes('cancel')) toast(errorMessage(e), 'error');
    } finally { setUploading(false); }
  }

  async function publish() {
    if (busy() || uploading()) return;
    if (storyMode) {
      if (!media()[0]) return setErrors({ media: 'Choose a photo for your story.' });
      setBusy(true);
      try {
        await api().stories.create(media()[0]);
        toast('Story shared. It disappears after 24 hours.');
        navigate('/', { replace: true });
      } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
      return;
    }
    const input = {
      text: text(), media: media(), location: location() || undefined, feeling: feeling() || undefined, activity: activity() || undefined, link: link() || undefined, audience: audience(),
      tags: tags().split(/[,\s#]+/).map((x) => x.trim()).filter(Boolean),
    };
    const errs = validatePost(input);
    setErrors(errs);
    if (!isValid(errs)) return;
    setBusy(true);
    try {
      const p = await api().posts.create(input);
      navigate(`/create/done/${p.id}`, { replace: true });
    } catch (e) {
      setErrors(fieldErrors(e));
      toast(errorMessage(e), 'error');
    } finally { setBusy(false); }
  }

  const aud = () => AUDIENCES.find((a) => a.id === audience())!;
  const canPost = () => (storyMode ? media().length > 0 : text().trim().length > 0 || media().length > 0);
  const room = () => (storyMode ? 1 : APP_LIMITS.postMedia) - media().length;
  const people = useData<PersonView[]>(async () => (open.tag ? ((await api().explore()).people) : []), () => open.tag);

  return (
    <div class="flex min-h-dvh flex-col bg-paper">
      <header class="sticky top-0 z-30 flex items-center gap-2 bg-paper/90 px-[1.15rem] pb-1 pt-safe backdrop-blur">
        <HeaderIcon label="Discard" onClick={() => back('/')}><ChevronLeft size={19} /></HeaderIcon>
        <Logo class="mx-auto" />
        <button type="button" class="press rounded-full bg-forest-800 px-[1.3rem] py-[0.62rem] text-[0.95rem] font-medium text-white disabled:opacity-50" disabled={!canPost() || busy() || uploading()} onClick={publish}>{busy() ? <Spinner size={16} class="text-white" /> : storyMode ? 'Share' : 'Post'}</button>
      </header>

      <div class="flex-1 px-[1.15rem] pb-6 pt-2">
        <h1 class="text-[1.95rem] leading-tight text-ink-900">{storyMode ? 'Add to Story' : 'Create Post'}</h1>
        <p class="mt-1 text-[0.9rem] leading-snug text-ink-500">{storyMode ? 'Share a moment that disappears after 24 hours.' : 'Share your journey, inspire others and be part of a global community.'}</p>

        <div class="mt-4 flex items-center gap-2.5">
          <Avatar src={me()?.avatar} name={me()?.name} size={40} />
          <div>
            <p class="text-[1rem] font-semibold leading-tight">{me()?.name}</p>
            <Show when={!storyMode}>
              <button type="button" class="mt-0.5 flex items-center gap-1 rounded-full bg-[#e6ebe7] px-2.5 py-[0.2rem] text-[0.8rem] text-forest-800" onClick={() => setSheet('audience')}>
                <span class="[&>svg]:size-3">{aud().icon}</span>{aud().label}<ChevronDown size={12} />
              </button>
            </Show>
          </div>
        </div>

        <Show when={!storyMode}>
          <label class="mt-3.5 block rounded-[1rem] border border-[#e3e1db] bg-white/70 p-3">
            <span class="sr-only">What's on your mind?</span>
            <textarea class="block h-[5.6rem] w-full resize-none bg-transparent text-[0.98rem] leading-snug outline-none placeholder:text-ink-500/80" placeholder="What's on your mind?" value={text()} maxlength={2200}
              onInput={(e) => { setText(e.currentTarget.value); setErrors({}); }} />
            <span class="block text-right text-[0.72rem] text-ink-500">{text().length}/2200</span>
          </label>
        </Show>

        <div class="mt-3 flex gap-2.5 overflow-x-auto scrollbar-none">
          <For each={media()}>
            {(m, i) => (
              <div class={`relative shrink-0 overflow-hidden rounded-[0.9rem] ${storyMode ? 'h-[12rem] w-[6.8rem]' : 'size-[7.5rem]'}`}>
                <img src={mediaUrl(m)} alt={`Selected photo ${i() + 1}`} class="size-full object-cover" />
                <button type="button" class="absolute right-1.5 top-1.5 grid size-[1.65rem] place-items-center rounded-full bg-white text-ink-900 shadow" aria-label={`Remove photo ${i() + 1}`} onClick={() => setMedia(media().filter((_, j) => j !== i()))}><X size={14} /></button>
              </div>
            )}
          </For>
          <Show when={room() > 0}>
            <button type="button" class={`press flex shrink-0 flex-col items-center justify-center gap-1.5 rounded-[0.9rem] bg-[#ecefea] text-center text-[0.85rem] leading-tight text-ink-900 ${storyMode ? 'h-[12rem] w-[6.8rem]' : 'size-[7.5rem]'}`} disabled={uploading()} onClick={() => add('gallery')}>
              <span class="grid size-8 place-items-center rounded-full bg-forest-800 text-white">{uploading() ? <Spinner size={16} class="text-white" /> : <Plus size={18} />}</span>
              {storyMode ? 'Choose photo' : <>Add Photos<br />or Videos</>}
            </button>
          </Show>
        </div>
        <Show when={!storyMode && media().length}><p class="mt-1.5 text-[0.75rem] text-ink-500">{media().length}/{APP_LIMITS.postMedia} photos</p></Show>
        <For each={Object.values(errors())}>{(m) => <p class="field-error" role="alert">{m}</p>}</For>

        <Show when={!storyMode}>
          <div class="mt-3 grid grid-cols-5 gap-2">
            <For each={[
              { icon: <ImagePlus size={20} />, label: 'Photo/Video', run: () => add('gallery'), on: media().length > 0 },
              { icon: <UserPlus size={20} />, label: 'Tag People', run: () => setSheet('tag'), on: false },
              { icon: <MapPin size={20} />, label: 'Location', run: () => setSheet('location'), on: !!location() },
              { icon: <Smile size={20} />, label: 'Feeling', run: () => setSheet('feeling'), on: !!feeling() },
              { icon: <Footprints size={20} />, label: 'Activity', run: () => setSheet('activity'), on: !!activity() },
            ]}>
              {(b) => <button type="button" class={`press flex flex-col items-center gap-1.5 rounded-[0.85rem] border px-1 py-2.5 text-[0.72rem] text-ink-900 ${b.on ? 'border-forest-800 bg-forest-100' : 'border-[#e8e6e0] bg-[#f1f2ee]'}`} onClick={b.run}><span class="text-forest-800">{b.icon}</span>{b.label}</button>}
            </For>
          </div>

          <h2 class="mt-5 text-[1.2rem] text-ink-900">Add Details</h2>
          <p class="text-[0.85rem] text-ink-500">Help others discover your post.</p>
          <div class="mt-2.5 divide-y divide-[#eceae4] overflow-hidden rounded-[1rem] border border-[#e8e6e0] bg-white/70">
            <For each={[
              { icon: <MapPin size={17} />, label: 'Add Location', value: location(), run: () => setSheet('location') },
              { icon: <Hash size={17} />, label: 'Add Tags', value: tags(), run: () => setSheet('tags') },
              { icon: <Link2 size={17} />, label: 'Add Link (Optional)', value: link(), run: () => setSheet('link') },
            ]}>
              {(r) => (
                <button type="button" class="press flex w-full items-center gap-3 px-3.5 py-[0.8rem] text-left" onClick={r.run}>
                  <span class="text-ink-900">{r.icon}</span>
                  <span class={`min-w-0 flex-1 truncate text-[0.95rem] ${r.value ? 'text-ink-900' : 'text-ink-500'}`}>{r.value || r.label}</span>
                  <ChevronRight size={16} class="shrink-0 text-ink-500" />
                </button>
              )}
            </For>
          </div>

          <h2 class="mt-5 text-[1.2rem] text-ink-900">Share to</h2>
          <div class="mt-2 space-y-3">
            <div class="flex items-center gap-3">
              <span class="grid size-9 place-items-center rounded-full bg-[#eceeea] text-ink-900"><Globe size={18} /></span>
              <span class="flex-1"><span class="block text-[0.95rem] font-medium leading-tight">Kaieteur Community</span><span class="text-[0.78rem] text-ink-500">Share with the Kaieteur community</span></span>
              <Toggle checked={community()} onChange={(v) => { setCommunity(v); if (!v) setAudience('private'); else if (audience() === 'private') setAudience('public'); }} label="Share with the Kaieteur community" />
            </div>
            <div class="flex items-center gap-3">
              <span class="grid size-9 place-items-center rounded-full bg-[#1877f2] text-white"><svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21z" /></svg></span>
              <span class="flex-1"><span class="block text-[0.95rem] font-medium leading-tight">Facebook</span><span class="text-[0.78rem] text-ink-500">Not connected yet. Coming after the beta.</span></span>
              <Toggle checked={false} onChange={() => {}} label="Share to Facebook (not available yet)" disabled />
            </div>
          </div>
        </Show>

        <button type="button" class="press mt-5 flex h-[3.1rem] w-full items-center justify-center rounded-full bg-forest-800 text-[1.05rem] font-medium text-white shadow-[0_10px_22px_-12px_rgb(13_67_53/0.9)] disabled:opacity-50" disabled={!canPost() || busy() || uploading()} onClick={publish}>
          {busy() ? <Spinner size={18} class="text-white" /> : storyMode ? 'Share story' : 'Post'}
        </button>
      </div>

      <Sheet open={sheet() === 'location'} onClose={() => setSheet('')} title="Add location">
        <InputSheet value={location()} placeholder="e.g. Kaieteur Falls, Guyana" onDone={(v) => { setLocation(v); setSheet(''); }} />
      </Sheet>
      <Sheet open={sheet() === 'tags'} onClose={() => setSheet('')} title="Add tags">
        <InputSheet value={tags()} placeholder="Nature, Adventure, Waterfalls" hint="Separate tags with commas. Tags help people find your post in feed filters." onDone={(v) => { setTags(v); setSheet(''); }} />
      </Sheet>
      <Sheet open={sheet() === 'link'} onClose={() => setSheet('')} title="Add a link">
        <InputSheet value={link()} placeholder="https://example.com" hint="Must start with https://" max={300} onDone={(v) => { setLink(v); setSheet(''); }} />
      </Sheet>
      <Sheet open={sheet() === 'activity'} onClose={() => setSheet('')} title="What are you doing?">
        <div class="grid grid-cols-2 gap-2 px-4 pb-6">
          <For each={ACTIVITIES}>{(f) => <button type="button" class="chip justify-center py-3" aria-pressed={activity() === f ? 'true' : 'false'} onClick={() => { setActivity(activity() === f ? '' : f); setSheet(''); }}>{f}</button>}</For>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'tag'} onClose={() => setSheet('')} title="Tag people">
        <div class="max-h-[55dvh] overflow-y-auto px-4 pb-6">
          <Async data={people.data()} loading={people.loading()} error={people.error()} retry={() => people.reload()} skeleton={<div class="grid place-items-center py-10"><Spinner /></div>}>
            {(list: PersonView[]) => (
              <div class="divide-y divide-line">
                <For each={list.filter((p) => !p.isMe)}>
                  {(p) => (
                    <button type="button" class="press flex w-full items-center gap-3 py-2.5 text-left" onClick={() => { setText((text().trim() + ' @' + p.username + ' ').trimStart()); setSheet(''); }}>
                      <Avatar src={p.avatar} name={p.name} size={38} />
                      <span class="flex-1"><span class="block text-[0.95rem] font-medium">{p.name}</span><span class="text-[0.8rem] text-ink-500">@{p.username}</span></span>
                    </button>
                  )}
                </For>
              </div>
            )}
          </Async>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'feeling'} onClose={() => setSheet('')} title="How are you feeling?">
        <div class="grid grid-cols-2 gap-2 px-4 pb-6">
          <For each={FEELINGS}>{(f) => <button type="button" class="chip justify-center py-3" aria-pressed={feeling() === f ? 'true' : 'false'} onClick={() => { setFeeling(feeling() === f ? '' : f); setSheet(''); }}>{f}</button>}</For>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'audience'} onClose={() => setSheet('')} title="Who can see this?">
        <div class="grid gap-2 px-4 pb-6">
          <For each={AUDIENCES}>
            {(a) => (
              <button type="button" class={`press flex items-center gap-3 rounded-2xl border bg-white p-4 text-left ${audience() === a.id ? 'border-forest-700' : 'border-transparent'}`} onClick={() => { setAudience(a.id); setSheet(''); }}>
                <span class="text-forest-700">{a.icon}</span>
                <span class="flex-1"><span class="block font-medium">{a.label}</span><span class="text-sm text-ink-500">{a.text}</span></span>
                <Show when={audience() === a.id}><CircleCheck size={20} class="text-forest-700" /></Show>
              </button>
            )}
          </For>
        </div>
      </Sheet>
    </div>
  );
}

function InputSheet(props: { value: string; placeholder: string; hint?: string; max?: number; onDone: (v: string) => void }) {
  let el!: HTMLInputElement;
  return (
    <form class="space-y-3 px-4 pb-6" onSubmit={(e) => { e.preventDefault(); props.onDone(el.value.trim().slice(0, props.max ?? 80)); }}>
      <input ref={el} class="field" value={props.value} placeholder={props.placeholder} maxlength={props.max ?? 80} aria-label={props.placeholder} />
      <Show when={props.hint}><p class="text-xs text-ink-500">{props.hint}</p></Show>
      <button type="submit" class="btn-primary w-full">Done</button>
    </form>
  );
}

const SHARE_TEXT = (p: FeedPost) => `On Kaieteur: ${p.text.slice(0, 100)}`;

function ShareIcon(props: { name: 'instagram' | 'facebook' | 'whatsapp' | 'link' | 'more' }) {
  switch (props.name) {
    case 'instagram': return <svg viewBox="0 0 24 24" class="size-6" aria-hidden="true"><defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75" /><stop offset=".35" stop-color="#fa7e1e" /><stop offset=".6" stop-color="#d62976" /><stop offset="1" stop-color="#4f5bd5" /></linearGradient></defs><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="url(#ig)" stroke-width="2" /><circle cx="12" cy="12" r="4.2" fill="none" stroke="url(#ig)" stroke-width="2" /><circle cx="17.2" cy="6.8" r="1.2" fill="#d62976" /></svg>;
    case 'facebook': return <svg viewBox="0 0 24 24" class="size-7" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1877f2" /><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21z" fill="#fff" /></svg>;
    case 'whatsapp': return <svg viewBox="0 0 24 24" class="size-7" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#25d366" /><path d="M12 5.5a6.4 6.4 0 0 0-5.5 9.7L5.6 18.4l3.3-.9A6.4 6.4 0 1 0 12 5.5zm3.6 8.9c-.2.5-1 .9-1.4 1-.4 0-.8.2-2.6-.5a8.5 8.5 0 0 1-3.2-2.9c-.5-.7-.9-1.500-.9-2.300 0-.8.4-1.200.6-1.400.2-.2.400-.2.500-.2h.4c.1 0 .3 0 .4.300l.6 1.500c.1.100 0 .3 0 .4l-.3.400c-.1.100-.2.300-.1.500.4.700 1 1.200 1.600 1.600.2.100.4.200.500.1l.7-.8c.1-.2.3-.2.500-.1l1.400.7c.2.100.3.200.3.300 0 .2 0 .6-.1.700z" fill="#fff" /></svg>;
    case 'link': return <Link2 size={22} />;
    default: return <Ellipsis size={22} />;
  }
}

export function Posted() {
  const id = here().params.id;
  const post = useData(() => api().posts.get(id));
  const site = (p: FeedPost) => encodeURIComponent(`${SITE_URL}/download`);
  const text = (p: FeedPost) => encodeURIComponent(SHARE_TEXT(p));
  async function copy() {
    try { await navigator.clipboard.writeText(`${SITE_URL}/download`); toast('Link copied to clipboard.'); } catch { toast('Copying isn\'t available on this device.', 'error'); }
  }
  return (
    <div class="flex min-h-dvh flex-col bg-paper">
      <header class="flex items-center px-[1.15rem] pb-1 pt-safe">
        <Logo class="mx-auto" />
        <button type="button" class="absolute right-[1.15rem] text-[1rem] font-medium text-forest-800" onClick={() => navigate('/', { replace: true })}>Done</button>
      </header>
      <Async data={post.data()} loading={post.loading()} error={post.error()} retry={() => post.reload()}>
        {(p: FeedPost) => (
          <div class="screen-enter px-[1rem] pb-6 text-center">
            <div class="relative mx-auto mt-3 grid h-[5.4rem] w-full place-items-center" aria-hidden="true">
              <span class="grid size-[4.4rem] place-items-center rounded-full bg-forest-800 text-white"><Check size={34} stroke-width={2.4} /></span>
              <For each={[['left-[18%] top-[14%]', 'bg-[#e7467d]'], ['left-[27%] top-[48%]', 'bg-[#2f6fdb]'], ['left-[35%] top-[6%]', 'bg-forest-800'], ['right-[30%] top-[8%]', 'bg-[#f2a33a]'], ['right-[22%] top-[44%]', 'bg-[#e7467d]'], ['right-[14%] top-[16%]', 'bg-forest-800']]}>
                {(c) => <span class={`absolute size-[0.42rem] rotate-12 rounded-[1px] ${c[0]} ${c[1]}`} />}
              </For>
            </div>
            <h1 class="mt-2 text-[1.75rem] leading-tight text-ink-900">Your post is live!</h1>
            <p class="mt-1 text-[0.88rem] text-ink-500">Thanks for sharing your journey with the Kaieteur community.</p>
            <div class="mt-3.5 overflow-hidden rounded-[1.1rem] border border-[#eeece6] bg-white text-left shadow-[0_6px_18px_-14px_rgb(6_36_26/0.25)]">
              <PostCard post={p} flat />
            </div>
            <h2 class="mt-5 text-[1.15rem] text-ink-900">Share your post</h2>
            <p class="text-[0.85rem] text-ink-500">Spread the beauty to more platforms.</p>
            <div class="mt-3 flex justify-between px-1">
              <For each={[
                { id: 'instagram', label: 'Instagram', run: () => shareLink('Kaieteur', '/download', SHARE_TEXT(p)) },
                { id: 'facebook', label: 'Facebook', run: () => openExternal(`https://www.facebook.com/sharer/sharer.php?u=${site(p)}`) },
                { id: 'whatsapp', label: 'WhatsApp', run: () => openExternal(`https://wa.me/?text=${text(p)}%20${site(p)}`) },
                { id: 'link', label: 'Copy Link', run: copy },
                { id: 'more', label: 'More', run: () => shareLink('Kaieteur', '/download', SHARE_TEXT(p)) },
              ] as const}>
                {(b) => (
                  <button type="button" class="press flex w-[4.3rem] flex-col items-center gap-1.5 text-[0.78rem] text-ink-700" onClick={() => b.run()}>
                    <span class="grid size-[3.1rem] place-items-center rounded-full border border-[#e3e1db] bg-white text-ink-900"><ShareIcon name={b.id} /></span>{b.label}
                  </button>
                )}
              </For>
            </div>
            <button type="button" class="press mt-5 h-[3.1rem] w-full rounded-full bg-forest-800 text-[1.02rem] font-medium text-white shadow-[0_10px_22px_-12px_rgb(13_67_53/0.9)]" onClick={() => navigate('/', { replace: true })}>View on Feed</button>
            <button type="button" class="press mt-2.5 h-[3.1rem] w-full rounded-full bg-[#e9ece7] text-[1.02rem] font-medium text-ink-900" onClick={() => navigate('/create', { replace: true })}>Create Another Post</button>
          </div>
        )}
      </Async>
    </div>
  );
}
