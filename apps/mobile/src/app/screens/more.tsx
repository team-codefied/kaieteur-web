import { For, Show, createSignal } from 'solid-js';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import User from '@lucide/solid/icons/user';
import Bookmark from '@lucide/solid/icons/bookmark';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Map from '@lucide/solid/icons/map';
import Megaphone from '@lucide/solid/icons/megaphone';
import Users from '@lucide/solid/icons/users';
import Settings from '@lucide/solid/icons/settings';
import CircleHelp from '@lucide/solid/icons/circle-question-mark';
import FileText from '@lucide/solid/icons/file-text';
import Shield from '@lucide/solid/icons/shield';
import LogOut from '@lucide/solid/icons/log-out';
import Bell from '@lucide/solid/icons/bell';
import Lock from '@lucide/solid/icons/lock';
import Globe from '@lucide/solid/icons/globe';
import PoundSterling from '@lucide/solid/icons/pound-sterling';
import Palette from '@lucide/solid/icons/palette';
import Trash2 from '@lucide/solid/icons/trash';
import Server from '@lucide/solid/icons/server';
import Info from '@lucide/solid/icons/info';
import MessageCircleMore from '@lucide/solid/icons/message-circle-more';
import BookOpen from '@lucide/solid/icons/book-open';
import Crown from '@lucide/solid/icons/crown';
import Eye from '@lucide/solid/icons/eye';
import MapPin from '@lucide/solid/icons/map-pin';
import CircleCheck from '@lucide/solid/icons/circle-check';
import Wifi from '@lucide/solid/icons/wifi';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import Briefcase from '@lucide/solid/icons/briefcase-business';
import Heart from '@lucide/solid/icons/heart';
import CloudDownload from '@lucide/solid/icons/cloud-download';
import UserSearch from '@lucide/solid/icons/user-search';
import MessageCircle from '@lucide/solid/icons/message-circle';
import Wrench from '@lucide/solid/icons/wrench';
import Link2 from '@lucide/solid/icons/link-horizontal';
import Moon from '@lucide/solid/icons/moon';
import Download from '@lucide/solid/icons/download';
import { isValid, validatePasswordChange, type UserSettings, CONTACT_EMAIL } from '@kaieteur/shared';
import { APP_VERSION, SITE_URL, apiUrl, hasApiOverride, platform, setApiUrlOverride } from '../lib/config.ts';
import { back, navigate } from '../lib/router.ts';
import { api, counts, me, signOut, updateMe } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { openExternal, toast } from '../lib/ui.ts';
import { AppHeader, HeaderIcon } from '../components/chrome.tsx';
import { Avatar, Field, Group, Logo, Row, Sheet, Spinner, Toggle, Verified, useConfirm } from '../components/ui.tsx';

function SubHeader(props: { title: string; backTo: string }) {
  return (
    <header class="sticky top-0 z-30 flex items-center gap-3 bg-cream-100/95 px-4 pb-3 pt-safe backdrop-blur">
      <HeaderIcon label="Back" onClick={() => back(props.backTo)}><ChevronLeft size={22} /></HeaderIcon>
      <h1 class="text-[1.8rem] text-forest-900">{props.title}</h1>
    </header>
  );
}

/** Asks, signs out, and says so if the server couldn't be reached (you stay signed in unless you choose to leave this device only). */
async function confirmSignOut(confirm: ReturnType<typeof useConfirm>) {
  if (!(await confirm.ask('Sign out?', 'You can sign back in at any time.', 'Sign out'))) return;
  if ((await signOut()) !== 'failed') return;
  if (await confirm.ask("Couldn't reach the server", 'Your session could not be ended online. Sign out on this device only? It stays active on the server until it expires.', 'Sign out here')) await signOut(false);
  else toast("You're still signed in. Check your connection and try again.", 'error');
}

const Soon = () => <span class="rounded-full bg-[#eceeea] px-2 py-0.5 text-[0.68rem] text-ink-500">Soon</span>;

