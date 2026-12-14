import { For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import FileText from '@lucide/solid/icons/file-text';
import Radio from '@lucide/solid/icons/radio';
import UsersRound from '@lucide/solid/icons/users-round';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import ShoppingBag from '@lucide/solid/icons/shopping-bag';
import Image from '@lucide/solid/icons/image';
import Video from '@lucide/solid/icons/video';
import UserPlus from '@lucide/solid/icons/user-plus';
import TriangleAlert from '@lucide/solid/icons/triangle-exclamation-point';
import Mail from '@lucide/solid/icons/mail';
import Receipt from '@lucide/solid/icons/receipt';
import type { ActivityItem, AdminStream } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useData } from '../lib/data.ts';
import { atLeast, canOpen, navigate } from '../lib/router.ts';
import { ago, compact, num } from '../lib/format.ts';
import { Badge, ErrorBox, Kpi, KpiSkeleton, LinkButton, Panel, SkeletonRows, Thumb, Empty } from '../components/ui.tsx';
import { BarChart, Donut, Legend } from '../components/charts.tsx';
import { BagSolid, BarsSolid, CalendarSolid, FileSolid, PeopleSolid, PersonSolid } from '../components/icons.tsx';
import { PageHeader } from '../components/shell.tsx';

export const ACTIVITY_ICON: Record<ActivityItem['kind'], () => JSX.Element> = {
  user: () => <UserPlus size={17} />, post: () => <FileText size={17} />, report: () => <TriangleAlert size={17} />, stream: () => <Radio size={17} />,
  community: () => <UsersRound size={17} />, event: () => <CalendarDays size={17} />, listing: () => <ShoppingBag size={17} />, order: () => <Receipt size={17} />, contact: () => <Mail size={17} />,
};
const ACTIVITY_TONE: Record<ActivityItem['kind'], string> = {
  user: 'bg-sand-200 text-gold-600', post: 'bg-sky-50 text-sky-700', report: 'bg-red-50 text-red-600', stream: 'bg-orange-50 text-orange-600',
  community: 'bg-indigo-50 text-indigo-600', event: 'bg-blue-50 text-blue-600', listing: 'bg-emerald-50 text-emerald-700', order: 'bg-violet-50 text-violet-600', contact: 'bg-cream-200 text-ink-700',
};

