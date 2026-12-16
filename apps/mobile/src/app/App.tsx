import { Show, createEffect, createSignal, onSettled, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import Compass from '@lucide/solid/icons/compass';
import { isNative } from './lib/config.ts';
import { back, canGoBack, navigate, route, ROUTES, isPublic } from './lib/router.ts';
import { me, refreshCounts, restoreSession, sessionEnding, signingOut, whenSignedOut } from './lib/session.ts';
import { BottomNav } from './components/chrome.tsx';
import { Empty, PhotoSourceSheet, Spinner, Toasts } from './components/ui.tsx';
import { FindPeople, Forgot, Interests, SignIn, SignUp, Splash, Welcome } from './screens/auth.tsx';
import { Feed, Notifications, PostDetail, StoryViewer } from './screens/home.tsx';
import { DestinationScreen, ExperienceScreen, Explore, Search } from './screens/explore.tsx';
import { Communities, CommunityDetail, EventDetail, EventNew, Events } from './screens/community.tsx';
import { CreatePost, Posted } from './screens/create.tsx';
import { Messages, Thread } from './screens/messages.tsx';
import { MyProfile, ProfileEdit, Saved, UserProfile } from './screens/profile.tsx';
import { AdNew, TripDetail, Trips } from './screens/trips.tsx';
import { DeleteAccount, More, NotificationSettings, PasswordSettings, ServerSettings, SettingsScreen } from './screens/more.tsx';

const SCREENS: Record<string, () => JSX.Element> = {
  welcome: Welcome, signup: SignUp, signin: SignIn, forgot: Forgot, interests: Interests, people: FindPeople,
  home: Feed, post: PostDetail, stories: StoryViewer, create: CreatePost, posted: Posted, notifications: Notifications,
  explore: Explore, search: Search, destination: DestinationScreen, experience: ExperienceScreen,
  communities: Communities, community: CommunityDetail, events: Events, event: EventDetail, 'event-new': EventNew,
  messages: Messages, thread: Thread,
  profile: MyProfile, 'profile-edit': ProfileEdit, user: UserProfile, saved: Saved,
  trips: Trips, trip: TripDetail, 'ad-new': AdNew,
  more: More, settings: SettingsScreen, 'settings-password': PasswordSettings, 'settings-notifications': NotificationSettings,
  'settings-delete': DeleteAccount, 'settings-server': ServerSettings,
};

const ONBOARDING = new Set(['interests', 'people']);
/** Full-bleed screens sized by screen width; the rest of the app uses the design's smaller type scale. */
const ROOMY = new Set(['welcome', 'signup', 'signin', 'forgot', 'interests', 'people', 'settings-server']);

function NotFound() {
  return (
    <div class="grid min-h-dvh place-items-center">
      <Empty icon={<Compass size={28} />} title="Page not found" text="This screen doesn't exist." action={<button type="button" class="btn-primary btn-sm" onClick={() => navigate('/', { replace: true })}>Go home</button>} />
    </div>
  );
}

/** Screens whose artwork already frames itself, or that fill the display with media. */
const NO_LEAVES = ['welcome', 'signup', 'signin', 'stories', 'thread'];

/** The soft leaves peeking in from the corners of the mockups. Decorative and never touchable. */
function Leaves() {
  return (
    <div class="pointer-events-none fixed inset-0 z-30 mx-auto max-w-[34rem] overflow-hidden" aria-hidden="true">
      <img src="/media/leaf-right.webp" alt="" class="absolute -right-7 -top-4 w-11 opacity-90 blur-[1.5px]" />
      <img src="/media/leaf-left.webp" alt="" class="absolute -left-7 bottom-[3.2rem] w-11 opacity-90 blur-[1.5px]" />
    </div>
  );
}

export default function App() {
  const [phase, setPhase] = createSignal<'boot' | 'offline' | 'ready'>('boot');

  /** Redirects that depend on auth state. Returns true if it navigated. */
  function guard(): boolean {
    const r = route();
    const user = me();
    if (!user && !isPublic(r)) { navigate('/welcome', { replace: true }); return true; }
    if (user && isPublic(r) && r.name !== 'settings-server') { navigate(user.onboarded ? '/' : '/onboarding/interests', { replace: true }); return true; }
    if (user && !user.onboarded && !ONBOARDING.has(r.name) && r.name !== 'settings-server') { navigate('/onboarding/interests', { replace: true }); return true; }
    return false;
  }

  async function boot() {
    setPhase('boot');
    const started = Date.now();
    try {
      await restoreSession();
      await new Promise((r) => setTimeout(r, Math.max(0, 2200 - (Date.now() - started)))); // show the splash until its loading bar is full
      guard();
      setPhase('ready');
    } catch {
      setPhase('offline');
    }
    document.documentElement.classList.remove('booting');
    if (isNative) void SplashScreen.hide().catch(() => {});
  }

  whenSignedOut(() => navigate('/welcome', { replace: true }));

  createEffect(() => !ROOMY.has(route().name) && phase() === 'ready', (dense) => { document.documentElement.classList.toggle('dense', dense); });

  onSettled(() => {
    void boot();
    const onHash = () => { if (phase() === 'ready') guard(); };
    window.addEventListener('hashchange', onHash);
    const onVisible = () => { if (document.visibilityState === 'visible' && me()) void refreshCounts(); };
    document.addEventListener('visibilitychange', onVisible);
    let removeBack: (() => void) | undefined;

    if (isNative) {
      void StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      const sub = CapApp.addListener('backButton', () => {
        // Close an open sheet first, then go back, then exit from a top-level tab.
        const sheet = document.querySelector('[role="dialog"] [aria-label="Close"], [role="dialog"] > div:first-child') as HTMLElement | null;
        if (sheet) { sheet.click(); return; }
        const top = ['home', 'welcome'].includes(route().name);
        if (canGoBack() && !top) back();
        else if (!top) navigate(me() ? '/' : '/welcome', { replace: true });
        else void CapApp.exitApp();
      });
      removeBack = () => { void sub.then((x) => x.remove()); };
    }
    return () => { window.removeEventListener('hashchange', onHash); document.removeEventListener('visibilitychange', onVisible); removeBack?.(); };
  });

  const def = () => ROUTES.find((r) => r.name === route().name);
  const key = () => `${route().path}?${route().query.toString()}`;

  return (
    <>
      <Show when={phase() === 'ready' && !sessionEnding()} fallback={phase() === 'ready' ? null : phase() === 'offline' && route().name === 'settings-server' ? <ServerSettings /> : <Splash offline={phase() === 'offline'} onRetry={boot} />}>
        <div class="mx-auto flex min-h-dvh max-w-[34rem] flex-col bg-paper">
          <main class={`flex-1 ${def()?.chrome === 'nav' ? '' : 'pb-safe'}`}>
            <Show when={key()} keyed>
              {(_k: string) => {
                const Screen = SCREENS[untrack(route).name] ?? NotFound;
                return <div class="screen-enter"><Screen /></div>;
              }}
            </Show>
          </main>
          <Show when={!NO_LEAVES.includes(route().name)}><Leaves /></Show>
          <Show when={def()?.chrome === 'nav' && me()}>
            <div class="sticky bottom-0 z-40"><BottomNav /></div>
          </Show>
        </div>
      </Show>
      <Show when={signingOut() || sessionEnding()}>
        <div class="fixed inset-0 z-[300] grid place-items-center bg-paper/90 backdrop-blur-sm" role="alert" aria-live="assertive">
          <div class="flex flex-col items-center gap-3 text-ink-700"><Spinner size={30} /><span>Signing out…</span></div>
        </div>
      </Show>
      <PhotoSourceSheet />
      <Toasts />
    </>
  );
}