export function More() {
  const confirm = useConfirm();
  const [premium, setPremium] = createSignal(false);
  const trips = useData(() => api().trips.list());
  const mine = useData(() => api().me.communities());
  const soon = (what: string) => toast(`${what} is coming after the beta.`, 'info');
  async function logout() {
    await confirmSignOut(confirm);
  }
  const sections: { title: string; rows: { icon: any; title: string; text: string; to?: string; ext?: string; soon?: string }[] }[] = [
    { title: 'Planning', rows: [
      { icon: <Briefcase size={18} />, title: 'My Trips', text: 'View and manage your trips', to: '/trips' },
      { icon: <Heart size={18} />, title: 'Saved Places', text: 'Your bookmarked destinations', to: '/saved' },
      { icon: <Map size={18} />, title: 'Itineraries', text: 'View your saved itineraries', to: '/trips' },
      { icon: <FileText size={18} />, title: 'Travel Documents', text: 'Keep your important documents handy', soon: 'Travel documents' },
      { icon: <CloudDownload size={18} />, title: 'Offline Maps', text: 'Download maps for offline use', soon: 'Offline maps' },
    ] },
    { title: 'Community', rows: [
      { icon: <Users size={18} />, title: 'My Communities', text: 'View your joined communities', to: '/communities' },
      { icon: <UserSearch size={18} />, title: 'Find People', text: 'Connect with fellow explorers', to: '/search' },
      { icon: <MessageCircle size={18} />, title: 'Messages', text: 'Your conversations', to: '/messages' },
    ] },
    { title: 'Explore', rows: [
      { icon: <CalendarDays size={18} />, title: 'Events', text: 'Discover upcoming events', to: '/events' },
      { icon: <Wrench size={18} />, title: 'Travel Tools', text: 'Currency converter, weather and more', soon: 'Travel tools' },
      { icon: <Map size={18} />, title: 'Travel Guides', text: 'Explore destination guides', to: '/explore' },
    ] },
    { title: 'Settings & Support', rows: [
      { icon: <Settings size={18} />, title: 'Settings', text: 'App preferences and privacy', to: '/settings' },
      { icon: <CircleHelp size={18} />, title: 'Help Center', text: 'Find answers to common questions', ext: '/support' },
    ] },
  ];
  return (
    <div class="px-[1.15rem] pb-8">
      <div class="-mx-[1.15rem]"><AppHeader /></div>
      <h1 class="text-[1.95rem] leading-tight text-ink-900">More</h1>
      <p class="mt-0.5 text-[0.9rem] text-ink-500">Everything you need in one place</p>
      <div class="mt-3 rounded-[1.1rem] border border-[#eeece6] bg-white/80 p-3">
        <button type="button" class="press flex w-full items-center gap-3 text-left" onClick={() => navigate('/profile')}>
          <Avatar src={me()?.avatar} name={me()?.name} size={52} />
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-1 text-[1.05rem] font-semibold">{me()?.name}<Show when={me()?.verified}><Verified /></Show></span>
            <span class="block text-[0.82rem] text-ink-500">@{me()?.username}</span>
          </span>
          <span class="flex items-center gap-0.5 text-[0.85rem]">View Profile <ChevronRight size={15} /></span>
        </button>
        <div class="mt-3 grid grid-cols-3 text-center">
          <div><p class="text-[1rem] font-semibold">{trips.data()?.length ?? '–'}</p><p class="text-[0.75rem] text-ink-500">Trips</p></div>
          <div class="border-x border-[#e3e1db]"><p class="text-[1rem] font-semibold">{mine.data()?.length ?? '–'}</p><p class="text-[0.75rem] text-ink-500">Communities</p></div>
          <div><p class="text-[1rem] font-semibold">{me()?.postsCount ?? '–'}</p><p class="text-[0.75rem] text-ink-500">Posts</p></div>
        </div>
      </div>
      <div class="mt-3 flex items-center gap-3 rounded-[0.9rem] bg-[#e4ece6] p-2.5">
        <span class="grid size-9 place-items-center rounded-[0.6rem] bg-forest-800 text-gold-300"><Crown size={18} /></span>
        <span class="min-w-0 flex-1"><span class="block text-[0.9rem] font-semibold leading-tight">Upgrade to Premium</span><span class="text-[0.72rem] text-ink-500">Unlock exclusive features, discounts and more</span></span>
        <button type="button" class="press shrink-0 rounded-full bg-forest-800 px-3.5 py-2 text-[0.82rem] font-medium text-white" onClick={() => setPremium(true)}>Get Premium</button>
      </div>
      <For each={sections}>
        {(sec) => (
          <Group title={sec.title}>
            <For each={sec.rows}>{(r) => <Row icon={r.icon} title={r.title} text={r.text} right={r.soon ? <Soon /> : undefined} onClick={() => (r.soon ? soon(r.soon) : r.ext ? openExternal(`${SITE_URL}${r.ext}`) : navigate(r.to!))} />}</For>
            <Show when={sec.title === 'Settings & Support'}><Row icon={<LogOut size={18} />} title="Log Out" text="Sign out from your account" onClick={logout} /></Show>
          </Group>
        )}
      </For>
      <p class="mt-5 text-center text-[0.72rem] text-ink-500">Kaieteur El Dorado · v{APP_VERSION}</p>
      {confirm.view()}
      <Sheet open={premium()} onClose={() => setPremium(false)} title="Premium">
        <div class="px-5 pb-6 text-sm text-ink-700">
          <p>Premium memberships aren't available during the beta, and nothing will be charged. We'll let you know when it launches.</p>
          <button type="button" class="btn-primary mt-5 w-full" onClick={() => setPremium(false)}>Got it</button>
        </div>
      </Sheet>
    </div>
  );
}

