import { createSignal, For, Match, Show, Switch } from 'solid-js';
import type { JSX } from '@solidjs/web';
import Settings from '@lucide/solid/icons/settings';
import User from '@lucide/solid/icons/user';
import Palette from '@lucide/solid/icons/palette';
import Bell from '@lucide/solid/icons/bell';
import ShieldCheck from '@lucide/solid/icons/shield-check';
import UsersRound from '@lucide/solid/icons/users-round';
import ShoppingBag from '@lucide/solid/icons/shopping-bag';
import Radio from '@lucide/solid/icons/radio';
import Plug from '@lucide/solid/icons/plug';
import CreditCard from '@lucide/solid/icons/credit-card';
import UsersIcon from '@lucide/solid/icons/users';
import Server from '@lucide/solid/icons/server';
import Check from '@lucide/solid/icons/check';
import ChevronRight from '@lucide/solid/icons/chevron-right';
import Lock from '@lucide/solid/icons/lock';
import Mail from '@lucide/solid/icons/mail';
import Phone from '@lucide/solid/icons/phone';
import MapPin from '@lucide/solid/icons/map-pin';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import RotateCcw from '@lucide/solid/icons/rotate-ccw';
import UserPlus from '@lucide/solid/icons/user-plus';
import LogOut from '@lucide/solid/icons/log-out';
import MessageSquare from '@lucide/solid/icons/message-square';
import Globe from '@lucide/solid/icons/globe';
import Wrench from '@lucide/solid/icons/wrench';
import FileText from '@lucide/solid/icons/file-text';
import Headset from '@lucide/solid/icons/headset';
import Trash from '@lucide/solid/icons/trash';
import MailCheck from '@lucide/solid/icons/mail';
import { validatePasswordChange, validatePlatformSettings, validateProfile, isValid, type PlatformSettings, CONTACT_EMAIL } from '@kaieteur/shared';
import { api, me, signOut, updateMe } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { confirm, toast } from '../lib/ui.ts';
import { atLeast, here, setQuery } from '../lib/router.ts';
import { ADMIN_VERSION, apiUrl, SITE_URL } from '../lib/config.ts';
import { ago, date, dateTime, place, setDateFormat } from '../lib/format.ts';
import { Avatar, Badge, ErrorBox, Field, Modal, Notice, Panel, SkeletonRows, Toggle } from '../components/ui.tsx';
import { PageHeader, roleLabel } from '../components/shell.tsx';

type Section = 'general' | 'account' | 'appearance' | 'notifications' | 'privacy' | 'community' | 'marketplace' | 'streams' | 'integrations' | 'billing' | 'team' | 'system';
const SECTIONS: { id: Section; label: string; sub: string; icon: () => JSX.Element }[] = [
  { id: 'general', label: 'General', sub: 'Basic settings and platform details', icon: () => <Settings size={19} /> },
  { id: 'account', label: 'Account', sub: 'Profile, security and team access', icon: () => <User size={19} /> },
  { id: 'appearance', label: 'Appearance', sub: 'Branding, theme and customization', icon: () => <Palette size={19} /> },
  { id: 'notifications', label: 'Notifications', sub: 'Email, push and in-app alerts', icon: () => <Bell size={19} /> },
  { id: 'privacy', label: 'Privacy & Security', sub: 'Data, permissions and access control', icon: () => <ShieldCheck size={19} /> },
  { id: 'community', label: 'Community Settings', sub: 'Manage community features', icon: () => <UsersRound size={19} /> },
  { id: 'marketplace', label: 'Marketplace Settings', sub: 'Listings, orders and payments', icon: () => <ShoppingBag size={19} /> },
  { id: 'streams', label: 'Live Stream Settings', sub: 'Streaming preferences', icon: () => <Radio size={19} /> },
  { id: 'integrations', label: 'Integrations', sub: 'Connect third-party tools', icon: () => <Plug size={19} /> },
  { id: 'billing', label: 'Billing & Plans', sub: 'Subscription and payment details', icon: () => <CreditCard size={19} /> },
  { id: 'team', label: 'Team Management', sub: 'Invite and manage team members', icon: () => <UsersIcon size={19} /> },
  { id: 'system', label: 'System Settings', sub: 'Advanced configuration', icon: () => <Server size={19} /> },
];

