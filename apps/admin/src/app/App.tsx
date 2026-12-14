import { createSignal, Match, onSettled, Show, Switch, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';
import WifiOff from '@lucide/solid/icons/wifi-off';
import ShieldAlert from '@lucide/solid/icons/shield-exclamation-point';
import { canOpen, navigate, route, visit } from './lib/router.ts';
import { me, restore, whenSignedOut } from './lib/session.ts';
import { apiUrl } from './lib/config.ts';
import { ConfirmDialog, Toasts } from './components/ui.tsx';
import { loadPlatformPrefs, PageHeader, refreshUnread, Sidebar, Topbar } from './components/shell.tsx';
import Login from './screens/login.tsx';
import Overview from './screens/overview.tsx';
import Users from './screens/users.tsx';
import Content from './screens/content.tsx';
import Streams from './screens/streams.tsx';
import Communities from './screens/communities.tsx';
import Events from './screens/events.tsx';
import Marketplace from './screens/marketplace.tsx';
import Orders from './screens/orders.tsx';
import Analytics from './screens/analytics.tsx';
import Monetization from './screens/monetization.tsx';
import Moderation from './screens/moderation.tsx';
import Notifications from './screens/notifications.tsx';
import SettingsScreen from './screens/settings.tsx';
import Help from './screens/help.tsx';

const SCREENS: Record<string, () => JSX.Element> = {
  overview: Overview, users: Users, content: Content, streams: Streams, communities: Communities, events: Events, marketplace: Marketplace,
  orders: Orders, analytics: Analytics, monetization: Monetization, moderation: Moderation, notifications: Notifications, settings: SettingsScreen, help: Help,
};

export default function App() {
  const [phase, setPhase] = createSignal<'boot' | 'offline' | 'ready'>('boot');
  const [notice, setNotice] = createSignal('');
  const [menu, setMenu] = createSignal(false);
  const [collapsed, setCollapsed] = createSignal(false);
  /** Desktop hides the sidebar; smaller screens open it as a drawer. */
  const toggleMenu = () => (window.matchMedia('(min-width: 1024px)').matches ? setCollapsed((c) => !c) : setMenu(true));

  async function boot() {
    setPhase('boot');
    try {
      const user = await restore();
      if (!user && untrack(route).name !== 'login') navigate(`/login?next=${encodeURIComponent(untrack(route).path)}`, { replace: true });
      if (user && untrack(route).name === 'login') navigate('/', { replace: true });
      if (user) {
        void refreshUnread();
        void loadPlatformPrefs();
      }
      setPhase('ready');
    } catch {
      setPhase('offline');
    }
  }

  onSettled(() => {
    whenSignedOut((reason) => {
      setNotice(reason ?? '');
      navigate('/login', { replace: true });
    });
    void boot();
    const timer = setInterval(() => me() && void refreshUnread(), 60000);
    const onRoute = () => {
      setMenu(false);
      window.scrollTo(0, 0);
      if (!me() && route().name !== 'login' && phase() === 'ready') navigate('/login', { replace: true });
    };
    window.addEventListener('hashchange', onRoute);
    return () => {
      clearInterval(timer);
      window.removeEventListener('hashchange', onRoute);
    };
  });

  return (
    <>
      <Switch>
        <Match when={phase() === 'boot'}>
          <div class="grid min-h-full place-items-center bg-forest-950">
            <img src="/media/emblem-192.webp" alt="Kaieteur" class="size-20 animate-pulse" />
          </div>
        </Match>
        <Match when={phase() === 'offline'}>
          <div class="grid min-h-full place-items-center p-6">
            <div class="panel max-w-md p-8 text-center">
              <span class="mx-auto grid size-14 place-items-center rounded-full bg-red-50 text-red-600"><WifiOff size={26} /></span>
              <h1 class="mt-4 font-sans text-xl font-bold">Can't reach the Kaieteur API</h1>
              <p class="mt-2 text-ink-700">The dashboard couldn't connect to <span class="font-mono text-[0.82rem]">{apiUrl()}</span>. Check that the API is running, then try again.</p>
              <button type="button" class="btn-primary mt-5" onClick={() => void boot()}>Try again</button>
            </div>
          </div>
        </Match>
        <Match when={route().name === 'login' || !me()}>
          <Login notice={notice()} />
        </Match>
        <Match when={true}>
          <Sidebar open={menu()} hidden={collapsed()} onClose={() => setMenu(false)} />
          <div class={`min-h-full ${collapsed() ? '' : 'lg:pl-[14.25rem]'}`}>
            <Topbar onMenu={toggleMenu} />
            <main class="mx-auto max-w-[1600px] px-4 py-5 md:px-6">
              <Show when={`visit-${visit()}`} keyed>
                {(_p: string) => {
                  const r = untrack(route);
                  const Screen = SCREENS[r.name];
                  if (!Screen) return <NotFound />;
                  if (!canOpen(untrack(me)?.role, r.name)) return <NoAccess />;
                  return <Screen />;
                }}
              </Show>
            </main>
          </div>
        </Match>
      </Switch>
      <ConfirmDialog />
      <Toasts />
    </>
  );
}

function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" subtitle="That page doesn't exist in the dashboard." />
      <a href="#/" class="btn-primary">Back to the dashboard</a>
    </>
  );
}

function NoAccess() {
  return (
    <div class="panel mx-auto mt-10 max-w-md p-8 text-center">
      <span class="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-amber-600"><ShieldAlert size={26} /></span>
      <h1 class="mt-4 font-sans text-xl font-bold">You don't have access to this area</h1>
      <p class="mt-2 text-ink-700">Your role can't open this part of the dashboard. Ask the platform owner if you need access.</p>
      <a href="#/" class="btn-primary mt-5">Back to the dashboard</a>
    </div>
  );
}