const LANGS: UserSettings['language'][] = ['English (UK)', 'English (US)', 'Español', 'Português', 'Français'];
const CURRENCIES: UserSettings['currency'][] = ['GBP', 'USD', 'GYD', 'EUR'];

export function SettingsScreen() {
  const [sheet, setSheet] = createSignal<'' | 'language' | 'currency' | 'appearance' | 'privacy' | 'location' | 'linked' | 'data'>('');
  const confirm = useConfirm();
  const s = () => me()!.settings;
  async function update(patch: Partial<UserSettings>) {
    const prev = me()!;
    updateMe({ ...prev, settings: { ...prev.settings, ...patch } });
    try { updateMe(await api().me.settings(patch)); } catch (e) { updateMe(prev); toast(errorMessage(e), 'error'); }
  }
  async function logout() {
    await confirmSignOut(confirm);
  }
  return (
    <div class="pb-6">
      <header class="sticky top-0 z-30 flex items-center gap-1.5 bg-paper/90 px-[1.15rem] pb-1 pt-safe backdrop-blur">
        <button type="button" class="press -ml-1 p-1" aria-label="Back" onClick={() => back('/profile')}><ChevronLeft size={22} /></button>
        <Logo />
        <div class="ml-auto flex items-center gap-2"><DefaultActionsBellAvatar /></div>
      </header>
      <div class="px-[1.15rem]">
        <h1 class="text-[1.95rem] leading-tight text-ink-900">Settings</h1>
        <p class="mt-0.5 text-[0.9rem] text-ink-500">Customize your experience</p>
        <div class="mt-3 flex items-center gap-3 rounded-[1.1rem] border border-[#eeece6] bg-white/80 p-3">
          <Avatar src={me()?.avatar} name={me()?.name} size={50} />
          <span class="min-w-0 flex-1"><span class="block truncate text-[1.02rem] font-semibold">{me()?.name}</span><span class="block truncate text-[0.8rem] text-ink-500">{me()?.email}</span><span class="block truncate text-[0.78rem] text-ink-500">{me()?.bio || `@${me()?.username}`}</span></span>
          <button type="button" class="press flex shrink-0 items-center gap-1 rounded-full bg-[#e6ebe7] px-3 py-2 text-[0.82rem] font-medium" onClick={() => navigate('/profile/edit')}>Edit Profile <ChevronRight size={13} /></button>
        </div>
        <Group title="Promote">
          <Row icon={<Megaphone size={18} />} title="Create Ad" text="Promote your page, trips or events" onClick={() => navigate('/ads/new')} />
        </Group>
        <Group title="Account">
          <Row icon={<User size={18} />} title="Personal Information" text="Update your name, email and contact details" onClick={() => navigate('/profile/edit')} />
          <Row icon={<Lock size={18} />} title="Password & Security" text="Manage your password and security settings" onClick={() => navigate('/settings/password')} />
          <Row icon={<Link2 size={18} />} title="Linked Accounts" text="Connect Google, Apple or other accounts" onClick={() => setSheet('linked')} />
          <Row icon={<Trash2 size={18} />} title="Delete Account" text="Permanently delete your account" onClick={() => navigate('/settings/delete')} />
        </Group>
        <Group title="Preferences">
          <Row icon={<Bell size={18} />} title="Notifications" text="Manage your notification preferences" onClick={() => navigate('/settings/notifications')} />
          <Row icon={<Globe size={18} />} title="Language" value={s().language} onClick={() => setSheet('language')} />
          <Row icon={<PoundSterling size={18} />} title="Currency" value={`${s().currency}`} onClick={() => setSheet('currency')} />
          <Row icon={<Moon size={18} />} title="Appearance" value="Light Mode" onClick={() => setSheet('appearance')} />
        </Group>
        <Group title="Privacy">
          <Row icon={<Shield size={18} />} title="Privacy Settings" text="Control your data and privacy" onClick={() => setSheet('privacy')} />
          <Row icon={<MapPin size={18} />} title="Location Permissions" text="Manage location access" onClick={() => setSheet('location')} />
          <Row icon={<Download size={18} />} title="Data & Download" text="Download your data" onClick={() => setSheet('data')} />
        </Group>
        <Group title="Support">
          <Row icon={<CircleHelp size={18} />} title="Help Center" text="Find answers to common questions" onClick={() => openExternal(`${SITE_URL}/support`)} />
          <Row icon={<MessageCircle size={18} />} title="Contact Support" text={CONTACT_EMAIL} onClick={() => openExternal(`${SITE_URL}/support`)} />
          <Row icon={<FileText size={18} />} title="Terms & Conditions" onClick={() => openExternal(`${SITE_URL}/terms`)} />
          <Row icon={<Shield size={18} />} title="Privacy Policy" onClick={() => openExternal(`${SITE_URL}/privacy`)} />
        </Group>
        <Group title="App">
          <Show when={import.meta.env.DEV}><Row icon={<Server size={18} />} title="Server address" text={apiUrl()} onClick={() => navigate('/settings/server')} /></Show>
        </Group>
        <button type="button" class="press mt-4 flex h-[2.7rem] w-full items-center justify-center gap-2 rounded-[0.9rem] bg-[#e4ece6] text-[0.95rem] font-medium" onClick={logout}><LogOut size={16} /> Log Out</button>
        <p class="mt-3 text-center text-[0.7rem] leading-snug text-ink-500">Version {APP_VERSION}<br />Explore More. Live Better.</p>
      </div>
      {confirm.view()}
      <Sheet open={sheet() === 'language'} onClose={() => setSheet('')} title="Language">
        <Choice items={LANGS} value={s().language} onPick={(v) => { void update({ language: v }); setSheet(''); if (!v.startsWith('English')) toast('Saved. Translations are coming soon; the app stays in English during the beta.', 'info'); }} />
      </Sheet>
      <Sheet open={sheet() === 'currency'} onClose={() => setSheet('')} title="Currency">
        <Choice items={CURRENCIES} value={s().currency} onPick={(v) => { void update({ currency: v }); setSheet(''); }} />
        <p class="px-5 pb-5 text-xs text-ink-500">Used as the default currency for events you create. Prices are not converted.</p>
      </Sheet>
      <Sheet open={sheet() === 'appearance'} onClose={() => setSheet('')} title="Appearance">
        <div class="px-5 pb-6 text-sm text-ink-700">
          <p>Kaieteur uses the light theme during the beta. Dark mode is planned.</p>
          <button type="button" class="btn-primary mt-5 w-full" onClick={() => setSheet('')}>OK</button>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'privacy'} onClose={() => setSheet('')} title="Privacy Settings">
        <div class="px-2 pb-5">
          <Row icon={<Eye size={18} />} title="Private account" text="Only followers see your followers-only posts" right={<Toggle checked={s().privateAccount} label="Private account" onChange={(v) => update({ privateAccount: v })} />} />
        </div>
      </Sheet>
      <Sheet open={sheet() === 'location'} onClose={() => setSheet('')} title="Location Permissions">
        <div class="px-2 pb-5">
          <Row icon={<MapPin size={18} />} title="Show location on profile" text="Your city appears on your public profile" right={<Toggle checked={s().showLocation} label="Show location" onChange={(v) => update({ showLocation: v })} />} />
          <p class="px-4 pt-2 text-xs text-ink-500">The app doesn't read your device location in the beta.</p>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'linked'} onClose={() => setSheet('')} title="Linked Accounts">
        <div class="px-5 pb-6 text-sm text-ink-700">
          <p>Signing in with Google, Apple or Facebook isn't available in the beta yet, so there is nothing to link. You sign in with your email and password.</p>
          <button type="button" class="btn-primary mt-5 w-full" onClick={() => setSheet('')}>OK</button>
        </div>
      </Sheet>
      <Sheet open={sheet() === 'data'} onClose={() => setSheet('')} title="Data & Download">
        <div class="px-5 pb-6 text-sm text-ink-700">
          <p>Self-service data export isn't available in the beta. To receive a copy of your data, email <a href={`mailto:${CONTACT_EMAIL}`} class="font-medium text-forest-700 underline">{CONTACT_EMAIL}</a> from your account address.</p>
          <button type="button" class="btn-primary mt-5 w-full" onClick={() => { setSheet(''); openExternal(`${SITE_URL}/support`); }}>Contact support</button>
        </div>
      </Sheet>
    </div>
  );
}

