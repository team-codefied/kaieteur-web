import { For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import Users from '@lucide/solid/icons/users';
import FileText from '@lucide/solid/icons/file-text';
import Radio from '@lucide/solid/icons/radio';
import UsersRound from '@lucide/solid/icons/users-round';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import ShoppingBag from '@lucide/solid/icons/shopping-bag';
import Image from '@lucide/solid/icons/image';
import Video from '@lucide/solid/icons/video';
import UserPlus from '@lucide/solid/icons/user-plus';
import SquarePen from '@lucide/solid/icons/square-pen';
import CalendarPlus from '@lucide/solid/icons/calendar-plus';
import Shield from '@lucide/solid/icons/shield';
import ChartColumn from '@lucide/solid/icons/chart-column';
import TriangleAlert from '@lucide/solid/icons/triangle-exclamation-point';
import Mail from '@lucide/solid/icons/mail';
import Receipt from '@lucide/solid/icons/receipt';
import type { ActivityItem, AdminStream } from '@kaieteur/shared';
import { api, me } from '../lib/session.ts';
import { useData } from '../lib/data.ts';
import { atLeast, canOpen, navigate } from '../lib/router.ts';
import { ago, compact, num } from '../lib/format.ts';
import { Badge, ErrorBox, Kpi, KpiSkeleton, LinkButton, Panel, SkeletonRows, Thumb, Avatar, Empty } from '../components/ui.tsx';
import { BarChart, Donut, Legend } from '../components/charts.tsx';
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
      { label: 'Add User', icon: <UserPlus size={26} />, to: '/users?new=1', module: 'users' },
      { label: 'Review Posts', icon: <SquarePen size={26} />, to: '/content?status=pending', module: 'content' },
      { label: 'Schedule Live Stream', icon: <Radio size={26} />, to: '/streams?new=1', module: 'streams' },
      { label: 'Create Event', icon: <CalendarPlus size={26} />, to: '/events?new=1', module: 'events' },
      { label: 'Review Reports', icon: <Shield size={26} />, to: '/moderation', module: 'moderation' },
      { label: 'View Reports', icon: <ChartColumn size={26} />, to: '/analytics', module: 'analytics' },
    ].filter((a) => canOpen(me()?.role, a.module));

  return (
    <>
      <PageHeader title={`Welcome back, ${first()}`} subtitle="Here's what's happening on Kaieteur today" slogan="PEOPLE · PLACES · PURPOSE" />
      <Show when={o.error()}><ErrorBox message={o.error()!} onRetry={() => o.reload()} /></Show>

      <div class="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
        <Show when={o.data()} fallback={<KpiSkeleton count={6} />}>
          {(d) => (
            <>
              <Kpi icon={<Users size={22} />} label="Total Users" value={d().kpis.users.value} change={d().kpis.users.change} spark={d().kpis.users.spark} />
              <Kpi icon={<FileText size={22} />} label="Total Posts" value={d().kpis.posts.value} change={d().kpis.posts.change} spark={d().kpis.posts.spark} />
              <Kpi icon={<Radio size={22} />} label="Live Streams" value={d().kpis.streams.value} change={d().kpis.streams.change} spark={d().kpis.streams.spark} />
              <Kpi icon={<UsersRound size={22} />} label="Communities" value={d().kpis.communities.value} change={d().kpis.communities.change} spark={d().kpis.communities.spark} />
              <Kpi icon={<CalendarDays size={22} />} label="Events" value={d().kpis.events.value} change={d().kpis.events.change} spark={d().kpis.events.spark} />
              <Kpi icon={<ShoppingBag size={22} />} label="Marketplace" value={d().kpis.listings.value} change={d().kpis.listings.change} spark={d().kpis.listings.spark} />
            </>
          )}
        </Show>
      </div>
      <p class="mt-2 text-xs text-ink-500">Changes compare the last 30 days with the 30 days before.</p>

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

      <div class={`mt-4 grid grid-cols-1 gap-4 ${isAdmin() ? 'xl:grid-cols-[1.35fr_1fr]' : ''}`}>
        <Show when={isAdmin()}>
          <Panel title="Live Streams" action={<LinkButton onClick={() => navigate('/streams')}>View all</LinkButton>}>
            <Show when={!streams.error()} fallback={<ErrorBox message={streams.error()!} onRetry={() => streams.reload()} />}>
              <Show when={streams.data()} fallback={<SkeletonRows rows={4} height={52} />}>
                {(s) => (
                  <Show when={s().items.length} fallback={<Empty title="No streams yet" />}>
                    <ul class="divide-y divide-line/70">
                      <For each={s().items}>{(x) => <StreamRow s={x} />}</For>
                    </ul>
                  </Show>
                )}
              </Show>
            </Show>
          </Panel>
        </Show>
        <Panel title="Platform Activity" action={canOpen(me()?.role, 'analytics') ? <LinkButton onClick={() => navigate('/analytics')}>View all</LinkButton> : undefined}>
          <Show when={o.data()} fallback={<SkeletonRows rows={6} height={36} />}>{(d) => <ActivityList items={d().activity} />}</Show>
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
    </>
  );
}

function StreamRow(props: { s: AdminStream }) {
  return (
    <li>
      <a href={`#/streams?id=${props.s.id}`} class="flex items-center gap-3 py-2.5 hover:bg-cream-50/60">
        <span class="relative"><Thumb src={props.s.image} class="h-12 w-20" /><Show when={props.s.status === 'live'}><span class="absolute left-1 top-1 rounded bg-red-600 px-1 text-[0.6rem] font-bold text-white">LIVE</span></Show></span>
        <span class="min-w-0 flex-1">
          <span class="block truncate font-medium">{props.s.title}</span>
          <span class="flex items-center gap-1.5 text-xs text-ink-500"><Avatar src={props.s.host?.avatar} name={props.s.host?.name} size={16} /> {props.s.host?.name}</span>
        </span>
        <span class="hidden w-20 text-right text-[0.84rem] sm:block">{props.s.status === 'live' ? `${compact(props.s.viewers)} watching` : props.s.status === 'ended' ? `${compact(props.s.totalViews)} views` : ''}</span>
        <span class="w-28 text-right text-xs text-ink-500">{ago(props.s.startedAt)}</span>
        <Badge value={props.s.status} />
      </a>
    </li>
  );
}