export function ActivityList(props: { items: ActivityItem[] }) {
  return (
    <Show when={props.items.length} fallback={<Empty title="No activity yet" />}>
      <ul class="divide-y divide-line/70">
        <For each={props.items}>
          {(a) => (
            <li>
              <a href={`#${a.link}`} class="flex items-center gap-3 py-2.5 hover:bg-cream-50/60">
                <span class={`grid size-8 shrink-0 place-items-center rounded-lg ${ACTIVITY_TONE[a.kind]}`}>{ACTIVITY_ICON[a.kind]()}</span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[0.86rem] font-medium">{a.title}</span>
                  <span class="block truncate text-xs text-ink-500">{a.detail}</span>
                </span>
                <span class="shrink-0 text-xs text-ink-500">{ago(a.at)}</span>
              </a>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

export default function Overview() {
  const o = useData(() => api.admin.overview());
  const isAdmin = () => atLeast(me()?.role, 'admin');
  const streams = useData(() => (isAdmin() ? api.admin.streams.list({ pageSize: 4 }) : Promise.resolve(null)));
  const first = () => me()?.name.split(' ')[0] ?? 'there';

  const actions = () =>
    [
      { label: 'Add User', icon: <PersonSolid size={30} />, to: '/users?new=1', module: 'users' },
      { label: 'Create Post', icon: <FileSolid size={30} />, to: '/content?new=1', module: 'content' },
      { label: 'Schedule Live Stream', icon: <Radio size={30} />, to: '/streams?new=1', module: 'streams' },
      { label: 'Create Event', icon: <CalendarSolid size={30} />, to: '/events?new=1', module: 'events' },
      { label: 'Manage Communities', icon: <PeopleSolid size={30} />, to: '/communities', module: 'communities' },
      { label: 'View Reports', icon: <BarsSolid size={30} />, to: '/analytics', module: 'analytics' },
    ].filter((a) => canOpen(me()?.role, a.module));

  return (
    <>
      <PageHeader title={`Welcome back, ${first()}`} subtitle="Here's what's happening on Kaieteur today" slogan="PEOPLE · PLACES · PURPOSE" />
      <Show when={o.error()}><ErrorBox message={o.error()!} onRetry={() => o.reload()} /></Show>

      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
        <Show when={o.data()} fallback={<KpiSkeleton count={6} />}>
          {(d) => (
            <>
              <Kpi icon={<PeopleSolid size={28} />} label="Total Users" value={d().kpis.users.value} change={d().kpis.users.change} spark={d().kpis.users.spark} />
              <Kpi icon={<FileSolid size={26} />} label="Total Posts" value={d().kpis.posts.value} change={d().kpis.posts.change} spark={d().kpis.posts.spark} />
              <Kpi icon={<Radio size={26} />} label="Live Streams" value={d().kpis.streams.value} change={d().kpis.streams.change} spark={d().kpis.streams.spark} />
              <Kpi icon={<PeopleSolid size={28} />} label="Communities" value={d().kpis.communities.value} change={d().kpis.communities.change} spark={d().kpis.communities.spark} />
              <Kpi icon={<CalendarSolid size={26} />} label="Events" value={d().kpis.events.value} change={d().kpis.events.change} spark={d().kpis.events.spark} />
              <Kpi icon={<BagSolid size={26} />} label="Marketplace" value={d().kpis.listings.value} change={d().kpis.listings.change} spark={d().kpis.listings.spark} />
            </>
          )}
        </Show>
      </div>
      <p class="mt-2 text-xs text-ink-500">Changes compare the last 30 days with the 30 days before.</p>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_1fr_1fr]">
        <Panel title="User Growth" action={<span class="text-xs text-ink-500">Total members · last 9 months</span>}>
          <Show when={o.data()} fallback={<div class="skeleton h-52" />}>{(d) => <BarChart data={d().userGrowth} ariaLabel="Total members by month" />}</Show>
        </Panel>
        <Panel title="Active Users">
          <Show when={o.data()?.activeUsers} fallback={<div class="skeleton h-44" />}>
            {(a) => (
              <div class="flex flex-wrap items-center gap-5">
                <Donut size={150} center={compact(a().total)} sub="Total" data={[
                  { label: 'Online', value: a().online, color: '#0b3326' },
                  { label: 'Active this week', value: a().recent, color: '#a8bdb9' },
                  { label: 'Inactive', value: a().inactive, color: '#e3ddd0' },
                ]} />
                <div class="min-w-40 flex-1">
                  <Legend vertical items={[
                    { name: 'Online now', color: '#0b3326', value: num(a().online) },
                    { name: 'Active this week', color: '#a8bdb9', value: num(a().recent) },
                    { name: 'Inactive', color: '#e3ddd0', value: num(a().inactive) },
                  ]} />
                  <p class="mt-3 text-xs text-ink-500">"Online" means active in the last 15 minutes.</p>
                </div>
              </div>
            )}
          </Show>
        </Panel>
        <Panel title="Content Overview" action={<span class="text-xs text-ink-500">All time</span>}>
          <Show when={o.data()?.content} fallback={<SkeletonRows rows={4} height={30} />}>
            {(c) => (
              <ul class="space-y-1">
                <For each={[
                  { label: 'Text Posts', value: c().text, icon: <FileText size={17} />, tone: 'bg-cream-200 text-ink-700', to: '/content?type=text' },
                  { label: 'Images', value: c().images, icon: <Image size={17} />, tone: 'bg-red-50 text-red-600', to: '/content?type=image' },
                  { label: 'Videos', value: c().videos, icon: <Video size={17} />, tone: 'bg-orange-50 text-orange-600', to: '/content?type=video' },
                  { label: 'Live Streams', value: c().streams, icon: <Radio size={17} />, tone: 'bg-rose-50 text-rose-600', to: '/content?type=live' },
                ]}>
                  {(r) => (
                    <li>
                      <a href={`#${r.to}`} class="flex items-center gap-3 rounded-lg px-1 py-2 hover:bg-cream-50">
                        <span class={`grid size-8 place-items-center rounded-lg ${r.tone}`}>{r.icon}</span>
                        <span class="flex-1 text-[0.88rem]">{r.label}</span>
                        <span class="font-semibold">{num(r.value)}</span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            )}
          </Show>
        </Panel>
      </div>

      <div class={`mt-4 grid grid-cols-1 gap-4 ${isAdmin() ? 'xl:grid-cols-[1.35fr_1fr_1fr]' : ''}`}>
        <Show when={isAdmin()}>
          <Panel title="Recent Live Streams" action={<LinkButton onClick={() => navigate('/streams')}>View All</LinkButton>}>
            <StreamList streams={streams} row={(x) => <RecentRow s={x} />} />
          </Panel>
          <Panel title="Live Stream Management" action={<LinkButton onClick={() => navigate('/streams')}>View All</LinkButton>}>
            <StreamList streams={streams} row={(x) => <ManageRow s={x} />} />
          </Panel>
        </Show>
        <Panel title="Platform Activity" action={canOpen(me()?.role, 'analytics') ? <LinkButton onClick={() => navigate('/analytics')}>View All</LinkButton> : undefined}>
          <Show when={o.data()} fallback={<SkeletonRows rows={6} height={36} />}>{(d) => <ActivityList items={d().activity.slice(0, 6)} />}</Show>
        </Panel>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Quick Actions">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
            <For each={actions()}>
              {(a) => (
                <a href={`#${a.to}`} class="flex flex-col items-center gap-2 rounded-xl border border-line/70 bg-cream-50 px-3 py-4 text-center text-[0.84rem] text-ink-900 transition hover:border-forest-600/40 hover:bg-white">
                  <span class="text-forest-800">{a.icon}</span>
                  {a.label}
                </a>
              )}
            </For>
          </div>
        </Panel>
        <Panel title="System Status">
          <Show when={!o.error()} fallback={<p class="flex items-center gap-2 text-red-600"><span class="size-2.5 rounded-full bg-red-600" /> API not responding</p>}>
            <p class="flex items-center gap-2 font-medium text-emerald-700"><span class="size-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100" /> API reachable</p>
            <p class="mt-2 text-xs text-ink-500">This beta runs on a single demo server. Uptime isn't monitored yet.</p>
          </Show>
        </Panel>
      </div>

      <Show when={o.data()?.pending}>
        {(p) => (
          <Show when={p().reports + p().events + p().communities + p().listings + p().messages > 0}>
            <div class="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[0.84rem] text-amber-900">
              <TriangleAlert size={17} class="shrink-0" />
              <span class="font-semibold">Waiting for you:</span>
              <Show when={p().reports}><a class="underline-offset-2 hover:underline" href="#/moderation?tab=pending">{p().reports} open report{p().reports === 1 ? '' : 's'}</a><span>·</span></Show>
              <Show when={p().events}><a class="underline-offset-2 hover:underline" href="#/events?tab=pending">{p().events} event{p().events === 1 ? '' : 's'} to approve</a><span>·</span></Show>
              <Show when={p().communities}><a class="underline-offset-2 hover:underline" href="#/communities?tab=pending">{p().communities} communit{p().communities === 1 ? 'y' : 'ies'} to approve</a><span>·</span></Show>
              <Show when={p().listings && isAdmin()}><a class="underline-offset-2 hover:underline" href="#/marketplace?status=pending">{p().listings} listing{p().listings === 1 ? '' : 's'} to review</a><span>·</span></Show>
              <Show when={p().messages}><a class="underline-offset-2 hover:underline" href="#/help">{p().messages} new website message{p().messages === 1 ? '' : 's'}</a></Show>
            </div>
          </Show>
        )}
      </Show>
    </>
  );
}

type Streams = { data: () => { items: AdminStream[] } | null | undefined; error: () => string | null | undefined; reload: () => unknown };

function StreamList(props: { streams: Streams; row: (s: AdminStream) => JSX.Element }) {
  return (
    <Show when={!props.streams.error()} fallback={<ErrorBox message={props.streams.error()!} onRetry={() => void props.streams.reload()} />}>
      <Show when={props.streams.data()} fallback={<SkeletonRows rows={4} height={52} />}>
        {(s) => (
          <Show when={s().items.length} fallback={<Empty title="No streams yet" />}>
            <ul class="divide-y divide-line/70"><For each={s().items}>{(x) => props.row(x)}</For></ul>
          </Show>
        )}
      </Show>
    </Show>
  );
}

function StreamThumb(props: { s: AdminStream; badge?: boolean }) {
  return (
    <span class="relative shrink-0">
      <Thumb src={props.s.image} class="h-12 w-[4.6rem]" />
      <Show when={props.badge && props.s.status === 'live'}><span class="absolute right-1 top-1 rounded bg-red-600 px-1 text-[0.6rem] font-bold text-white">LIVE</span></Show>
    </span>
  );
}

function RecentRow(props: { s: AdminStream }) {
  return (
    <li>
      <a href={`#/streams?id=${props.s.id}`} class="flex items-center gap-3 py-2 hover:bg-cream-50/60">
        <StreamThumb s={props.s} badge />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[0.86rem] font-medium">{props.s.title}</span>
          <span class="block truncate text-xs text-ink-500">by {props.s.host?.name}</span>
        </span>
        <span class="w-14 shrink-0 text-[0.82rem]" title="Viewers">{props.s.status === 'scheduled' ? '—' : compact(props.s.status === 'live' ? props.s.viewers : props.s.totalViews)}</span>
        <span class="w-20 shrink-0 text-right text-xs text-ink-500">{ago(props.s.startedAt)}</span>
      </a>
    </li>
  );
}

function ManageRow(props: { s: AdminStream }) {
  const action = () => (props.s.status === 'live' ? 'Monitor' : props.s.status === 'ended' ? 'Analytics' : 'Edit');
  return (
    <li class="flex items-center gap-3 py-2">
      <StreamThumb s={props.s} />
      <span class="min-w-0 flex-1">
        <span class="block truncate text-[0.86rem] font-medium">{props.s.title}</span>
        <span class="mt-0.5 flex items-center gap-1.5 text-xs text-ink-500">
          <Badge value={props.s.status} />
          {props.s.status === 'live' ? `${compact(props.s.viewers)} viewers` : props.s.status === 'ended' ? `${compact(props.s.totalViews)} views` : ago(props.s.startedAt)}
        </span>
      </span>
      <a href={`#/streams?id=${props.s.id}`} class="btn-outline btn-sm shrink-0" aria-label={`${action()} ${props.s.title}`}>{action()}</a>
    </li>
  );
}