function DefaultActionsBellAvatar() {
  return (
    <>
      <HeaderIcon label="Notifications" dot={counts().notifications} onClick={() => navigate('/notifications')}><Bell size={17} /></HeaderIcon>
      <button type="button" class="press rounded-full" aria-label="Your profile" onClick={() => navigate('/profile')}><Avatar src={me()?.avatar} name={me()?.name} size={34} /></button>
    </>
  );
}

function Choice<T extends string>(props: { items: T[]; value: T; onPick: (v: T) => void }) {
  return (
    <div class="px-4 pb-4">
      <For each={props.items}>
        {(it) => (
          <button type="button" class="press flex w-full items-center justify-between rounded-xl px-3 py-3.5 text-left" onClick={() => props.onPick(it)}>
            {it}<Show when={props.value === it}><CircleCheck size={20} class="text-forest-700" /></Show>
          </button>
        )}
      </For>
    </div>
  );
}

export function NotificationSettings() {
  const n = () => me()!.settings.notifications;
  async function set(k: keyof UserSettings['notifications'], v: boolean) {
    const prev = me()!;
    const notifications = { ...prev.settings.notifications, [k]: v };
    updateMe({ ...prev, settings: { ...prev.settings, notifications } });
    try { updateMe(await api().me.settings({ notifications })); } catch (e) { updateMe(prev); toast(errorMessage(e), 'error'); }
  }
  const rows: { k: keyof UserSettings['notifications']; label: string }[] = [
    { k: 'likes', label: 'Likes' }, { k: 'comments', label: 'Comments' }, { k: 'follows', label: 'New followers' },
    { k: 'messages', label: 'Messages' }, { k: 'events', label: 'Events & reminders' }, { k: 'email', label: 'Email updates' },
  ];
  return (
    <div class="pb-10">
      <SubHeader title="Notifications" backTo="/settings" />
      <div class="px-4">
        <p class="flex gap-2 rounded-2xl bg-sand-200/60 p-3 text-xs text-ink-700"><Info size={16} class="shrink-0" /> Push notifications aren't connected in the beta. These choices control what appears in your in-app notifications and are saved for when push launches.</p>
        <Group>
          <For each={rows}>{(r) => <Row title={r.label} right={<Toggle checked={n()[r.k]} label={r.label} onChange={(v) => set(r.k, v)} />} />}</For>
        </Group>
      </div>
    </div>
  );
}