const TIMEZONES = ['(GMT-04:00) Georgetown, Guyana', '(GMT-05:00) New York', '(GMT+00:00) London', '(GMT-03:00) Paramaribo', '(GMT-04:00) Port of Spain'];
const LANGUAGES = ['English (US)', 'English (UK)', 'Español', 'Português', 'Français'];
const DATE_FORMATS: PlatformSettings['dateFormat'][] = ['MMM D, YYYY', 'D MMM YYYY', 'YYYY-MM-DD'];

export default function SettingsScreen() {
  const initial = here().query.get('section') as Section | null;
  const [section, setSection] = createSignal<Section>(SECTIONS.some((s) => s.id === initial) ? initial! : 'general');
  const settings = useData(() => api.admin.settings.get());
  const isAdmin = () => atLeast(me()?.role, 'admin');
  const go = (s: Section) => {
    setSection(s);
    setQuery('section', s === 'general' ? null : s);
  };

  return (
    <>
      <PageHeader title="Settings" crumb="Settings" subtitle="Customize your platform, manage preferences and keep Kaieteur running smoothly." />
      <Show when={!isAdmin()}><div class="mb-4"><Notice>You're signed in as a moderator, so platform settings are read-only. You can still change your own account.</Notice></div></Show>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[270px_minmax(0,1fr)_320px]">
        <nav aria-label="Settings sections" class="panel h-fit p-2">
          <For each={SECTIONS}>
            {(s) => (
              <button type="button" aria-current={section() === s.id ? 'page' : undefined} class={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${section() === s.id ? 'bg-forest-100/70 ring-1 ring-forest-700/15' : 'hover:bg-cream-50'}`} onClick={() => go(s.id)}>
                <span class="text-forest-800">{s.icon()}</span>
                <span><span class="block text-[0.88rem] font-medium">{s.label}</span><span class="block text-xs text-ink-500">{s.sub}</span></span>
              </button>
            )}
          </For>
        </nav>

        <div class="min-w-0 space-y-4">
          <Show when={!settings.error()} fallback={<ErrorBox message={settings.error()!} onRetry={() => settings.reload()} />}>
            <Show when={settings.data()} fallback={<Panel><SkeletonRows rows={6} /></Panel>}>
              {(s) => {
                const saved = (next: PlatformSettings) => {
                  settings.mutate(next);
                  setDateFormat(next.dateFormat);
                };
                return (
                  <Switch>
                    <Match when={section() === 'general'}><General s={s()} onSaved={saved} readOnly={!isAdmin()} /></Match>
                    <Match when={section() === 'account'}><Account /></Match>
                    <Match when={section() === 'appearance'}><Appearance /></Match>
                    <Match when={section() === 'notifications'}><NotificationsInfo /></Match>
                    <Match when={section() === 'privacy'}><Privacy s={s()} onSaved={saved} readOnly={!isAdmin()} /></Match>
                    <Match when={section() === 'community'}><CommunityInfo /></Match>
                    <Match when={section() === 'marketplace'}><MarketplaceSettings s={s()} onSaved={saved} readOnly={!isAdmin()} /></Match>
                    <Match when={section() === 'streams'}><Info title="Live Stream Settings" body="Video streaming isn't connected in the beta. Streams are schedule records you manage under Live Streams; there are no encoder, recording or quality settings yet." link={['Open Live Streams', '/streams']} /></Match>
                    <Match when={section() === 'integrations'}><Integrations /></Match>
                    <Match when={section() === 'billing'}><Info title="Billing & Plans" body="Kaieteur is in beta and isn't billed. There is no subscription, invoice or payment method to manage yet." /></Match>
                    <Match when={section() === 'team'}><Team /></Match>
                    <Match when={section() === 'system'}><System s={s()} /></Match>
                  </Switch>
                );
              }}
            </Show>
          </Show>
        </div>

        <aside class="space-y-4 lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 2xl:col-span-1 2xl:block 2xl:space-y-4">
          <ProfileCard onEdit={() => go('account')} />
          <Panel title="Quick Settings">
            <ul class="space-y-1.5">
              <For each={[
                { label: 'Change Password', icon: <Lock size={16} />, to: 'account' as Section },
                { label: 'Two-Factor Authentication', icon: <ShieldCheck size={16} />, to: 'privacy' as Section },
                { label: 'Notification Preferences', icon: <Bell size={16} />, to: 'notifications' as Section },
                { label: 'Language & Region', icon: <Globe size={16} />, to: 'general' as Section },
                { label: 'Appearance', icon: <Palette size={16} />, to: 'appearance' as Section },
              ]}>
                {(q) => <li><button type="button" class="flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-[0.86rem] hover:bg-cream-50" onClick={() => { go(q.to); if (q.label === 'Language & Region') setTimeout(() => document.querySelector<HTMLSelectElement>('select[name=language]')?.focus(), 50); }}><span class="text-forest-800">{q.icon}</span><span class="flex-1 text-left">{q.label}</span><ChevronRight size={15} class="text-ink-500" /></button></li>}
              </For>
            </ul>
          </Panel>
          <Show when={me()?.role === 'owner'}>
            <section class="rounded-2xl border border-red-200 bg-red-50/60 p-5">
              <h2 class="font-sans text-[1.02rem] font-semibold text-red-700">Danger Zone</h2>
              <DeletePlatform />
              <ResetDemo />
            </section>
          </Show>
          <Panel title="Need Help?">
            <p class="text-[0.84rem] text-ink-700">Check our documentation or contact support for assistance with settings.</p>
            <p class="mt-1 text-[0.84rem]"><a href={`mailto:${CONTACT_EMAIL}`} class="font-medium text-forest-700 underline">{CONTACT_EMAIL}</a></p>
            <div class="mt-3 flex flex-wrap gap-2">
              <a href="#/help" class="btn-outline flex-1"><FileText size={15} /> View Documentation</a>
              <a href={`${SITE_URL}/contact`} target="_blank" rel="noopener" class="btn-primary flex-1"><Headset size={15} /> Contact Support</a>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}

// ── Sections ──────────────────────────────────────────────────────────
function SectionHead(props: { title: string; sub: string }) {
  return (
    <div class="mb-4">
      <h2 class="font-sans text-[1.1rem] font-semibold">{props.title}</h2>
      <p class="text-[0.84rem] text-ink-700">{props.sub}</p>
    </div>
  );
}

function Info(props: { title: string; body: string; link?: [string, string] }) {
  return (
    <Panel>
      <SectionHead title={props.title} sub="Not available in the beta" />
      <Notice>{props.body}</Notice>
      <Show when={props.link}>{(l) => <a href={`#${l()[1]}`} class="btn-outline mt-4">{l()[0]}</a>}</Show>
    </Panel>
  );
}

async function savePlatform(change: Partial<PlatformSettings>, onSaved: (s: PlatformSettings) => void, ok = 'Settings saved.'): Promise<Record<string, string> | null> {
  try {
    const next = await api.admin.settings.update(change);
    onSaved(next);
    toast(ok);
    return null;
  } catch (e) {
    const f = fieldErrors(e);
    if (!Object.keys(f).length) toast(errorMessage(e), 'error');
    return f;
  }
}

function General(props: { s: PlatformSettings; onSaved: (s: PlatformSettings) => void; readOnly: boolean }) {
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [busy, setBusy] = createSignal(false);
  let form!: HTMLFormElement;
  async function save(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(form);
    const s = (k: string) => String(fd.get(k) ?? '').trim();
    const change = { name: s('name'), tagline: s('tagline'), url: s('url'), timezone: s('timezone'), language: s('language'), dateFormat: s('dateFormat') as PlatformSettings['dateFormat'] };
    const v = validatePlatformSettings(change);
    if (change.url && !/^https?:\/\/[^\s]+$/.test(change.url)) v.url = 'Enter a full URL, starting with https://';
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setErrors((await savePlatform(change, props.onSaved)) ?? {});
    setBusy(false);
  }
  return (
    <>
      <Panel>
        <SectionHead title="General Settings" sub="Manage your platform information and basic preferences" />
        <form ref={form} novalidate class="grid gap-4 sm:grid-cols-2" onSubmit={save}>
          <fieldset disabled={props.readOnly} class="contents">
            <Field label="Platform Name" error={errors().name}><input name="name" class="field" defaultValue={props.s.name} aria-invalid={errors().name ? 'true' : undefined} /></Field>
            <Field label="Tagline" error={errors().tagline}><input name="tagline" class="field" defaultValue={props.s.tagline} /></Field>
            <Field label="Platform URL" error={errors().url} hint="This is your primary platform URL"><input name="url" type="url" class="field" defaultValue={props.s.url} aria-invalid={errors().url ? 'true' : undefined} /></Field>
            <Field label="Timezone" hint="Recorded for the platform. Times in this dashboard use your browser's time zone.">
              <select name="timezone" class="field" value={props.s.timezone}><For each={TIMEZONES.includes(props.s.timezone) ? TIMEZONES : [props.s.timezone, ...TIMEZONES]}>{(t) => <option value={t}>{t}</option>}</For></select>
            </Field>
            <Field label="Default Language" hint="Kaieteur is English-only in the beta.">
              <select name="language" class="field" value={props.s.language}><For each={LANGUAGES}>{(l) => <option value={l}>{l}</option>}</For></select>
            </Field>
            <Field label="Date Format" hint="Used for dates across this dashboard.">
              <select name="dateFormat" class="field" value={props.s.dateFormat}>
                <For each={DATE_FORMATS}>{(f) => <option value={f}>{f === 'MMM D, YYYY' ? 'Sep 21, 2026 (MMM DD, YYYY)' : f === 'D MMM YYYY' ? '21 Sep 2026 (D MMM YYYY)' : '2026-09-21 (YYYY-MM-DD)'}</option>}</For>
              </select>
            </Field>
          </fieldset>
          <div class="flex items-center justify-between gap-3 sm:col-span-2">
            <p class="text-xs text-ink-500">Last saved {dateTime(props.s.updatedAt)}</p>
            <Show when={!props.readOnly}><button type="submit" class="btn-primary" disabled={busy()}><Check size={15} /> {busy() ? 'Saving…' : 'Save Changes'}</button></Show>
          </div>
        </form>
      </Panel>
      <Preferences s={props.s} onSaved={props.onSaved} readOnly={props.readOnly} />
    </>
  );
}

type PrefKey = 'allowRegistration' | 'requireEmailVerification' | 'publicProfiles' | 'directMessaging' | 'enableNotifications' | 'maintenanceMode';
const PREFS: { key: PrefKey; label: string; sub: string; icon: () => JSX.Element; owner?: boolean; pending?: string }[] = [
  { key: 'allowRegistration', label: 'Allow User Registration', sub: 'Let new users create accounts on your platform', icon: () => <UserPlus size={18} /> },
  { key: 'requireEmailVerification', label: 'Require Email Verification', sub: 'Users must verify their email before accessing the platform', icon: () => <MailCheck size={18} />, pending: 'Not enforced yet: no email service is connected.' },
  { key: 'publicProfiles', label: 'Enable Public Profile Pages', sub: 'Allow user profiles to be visible to everyone', icon: () => <Globe size={18} /> },
  { key: 'directMessaging', label: 'Enable Direct Messaging', sub: 'Allow users to send private messages', icon: () => <MessageSquare size={18} /> },
  { key: 'enableNotifications', label: 'Enable Notifications', sub: 'Send in-app and email notifications', icon: () => <Bell size={18} />, pending: 'Saved only: email is not connected, and in-app alerts stay on.' },
  { key: 'maintenanceMode', label: 'Maintenance Mode', sub: 'Temporarily restrict access to the platform', icon: () => <Wrench size={18} />, owner: true },
];
const prefOn = (s: PlatformSettings, k: PrefKey) => s[k] ?? true;

function Preferences(props: { s: PlatformSettings; onSaved: (s: PlatformSettings) => void; readOnly: boolean; only?: (typeof PREFS)[number]['key'][] }) {
  const [busy, setBusy] = createSignal<string | null>(null);
  async function flip(p: (typeof PREFS)[number], on: boolean) {
    if (p.key === 'maintenanceMode' && on && !(await confirm({ title: 'Turn on maintenance mode?', body: 'Members can still browse, but they can\'t sign in or make any changes until you turn it off. Staff keep full access.', confirm: 'Turn on', danger: true }))) return;
    setBusy(p.key);
    await savePlatform({ [p.key]: on }, props.onSaved, `${p.label} ${on ? 'on' : 'off'}.`);
    setBusy(null);
  }
  return (
    <Panel>
      <SectionHead title="Platform Preferences" sub="Configure how your platform behaves" />
      <ul class="divide-y divide-line/70">
        <For each={PREFS.filter((p) => !props.only || props.only.includes(p.key))}>
          {(p) => (
            <li class="flex items-center gap-4 py-3">
              <span class="text-ink-700">{p.icon()}</span>
              <span class="flex-1"><span class="block text-[0.9rem] font-medium">{p.label}</span><span class="block text-xs text-ink-500">{p.sub}</span><Show when={p.pending}><span class="block text-[0.7rem] text-amber-700">{p.pending}</span></Show></span>
              <Toggle label={p.label} checked={prefOn(props.s, p.key)} disabled={props.readOnly || busy() === p.key || (p.owner && me()?.role !== 'owner')} onChange={(v) => void flip(p, v)} />
            </li>
          )}
        </For>
      </ul>
    </Panel>
  );
}

function Account() {
  const u = me()!;
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [pwErrors, setPwErrors] = createSignal<Record<string, string>>({});
  const [busy, setBusy] = createSignal(false);
  const [pwBusy, setPwBusy] = createSignal(false);
  let form!: HTMLFormElement;
  let pw!: HTMLFormElement;

  async function saveProfile(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(form);
    const input = { name: String(fd.get('name') ?? '').trim(), username: String(fd.get('username') ?? '').trim().toLowerCase(), bio: String(fd.get('bio') ?? '').trim(), location: String(fd.get('location') ?? '').trim() };
    const v = validateProfile(input);
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    try {
      updateMe(await api.me.update(input));
      toast('Profile updated.');
    } catch (err) {
      setErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) toast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }
  async function changePassword(e: SubmitEvent) {
    e.preventDefault();
    const fd = new FormData(pw);
    const input = { current: String(fd.get('current') ?? ''), next: String(fd.get('next') ?? ''), confirm: String(fd.get('confirm') ?? '') };
    const v = validatePasswordChange(input);
    setPwErrors(v);
    if (!isValid(v)) return;
    setPwBusy(true);
    try {
      await api.me.password(input);
      pw.reset();
      toast('Password changed.');
    } catch (err) {
      setPwErrors(fieldErrors(err));
      if (!Object.keys(fieldErrors(err)).length) toast(errorMessage(err), 'error');
    } finally {
      setPwBusy(false);
    }
  }
  return (
    <>
      <Panel>
        <SectionHead title="Your Profile" sub="How you appear to members and the team" />
        <form ref={form} novalidate class="grid gap-4 sm:grid-cols-2" onSubmit={saveProfile}>
          <Field label="Full name" error={errors().name}><input name="name" class="field" defaultValue={u.name} aria-invalid={errors().name ? 'true' : undefined} /></Field>
          <Field label="Username" error={errors().username}><input name="username" class="field" defaultValue={u.username} aria-invalid={errors().username ? 'true' : undefined} /></Field>
          <Field label="Location" error={errors().location}><input name="location" class="field" defaultValue={u.location} /></Field>
          <Field label="Email" hint="Ask the owner to change your sign-in email from Users."><input class="field" defaultValue={u.email} disabled /></Field>
          <Field label="Bio" error={errors().bio} class="sm:col-span-2"><textarea name="bio" class="field min-h-20">{u.bio}</textarea></Field>
          <div class="flex justify-end sm:col-span-2"><button type="submit" class="btn-primary" disabled={busy()}><Check size={15} /> {busy() ? 'Saving…' : 'Save profile'}</button></div>
        </form>
      </Panel>
      <Panel>
        <SectionHead title="Change Password" sub="Passwords are stored hashed, never in plain text" />
        <form ref={pw} novalidate class="grid gap-4 sm:grid-cols-3" onSubmit={changePassword}>
          <Field label="Current password" error={pwErrors().current}><input name="current" type="password" autocomplete="current-password" class="field" aria-invalid={pwErrors().current ? 'true' : undefined} /></Field>
          <Field label="New password" error={pwErrors().next}><input name="next" type="password" autocomplete="new-password" class="field" aria-invalid={pwErrors().next ? 'true' : undefined} /></Field>
          <Field label="Confirm new password" error={pwErrors().confirm}><input name="confirm" type="password" autocomplete="new-password" class="field" aria-invalid={pwErrors().confirm ? 'true' : undefined} /></Field>
          <div class="flex justify-end sm:col-span-3"><button type="submit" class="btn-primary" disabled={pwBusy()}><Lock size={15} /> {pwBusy() ? 'Changing…' : 'Change password'}</button></div>
        </form>
      </Panel>
    </>
  );
}

function Appearance() {
  const swatches = [['Forest', '#06241a'], ['Deep green', '#0d4335'], ['Gold', '#c9a15a'], ['Sand', '#f1e6cc'], ['Cream', '#f7f3ea'], ['Ink', '#1b1f1d']];
  return (
    <Panel>
      <SectionHead title="Appearance" sub="Branding used across the website, app and dashboard" />
      <div class="grid grid-cols-3 gap-3 sm:grid-cols-6">
        <For each={swatches}>{([n, c]) => <div><div class="h-14 rounded-xl ring-1 ring-line" style={{ background: c }} /><p class="mt-1 text-xs font-medium">{n}</p><p class="text-[0.7rem] text-ink-500">{c}</p></div>}</For>
      </div>
      <div class="mt-4 flex items-center gap-4 rounded-xl bg-cream-50 p-4">
        <img src="/media/emblem-192.webp" alt="" class="size-14" />
        <div><p class="font-display text-xl">KAIETEUR</p><p class="text-xs text-ink-500">DM Serif Display for headings, Inter for text</p></div>
      </div>
      <div class="mt-4"><Notice>The brand theme comes from the shared design tokens in the codebase. Changing colours, logos or a dark mode from here isn't available in the beta.</Notice></div>
    </Panel>
  );
}

function NotificationsInfo() {
  return (
    <Panel>
      <SectionHead title="Notifications" sub="How the team hears about things that need attention" />
      <ul class="divide-y divide-line/70 text-[0.88rem]">
        <li class="flex items-center justify-between py-3"><span><span class="block font-medium">In-app staff alerts</span><span class="text-xs text-ink-500">New reports, pending events, escalations and website messages</span></span><Badge value="active" label="On" /></li>
        <li class="flex items-center justify-between py-3"><span><span class="block font-medium">Email alerts</span><span class="text-xs text-ink-500">No email service is connected in the beta</span></span><Badge value="inactive" label="Not connected" /></li>
        <li class="flex items-center justify-between py-3"><span><span class="block font-medium">Push notifications</span><span class="text-xs text-ink-500">No push service is connected in the beta</span></span><Badge value="inactive" label="Not connected" /></li>
      </ul>
      <a href="#/notifications" class="btn-outline mt-4"><Bell size={15} /> Open notifications</a>
    </Panel>
  );
}

function Privacy(props: { s: PlatformSettings; onSaved: (s: PlatformSettings) => void; readOnly: boolean }) {
  const [busy, setBusy] = createSignal(false);
  async function revoke() {
    if (!(await confirm({ title: 'Sign out your other sessions?', body: 'Every other device or browser signed in to your account will be signed out. This one stays signed in.', confirm: 'Sign out others' }))) return;
    setBusy(true);
    try {
      const r = await api.admin.revokeOtherSessions();
      toast(r.revoked ? `${r.revoked} other session${r.revoked === 1 ? '' : 's'} signed out.` : 'No other sessions were signed in.');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Preferences s={props.s} onSaved={props.onSaved} readOnly={props.readOnly} only={['publicProfiles', 'directMessaging']} />
      <Panel>
        <SectionHead title="Your Sessions" sub="Where your account is signed in" />
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-outline" disabled={busy()} onClick={() => void revoke()}><LogOut size={15} /> Sign out other sessions</button>
          <button type="button" class="btn-outline" onClick={() => void signOut()}><LogOut size={15} /> Sign out here</button>
        </div>
        <ul class="mt-4 space-y-2 text-[0.84rem] text-ink-700">
          <li>Sessions last 30 days. Banning or deactivating someone signs them out everywhere.</li>
          <li>Two-Factor Authentication isn't available in the beta, so sign-in uses your password only.</li>
        </ul>
      </Panel>
    </>
  );
}

function CommunityInfo() {
  const d = useData(() => api.admin.communities.list({ tab: 'pending', pageSize: 1 }));
  return (
    <Panel>
      <SectionHead title="Community Settings" sub="How communities are created and approved" />
      <ul class="space-y-2 text-[0.86rem] text-ink-700">
        <li>Communities members create start as pending and need a moderator's approval before they're visible.</li>
        <li>Private communities send join requests to their owners; you can also answer them from Communities.</li>
        <li>Announcements go to every member as an in-app notification.</li>
      </ul>
      <a href="#/communities?tab=pending" class="btn-outline mt-4">Review pending communities<Show when={d.data()}>{(x) => <span class="rounded-full bg-cream-200 px-1.5 text-xs">{x().counts.pending ?? 0}</span>}</Show></a>
    </Panel>
  );
}

function MarketplaceSettings(props: { s: PlatformSettings; onSaved: (s: PlatformSettings) => void; readOnly: boolean }) {
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let input!: HTMLInputElement;
  async function save() {
    const v = validatePlatformSettings({ name: props.s.name, platformFeePercent: input.value === '' ? NaN : Number(input.value) });
    setError(v.platformFeePercent ?? '');
    if (v.platformFeePercent) return;
    setBusy(true);
    const f = await savePlatform({ platformFeePercent: Number(input.value) }, props.onSaved, 'Platform fee updated.');
    setError(f?.platformFeePercent ?? '');
    setBusy(false);
  }
  return (
    <Panel>
      <SectionHead title="Marketplace Settings" sub="Commission and order handling" />
      <div class="flex flex-wrap items-end gap-3">
        <Field label="Platform fee (%)" error={error()} hint="Used by Monetization to estimate fees. 0–50%."><input ref={input} type="number" min="0" max="50" step="0.5" class="field w-40" defaultValue={String(props.s.platformFeePercent)} disabled={props.readOnly} aria-invalid={error() ? 'true' : undefined} /></Field>
        <Show when={!props.readOnly}><button type="button" class="btn-primary mb-[1.35rem]" disabled={busy()} onClick={() => void save()}><Check size={15} /> {busy() ? 'Saving…' : 'Save fee'}</button></Show>
      </div>
      <div class="mt-2"><Notice tone="warn">No payment provider is connected, so the fee isn't charged. Orders move through placed → paid → shipped → completed as records only.</Notice></div>
    </Panel>
  );
}

function Integrations() {
  const items = [
    ['Payments', 'Card payments and seller payouts', 'Stripe or a local provider would go here'],
    ['Email', 'Sign-up, password reset and alert emails', 'No email service yet'],
    ['Push notifications', 'Phone alerts for the mobile app', 'Firebase / APNs not set up'],
    ['Video streaming', 'Live broadcasts and recordings', 'No streaming provider yet'],
    ['Maps', 'Interactive maps for destinations and events', 'Static images are used'],
  ];
  return (
    <Panel>
      <SectionHead title="Integrations" sub="Third-party services the platform can use" />
      <ul class="divide-y divide-line/70">
        <For each={items}>{([n, d, s]) => <li class="flex items-center justify-between gap-3 py-3"><span><span class="block text-[0.9rem] font-medium">{n}</span><span class="block text-xs text-ink-500">{d} · {s}</span></span><Badge value="inactive" label="Not connected" /></li>}</For>
      </ul>
      <p class="mt-3 text-xs text-ink-500">Connecting a service needs code and credentials on the server, so it can't be switched on from here.</p>
    </Panel>
  );
}

function Team() {
  const d = useData(() => api.admin.team());
  const isAdmin = () => atLeast(me()?.role, 'admin');
  return (
    <Panel>
      <div class="flex flex-wrap items-start justify-between gap-3">
        <SectionHead title="Team Management" sub="Everyone with moderator access or above" />
        <Show when={isAdmin()}><a href="#/users?new=1" class="btn-primary"><UserPlus size={15} /> Add team member</a></Show>
      </div>
      <Show when={!d.error()} fallback={<ErrorBox message={d.error()!} onRetry={() => d.reload()} />}>
        <Show when={d.data()} fallback={<SkeletonRows rows={4} />}>
          {(team) => (
            <ul class="divide-y divide-line/70">
              <For each={team()}>
                {(t) => (
                  <li class="flex items-center gap-3 py-3">
                    <Avatar src={t.avatar} name={t.name} size={38} />
                    <span class="min-w-0 flex-1"><span class="block font-medium">{t.name}{t.id === me()?.id ? ' (you)' : ''}</span><span class="block truncate text-xs text-ink-500">{t.email} · active {ago(t.lastActiveAt)}</span></span>
                    <Badge value={t.role} label={roleLabel(t.role)} />
                    <Show when={isAdmin() && t.id !== me()?.id}><a href={`#/users?id=${t.id}`} class="btn-outline btn-sm">Manage</a></Show>
                  </li>
                )}
              </For>
            </ul>
          )}
        </Show>
      </Show>
      <p class="mt-3 text-xs text-ink-500">Roles: moderators review content and reports; admins also manage users, the marketplace and settings; only the owner can appoint admins or turn on maintenance mode.</p>
    </Panel>
  );
}

function System(props: { s: PlatformSettings }) {
  return (
    <Panel>
      <SectionHead title="System Settings" sub="About this installation" />
      <dl class="grid gap-x-6 gap-y-3 text-[0.86rem] sm:grid-cols-2">
        <div><dt class="text-xs text-ink-500">Dashboard version</dt><dd class="font-medium">{ADMIN_VERSION}</dd></div>
        <div><dt class="text-xs text-ink-500">API server</dt><dd class="font-mono text-[0.8rem]">{apiUrl()}</dd></div>
        <div><dt class="text-xs text-ink-500">Website</dt><dd class="font-mono text-[0.8rem]">{SITE_URL}</dd></div>
        <div><dt class="text-xs text-ink-500">Settings last changed</dt><dd>{dateTime(props.s.updatedAt)}</dd></div>
        <div><dt class="text-xs text-ink-500">Maintenance mode</dt><dd>{props.s.maintenanceMode ? 'On' : 'Off'}</dd></div>
        <div><dt class="text-xs text-ink-500">Data store</dt><dd>Demo server (SQLite file)</dd></div>
      </dl>
      <div class="mt-4"><Notice>This beta runs against the demo API. Backups, logs and scaling settings belong to the production hosting, which isn't set up yet.</Notice></div>
    </Panel>
  );
}

function ProfileCard(props: { onEdit: () => void }) {
  return (
    <Panel title="Your Profile" action={<button type="button" class="btn-outline btn-sm" onClick={props.onEdit}>Edit Profile</button>}>
      <Show when={me()}>
        {(u) => (
          <>
            <div class="flex items-center gap-3">
              <Avatar src={u().avatar} name={u().name} size={56} />
              <span><span class="block text-[1.02rem] font-semibold">{u().name}</span><span class="text-[0.84rem] text-ink-500">{roleLabel(u().role)}</span></span>
            </div>
            <ul class="mt-4 space-y-2 text-[0.84rem] text-ink-700">
              <li class="flex items-center gap-2"><Mail size={15} class="text-ink-500" /> {u().email}</li>
              <Show when={u().phone}><li class="flex items-center gap-2"><Phone size={15} class="text-ink-500" /> {u().phone}</li></Show>
              <li class="flex items-center gap-2"><MapPin size={15} class="text-ink-500" /> {place(u().location, u().country)}</li>
              <li class="flex items-center gap-2"><CalendarDays size={15} class="text-ink-500" /> Joined {date(u().joinedAt)}</li>
            </ul>
          </>
        )}
      </Show>
    </Panel>
  );
}

function DeletePlatform() {
  const [open, setOpen] = createSignal(false);
  return (
    <>
      <button type="button" class="mt-3 flex w-full items-center gap-3 rounded-xl border border-red-200 bg-white px-4 py-3 text-left hover:bg-red-50" onClick={() => setOpen(true)}>
        <Trash size={18} class="text-red-600" />
        <span class="flex-1"><span class="block text-[0.88rem] font-semibold text-red-700">Delete Platform</span><span class="block text-xs text-red-600/80">This action cannot be undone</span></span>
        <ChevronRight size={16} class="text-red-600" />
      </button>
      <Show when={open()}>
        <Modal open title="Delete Platform" onClose={() => setOpen(false)}>
          <p class="text-[0.88rem]">The platform can't be deleted from this dashboard. Removing Kaieteur and its data is done by the person who manages the hosting.</p>
        </Modal>
      </Show>
    </>
  );
}

function ResetDemo() {
  const [busy, setBusy] = createSignal(false);
  async function reset() {
    if (!(await confirm({ title: 'Reset all demo data?', body: 'Every user, post, community, event, order and report goes back to the original demo data. Anything created since is deleted and everyone is signed out, including you.', confirm: 'Reset demo data', danger: true, typeToConfirm: 'RESET' }))) return;
    setBusy(true);
    try {
      await api.admin.reset('RESET');
      toast('Demo data reset. Please sign in again.');
      await signOut(false, 'Demo data was reset. Please sign in again.');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" class="mt-3 flex w-full items-center gap-3 rounded-xl border border-red-200 bg-white px-4 py-3 text-left hover:bg-red-50" disabled={busy()} onClick={() => void reset()}>
      <RotateCcw size={18} class="text-red-600" />
      <span class="flex-1"><span class="block text-[0.88rem] font-semibold text-red-700">Reset demo data</span><span class="block text-xs text-red-600/80">Restores the beta's sample data. This can't be undone.</span></span>
      <ChevronRight size={16} class="text-red-600" />
    </button>
  );
}
