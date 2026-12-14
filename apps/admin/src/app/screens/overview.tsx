import { createSignal, For, Show } from 'solid-js';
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
import { ago, num, short, time } from '../lib/format.ts';
import { errorMessage } from '../lib/data.ts';
import { toast } from '../lib/ui.ts';
import Megaphone from '@lucide/solid/icons/megaphone';
import { DateRange, ErrorBox, Kpi, KpiSkeleton, LinkButton, Modal, Panel, RowMenu, Select, SkeletonRows, Thumb, Empty, Badge } from '../components/ui.tsx';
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

export function ActivityList(props: { items: ActivityItem[]; single?: boolean }) {
  return (
    <Show when={props.items.length} fallback={<Empty title="No activity yet" />}>
      <ul class="divide-y divide-line/70">
        <For each={props.items}>
          {(a) => (
            <li>
              <a href={`#${a.link}`} class="flex items-center gap-2.5 py-1.5 hover:bg-cream-50/60" title={a.detail}>
                <span class={`grid size-8 shrink-0 place-items-center rounded-lg ${ACTIVITY_TONE[a.kind]}`}>{ACTIVITY_ICON[a.kind]()}</span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-[0.82rem] font-medium">{a.title}</span>
                  <Show when={!props.single}><span class="block truncate text-xs text-ink-500">{a.detail}</span></Show>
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

const shortTotal = (n: number) => (n >= 10000 ? `${Math.floor(n / 1000)}K` : num(n));

export default function Overview() {
  const o = useData(() => api.admin.overview());
  const isAdmin = () => atLeast(me()?.role, 'admin');
  const streams = useData(() => (isAdmin() ? api.admin.streams.list({ pageSize: 20, sort: 'slot' }) : Promise.resolve(null)));
  const [months, setMonths] = createSignal('9');
  const [period, setPeriod] = createSignal('30');
  const [ads, setAds] = createSignal(false);
  const content = (d: NonNullable<ReturnType<typeof o.data>>) => (period() === '30' ? d.content : d.recentContent[period()]!);

  const actions = () =>
    [
      { label: 'Add User', icon: <PersonSolid size={28} />, to: '/users?new=1', module: 'users' },
      { label: 'Create Post', icon: <FileSolid size={28} />, to: '/content?new=1', module: 'content' },
      { label: 'Start Live Stream', icon: <Radio size={28} />, to: '/streams?new=1', module: 'streams' },
      { label: 'Create Event', icon: <CalendarSolid size={28} />, to: '/events?new=1', module: 'events' },
      { label: 'Manage Ads', icon: <Megaphone size={28} />, to: '', module: 'marketplace' },
      { label: 'View Reports', icon: <BarsSolid size={28} />, to: '/analytics', module: 'analytics' },
    ].filter((a) => canOpen(me()?.role, a.module));
  const action = 'flex flex-col items-center gap-2 rounded-xl border border-line/70 bg-cream-50 px-2 py-3.5 text-center text-[0.82rem] text-ink-900 transition hover:border-forest-600/40 hover:bg-white';

  return (
    <>
      <PageHeader
        title={`Welcome back, ${me()?.name ?? 'there'}`}
        subtitle="Here's what's happening on Kaieteur today"
        slogan={'PEOPLE  PLACES  PURPOSE\nA STRONGER TOMORROW TOGETHER'}
        actions={canOpen(me()?.role, 'analytics') ? <span class="mr-auto" title="Open reports for a period"><DateRange from="2026-09-01" to="2026-09-21" onChange={(from, to) => navigate(`/analytics?from=${from}&to=${to}`)} /></span> : undefined}
      />
      <Show when={o.error()}><ErrorBox message={o.error()!} onRetry={() => o.reload()} /></Show>

      <div class="relative grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Show when={o.data()} fallback={<KpiSkeleton count={6} />}>
          {(d) => (
            <>
              <Kpi icon={<PeopleSolid size={26} />} label="Total Users" value={d().kpis.users.value} change={d().kpis.users.change} spark={d().kpis.users.spark} />
              <Kpi icon={<FileSolid size={24} />} label="Total Posts" value={d().kpis.posts.value} change={d().kpis.posts.change} spark={d().kpis.posts.spark} />
              <Kpi icon={<Radio size={24} />} label="Live Streams" value={d().kpis.streams.value} change={d().kpis.streams.change} spark={d().kpis.streams.spark} />
              <Kpi icon={<PeopleSolid size={26} />} label="Communities" value={d().kpis.communities.value} change={d().kpis.communities.change} spark={d().kpis.communities.spark} />
              <Kpi icon={<CalendarSolid size={24} />} label="Events" value={d().kpis.events.value} change={d().kpis.events.change} spark={d().kpis.events.spark} />
              <Kpi icon={<BagSolid size={24} />} label="Marketplace" value={d().kpis.listings.value} change={d().kpis.listings.change} spark={d().kpis.listings.spark} />
            </>
          )}
        </Show>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1.6fr_1fr_1fr]">
        <Panel title="User Growth" class="!p-4" action={<Select label="Months shown" value={months()} onChange={setMonths} class="!w-[8.6rem] shrink-0 py-1 text-xs" options={[{ value: '9', label: 'Last 9 Months' }, { value: '6', label: 'Last 6 Months' }, { value: '3', label: 'Last 3 Months' }]} />}>
          <Show when={o.data()} fallback={<div class="skeleton h-44" />}>{(d) => <BarChart data={d().userGrowth.slice(-Number(months()))} ariaLabel="Total members by month" />}</Show>
        </Panel>
        <Panel title="Active Users" class="!p-4">
          <Show when={o.data()?.activeUsers} fallback={<div class="skeleton h-44" />}>
            {(a) => (
              <div class="flex flex-wrap items-center justify-center gap-4 pt-1">
                <Donut size={146} center={shortTotal(a().total)} sub="Total" data={[
                  { label: 'Online', value: a().online, color: '#0b3326' },
                  { label: 'In App', value: a().recent, color: '#93a89b' },
                  { label: 'Inactive', value: a().inactive, color: '#dcdcd8' },
                ]} />
                <div class="min-w-32 flex-1">
                  <Legend vertical items={[
                    { name: 'Online', color: '#0b3326', value: num(a().online) },
                    { name: 'In App', color: '#93a89b', value: num(a().recent) },
                    { name: 'Inactive', color: '#dcdcd8', value: num(a().inactive) },
                  ]} />
                </div>
              </div>
            )}
          </Show>
        </Panel>
        <Panel title="Content Overview" class="!p-4" action={<Select label="Period" value={period()} onChange={setPeriod} class="!w-[8.6rem] shrink-0 py-1 text-xs" options={[{ value: '30', label: 'Last 30 Days' }, { value: '7', label: 'New in 7 Days' }, { value: '1', label: 'New Today' }]} />}>
          <Show when={o.data()} fallback={<SkeletonRows rows={4} height={30} />}>
            {(d) => (
              <ul class="divide-y divide-line/70">
                <For each={[
                  { label: 'Text Posts', key: 'text' as const, icon: <FileText size={18} />, tone: 'bg-forest-100/70 text-forest-800', to: '/content?type=text' },
                  { label: 'Images', key: 'images' as const, icon: <Image size={18} />, tone: 'bg-red-50 text-red-600', to: '/content?type=image' },
                  { label: 'Videos', key: 'videos' as const, icon: <Video size={18} />, tone: 'bg-orange-50 text-orange-600', to: '/content?type=video' },
                  { label: 'Live Streams', key: 'streams' as const, icon: <Radio size={18} />, tone: 'bg-rose-100/70 text-rose-600', to: '/content?type=live' },
                ]}>
                  {(r) => (
                    <li>
                      <a href={`#${r.to}`} class="flex items-center gap-3 py-1.5 hover:bg-cream-50">
                        <span class={`grid size-9 place-items-center rounded-lg ${r.tone}`}>{r.icon}</span>
                        <span class="flex-1 text-[0.86rem]">{r.label}</span>
                        <span class="text-[0.86rem] font-medium">{num(content(d())[r.key])}</span>
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            )}
          </Show>
        </Panel>
      </div>

      <div class={`mt-3 grid grid-cols-1 gap-3 ${isAdmin() ? 'xl:grid-cols-[1.6fr_1fr_1fr]' : ''}`}>
        <Show when={isAdmin()}>
          <Panel title="Recent Live Streams" class="!p-4" action={<LinkButton onClick={() => navigate('/streams')}>View All</LinkButton>}>
            <div class="flex justify-end gap-2 text-[0.74rem] text-ink-500"><span class="w-14">Viewers</span><span class="w-24">Started</span><span class="w-8" /></div>
            <StreamList streams={streams} pick={(all) => all.filter((s) => s.viewers || s.totalViews).slice(0, 4)} row={(x) => <RecentRow s={x} />} />
          </Panel>
          <Panel title="Live Stream Management" class="!p-4" action={<LinkButton onClick={() => navigate('/streams')}>View All</LinkButton>}>
            <StreamList streams={streams} pick={(all) => all.filter((s) => s.slot !== 4).slice(0, 4)} row={(x) => <ManageRow s={x} />} />
          </Panel>
        </Show>
        <Panel title="Platform Activity" class="!p-4" action={canOpen(me()?.role, 'analytics') ? <LinkButton onClick={() => navigate('/analytics')}>View All</LinkButton> : undefined}>
          <Show when={o.data()} fallback={<SkeletonRows rows={6} height={36} />}>{(d) => <ActivityList single items={d().activity.slice(0, 6)} />}</Show>
        </Panel>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[2.6fr_1fr]">
        <Panel title="Quick Actions" class="!p-4">
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <For each={actions()}>
              {(a) => (
                <Show when={a.to} fallback={<button type="button" class={action} onClick={() => setAds(true)}><span class="text-forest-800">{a.icon}</span>{a.label}</button>}>
                  <a href={`#${a.to}`} class={action}><span class="text-forest-800">{a.icon}</span>{a.label}</a>
                </Show>
              )}
            </For>
          </div>
        </Panel>
        <Panel title="System Status" class="!p-4">
          <Show when={!o.error()} fallback={<p class="flex items-center gap-2 text-red-600"><span class="size-2.5 rounded-full bg-red-600" /> API not responding</p>}>
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="flex items-center gap-2 font-medium text-emerald-700"><span class="size-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100" /> All Systems Operational</p>
              <Show when={o.data()?.uptime}>{(u) => <p class="text-[0.82rem] text-ink-500">Uptime {u()}</p>}</Show>
            </div>
          </Show>
        </Panel>
      </div>

      <Show when={o.data()?.pending}>
        {(p) => (
          <Show when={p().reports + p().events + p().communities + p().listings + p().messages > 0}>
            <div class="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-[0.84rem] text-amber-900">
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
      <Show when={ads()}><AdsDialog onClose={() => setAds(false)} /></Show>
    </>
  );
}

function AdsDialog(props: { onClose: () => void }) {
  const d = useData(() => api.admin.ads.list());
  const set = async (id: string, status: 'active' | 'rejected' | 'ended') => {
    try {
      await api.admin.ads.update(id, status);
      toast({ active: 'Ad approved.', rejected: 'Ad rejected.', ended: 'Ad ended.' }[status]);
      void d.reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };
  return (
    <Modal open wide title="Manage Ads" onClose={props.onClose}>
      <Show when={!d.error()} fallback={<ErrorBox message={d.error()!} onRetry={() => d.reload()} />}>
        <Show when={d.data()} fallback={<SkeletonRows rows={3} />}>
          {(list) => (
            <Show when={list().length} fallback={<Empty title="No ads yet" body="Ads that members create in the mobile app appear here for review." />}>
              <ul class="divide-y divide-line/70">
                <For each={list()}>
                  {(a) => (
                    <li class="flex flex-wrap items-center gap-3 py-2.5">
                      <Thumb src={a.media[0]} />
                      <span class="min-w-0 flex-1"><span class="block truncate font-medium">{a.headline}</span><span class="block text-xs text-ink-500">{a.owner?.name ?? 'Unknown'} · {a.budget.days} days</span></span>
                      <Badge value={a.status} />
                      <Show when={a.status === 'in-review'}>
                        <button type="button" class="btn-primary btn-sm" onClick={() => void set(a.id, 'active')}>Approve</button>
                        <button type="button" class="btn-danger btn-sm" onClick={() => void set(a.id, 'rejected')}>Reject</button>
                      </Show>
                      <Show when={a.status === 'active'}><button type="button" class="btn-outline btn-sm" onClick={() => void set(a.id, 'ended')}>End ad</button></Show>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          )}
        </Show>
      </Show>
    </Modal>
  );
}

type Streams = { data: () => { items: AdminStream[] } | null | undefined; error: () => string | null | undefined; reload: () => unknown };

function StreamList(props: { streams: Streams; pick: (all: AdminStream[]) => AdminStream[]; row: (s: AdminStream) => JSX.Element }) {
  return (
    <Show when={!props.streams.error()} fallback={<ErrorBox message={props.streams.error()!} onRetry={() => void props.streams.reload()} />}>
      <Show when={props.streams.data()} fallback={<SkeletonRows rows={4} height={52} />}>
        {(s) => (
          <Show when={s().items.length} fallback={<Empty title="No streams yet" />}>
            <ul class="divide-y divide-line/70"><For each={props.pick(s().items)}>{(x) => props.row(x)}</For></ul>
          </Show>
        )}
      </Show>
    </Show>
  );
}

function StreamThumb(props: { s: AdminStream; badge?: boolean }) {
  return (
    <span class="relative shrink-0">
      <Thumb src={props.s.image} class="h-11 w-[4.4rem]" />
      <Show when={props.badge && props.s.status === 'live'}><span class="absolute right-1 top-1 rounded bg-red-600 px-1 text-[0.6rem] font-bold text-white">LIVE</span></Show>
    </span>
  );
}

const streamMenu = (s: AdminStream) => [
  { label: 'View stream', onClick: () => navigate(`/streams?id=${s.id}`) },
  { label: 'All streams', onClick: () => navigate('/streams') },
];

function RecentRow(props: { s: AdminStream }) {
  return (
    <li class="flex items-center gap-2 py-1.5">
      <a href={`#/streams?id=${props.s.id}`} class="flex min-w-0 flex-1 items-center gap-2 hover:bg-cream-50/60">
        <StreamThumb s={props.s} badge />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-[0.82rem] font-semibold">{props.s.title}</span>
          <span class="block truncate text-xs text-ink-500">by {props.s.hostLabel ?? props.s.host?.name}</span>
        </span>
        <span class="w-14 shrink-0 text-[0.8rem]" title="Viewers">{short(props.s.viewers || props.s.totalViews)}</span>
        <span class="w-24 shrink-0 text-[0.76rem] text-ink-700">{ago(props.s.recentAt ?? props.s.startedAt).replace('minute', 'min').replace('mins', 'min')}</span>
      </a>
      <RowMenu label={`Actions for ${props.s.title}`} items={streamMenu(props.s)} />
    </li>
  );
}

/** "Today, 6:00 PM" or "Tomorrow, 4:00 PM" for a scheduled stream. */
function when(iso: string) {
  const days = Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  return days === 0 ? `Today, ${time(iso)}` : days === 1 ? `Tomorrow, ${time(iso)}` : ago(iso);
}

function ManageRow(props: { s: AdminStream }) {
  const action = () => (props.s.status === 'live' ? 'Monitor' : props.s.status === 'ended' ? 'Analytics' : 'Edit');
  return (
    <li class="flex items-center gap-2 py-1.5">
      <StreamThumb s={props.s} />
      <span class="min-w-0 flex-1">
        <span class="block truncate text-[0.82rem] font-semibold">{props.s.title}</span>
        <span class="mt-0.5 flex items-center gap-1 text-[0.72rem] text-ink-500">
          <Badge value={props.s.status} />
          <span class="truncate">{props.s.status === 'live' ? `${short(props.s.viewers)} viewers` : props.s.status === 'ended' ? `${short(props.s.totalViews)} total views` : when(props.s.startedAt)}</span>
        </span>
      </span>
      <a href={`#/streams?id=${props.s.id}`} class="btn-outline btn-sm shrink-0" aria-label={`${action()} ${props.s.title}`}>{action()}</a>
      <RowMenu label={`More for ${props.s.title}`} items={streamMenu(props.s)} />
    </li>
  );
}