export function PasswordSettings() {
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [busy, setBusy] = createSignal(false);
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    const f = e.currentTarget as HTMLFormElement;
    const val = (n: string) => (f.elements.namedItem(n) as HTMLInputElement).value;
    const input = { current: val('current'), next: val('next'), confirm: val('confirm') };
    const errs = validatePasswordChange(input);
    setErrors(errs);
    if (!isValid(errs)) return;
    setBusy(true);
    try {
      await api().me.password(input);
      toast('Password changed.');
      back('/settings');
    } catch (er) { setErrors(fieldErrors(er)); if (!Object.keys(fieldErrors(er)).length) toast(errorMessage(er), 'error'); } finally { setBusy(false); }
  }
  return (
    <div class="pb-10">
      <SubHeader title="Change password" backTo="/settings" />
      <form class="space-y-4 px-4" onSubmit={submit} novalidate>
        <Field label="Current password" error={errors().current}><input name="current" class="field" type="password" autocomplete="current-password" aria-invalid={errors().current ? 'true' : 'false'} /></Field>
        <Field label="New password" error={errors().next} hint="At least 8 characters, with letters and a number."><input name="next" class="field" type="password" autocomplete="new-password" aria-invalid={errors().next ? 'true' : 'false'} /></Field>
        <Field label="Confirm new password" error={errors().confirm}><input name="confirm" class="field" type="password" autocomplete="new-password" aria-invalid={errors().confirm ? 'true' : 'false'} /></Field>
        <button type="submit" class="btn-primary w-full py-4" disabled={busy()}>{busy() ? <Spinner size={18} class="text-white" /> : 'Update password'}</button>
      </form>
    </div>
  );
}

export function DeleteAccount() {
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [ack, setAck] = createSignal(false);
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    const pw = ((e.currentTarget as HTMLFormElement).elements.namedItem('password') as HTMLInputElement).value;
    if (!pw) return setError('Enter your password to confirm.');
    setBusy(true);
    try {
      await api().me.remove(pw);
      toast('Your account and data have been deleted.', 'info');
      await signOut(false);
    } catch (er) { setError(fieldErrors(er).password ?? errorMessage(er)); } finally { setBusy(false); }
  }
  return (
    <div class="pb-10">
      <SubHeader title="Delete account" backTo="/settings" />
      <form class="space-y-4 px-4" onSubmit={submit} novalidate>
        <div class="rounded-2xl bg-red-50 p-4 text-sm text-red-800">
          <p class="font-medium">This will:</p>
          <ul class="mt-1 list-disc space-y-0.5 pl-5">
            <li>sign you out on all devices</li>
            <li>permanently delete your profile, posts, comments and likes</li>
            <li>delete your messages, photos, events, listings and trips</li>
          </ul>
          <p class="mt-2 text-xs">It happens straight away and cannot be reversed. Records of any orders are kept without your name.</p>
        </div>
        <Field label="Password" error={error()}><input name="password" class="field" type="password" autocomplete="current-password" aria-invalid={error() ? 'true' : 'false'} onInput={() => setError('')} /></Field>
        <label class="flex items-start gap-3 text-sm text-ink-700"><input type="checkbox" class="mt-0.5 size-5 accent-red-600" checked={ack()} onChange={(e) => setAck(e.currentTarget.checked)} /> I understand this can't be undone.</label>
        <button type="submit" class="btn w-full bg-red-600 py-4 text-white" disabled={busy() || !ack()}>{busy() ? <Spinner size={18} class="text-white" /> : 'Delete my account'}</button>
      </form>
    </div>
  );
}

export function ServerSettings() {
  const [value, setValue] = createSignal(apiUrl());
  const [status, setStatus] = createSignal<'' | 'testing' | 'ok' | 'fail'>('');
  const [error, setError] = createSignal('');
  const valid = (u: string) => /^https?:\/\/[^\s/]+(:\d+)?\/?$/.test(u.trim());
  async function test(u: string) {
    setStatus('testing');
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(`${u.trim().replace(/\/$/, '')}/api/health`, { signal: ctl.signal });
      clearTimeout(t);
      setStatus(r.ok ? 'ok' : 'fail');
      return r.ok;
    } catch { setStatus('fail'); return false; }
  }
  async function save(e: SubmitEvent) {
    e.preventDefault();
    // Read the field directly: signal writes are batched, so value() can lag behind fast input.
    const url = ((e.currentTarget as HTMLFormElement).elements.namedItem('api') as HTMLInputElement).value.trim();
    if (!valid(url)) return setError('Enter a URL like http://192.168.1.20:8787');
    setError('');
    if (!(await test(url))) return setError('Couldn\'t reach the API at that address.');
    setApiUrlOverride(url);
    toast('Server address saved.');
    location.reload();
  }
  return (
    <div class="pb-10">
      <SubHeader title="Server address" backTo="/settings" />
      <form class="space-y-4 px-4" onSubmit={save} novalidate>
        <p class="text-sm text-ink-700">Developer setting for the beta. Point the app at the demo API running on your computer. On a real phone, use your computer's local network address.</p>
        <Field label="API URL" error={error()}>
          <input name="api" class="field" inputmode="url" autocapitalize="none" value={value()} onInput={(e) => { setValue(e.currentTarget.value); setStatus(''); }} aria-invalid={error() ? 'true' : 'false'} />
        </Field>
        <Show when={status()}>
          <p class={`flex items-center gap-2 text-sm ${status() === 'ok' ? 'text-forest-700' : status() === 'fail' ? 'text-red-600' : 'text-ink-500'}`}>
            {status() === 'testing' ? <Spinner size={16} /> : <Wifi size={16} />}{status() === 'testing' ? 'Testing…' : status() === 'ok' ? 'Connected' : 'Not reachable'}
          </p>
        </Show>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" class="btn-outline" onClick={() => test(value())}>Test</button>
          <button type="submit" class="btn-primary">Save</button>
        </div>
        <Show when={hasApiOverride()}>
          <button type="button" class="btn-ghost w-full" onClick={() => { setApiUrlOverride(null); location.reload(); }}>Reset to default</button>
        </Show>
        <p class="text-xs text-ink-500">Platform: {platform}. Default for the Android emulator is http://10.0.2.2:8787.</p>
      </form>
    </div>
  );
}
