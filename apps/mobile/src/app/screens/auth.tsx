import { For, Show, createSignal, onSettled, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';
import Footprints from '@lucide/solid/icons/footprints';
import Leaf from '@lucide/solid/icons/leaf';
import Drama from '@lucide/solid/icons/drama';
import Utensils from '@lucide/solid/icons/utensils';
import Building2 from '@lucide/solid/icons/building';
import Flower2 from '@lucide/solid/icons/flower-2';
import Lightbulb from '@lucide/solid/icons/lightbulb';
import PawPrint from '@lucide/solid/icons/paw-print';
import MountainSnow from '@lucide/solid/icons/mountain-snow';
import HandHeart from '@lucide/solid/icons/hand-heart';
import ArrowRight from '@lucide/solid/icons/arrow-right';
import ChevronLeft from '@lucide/solid/icons/chevron-left';
import User from '@lucide/solid/icons/user';
import Mail from '@lucide/solid/icons/mail';
import Lock from '@lucide/solid/icons/lock';
import Eye from '@lucide/solid/icons/eye';
import EyeOff from '@lucide/solid/icons/eye-off';
import CalendarDays from '@lucide/solid/icons/calendar-days';
import Users from '@lucide/solid/icons/users';
import Compass from '@lucide/solid/icons/compass';
import Camera from '@lucide/solid/icons/camera';
import Sprout from '@lucide/solid/icons/sprout';
import Check from '@lucide/solid/icons/check';
import Search from '@lucide/solid/icons/search';
import LifeBuoy from '@lucide/solid/icons/life-buoy';
import WifiOff from '@lucide/solid/icons/wifi-off';
import { ApiRequestError, INTERESTS, isValid, validateLogin, validateRegister, type PersonView } from '@kaieteur/shared';
import { back, navigate } from '../lib/router.ts';
import { api, me, signedIn, updateMe } from '../lib/session.ts';
import { errorMessage, fieldErrors, useData } from '../lib/data.ts';
import { openExternal, tap, toast } from '../lib/ui.ts';
import { SITE_URL, apiUrl, isNative, platform } from '../lib/config.ts';
import { Async, Logo, SearchField, SkeletonRows, Spinner } from '../components/ui.tsx';
import { PersonRow } from '../components/cards.tsx';

export function Splash(props: { offline?: boolean; onRetry?: () => void }) {
  return (
    <div class="relative flex h-dvh flex-col items-center justify-between overflow-hidden bg-forest-900 text-white">
      <img src="/media/splash-falls.webp" alt="" class="absolute inset-x-0 bottom-0 h-[62%] w-full object-cover object-top" />
      <span class="absolute inset-x-0 top-0 h-[45%] bg-gradient-to-b from-[#f4ead8] via-[#f6efe2] to-transparent" />
      <span class="absolute inset-x-0 top-[38%] h-[14%] bg-gradient-to-b from-[#f6efe2] to-transparent" />
      <div class="relative mt-[max(24vw,calc(env(safe-area-inset-top)+3rem))] w-[73vw] max-w-sm">
        <Logo variant="stack" emblem={73} />
      </div>
      <div class="relative mb-[8vh] flex w-full flex-col items-center px-10">
        <Show
          when={!props.offline}
          fallback={
            <div class="w-full rounded-2xl bg-white/95 p-5 text-center text-ink-900 shadow-xl">
              <p class="font-medium">Can't reach Kaieteur</p>
              <p class="mt-1 text-sm text-ink-500">Check your connection. If you're testing the beta, make sure the demo API is running.</p>
              <button type="button" class="btn-primary btn-sm mt-4" onClick={() => props.onRetry?.()}>Try again</button>
              <button type="button" class="btn-ghost btn-sm mt-1" onClick={() => navigate('/settings/server')}>Server address</button>
            </div>
          }
        >
          <div class="h-1 w-40 overflow-hidden rounded-full bg-white/25"><div class="h-full rounded-full bg-gold-400" style={{ animation: 'progress 1.4s ease-out forwards' }} /></div>
          <p class="mt-6 text-xs tracking-[0.4em] text-white/90">PEOPLE · PLACES · POSSIBILITIES</p>
        </Show>
      </div>
    </div>
  );
}

/* ---------- Server reachability (the beta API runs on a computer, not on the internet) ---------- */

const [serverDown, setServerDown] = createSignal(false);

/** Quick health check with a short timeout, so a wrong server address shows up before the form is filled in. */
async function checkServer() {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(`${apiUrl()}/api/health`, { signal: ctl.signal });
    setServerDown(!r.ok);
  } catch {
    setServerDown(true);
  } finally {
    clearTimeout(timer);
  }
}

/** True when the request never reached the server (as opposed to the server answering with an error). */
const unreachable = (e: unknown) => e instanceof ApiRequestError && e.status === 0;

function ServerNotice() {
  onSettled(() => { void checkServer(); });
  const emulatorOnly = () => isNative && platform === 'android' && apiUrl().includes('10.0.2.2');
  return (
    <Show when={serverDown()}>
      <div role="alert" class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <p class="flex items-center gap-2 font-medium"><WifiOff size={16} />Can't reach the Kaieteur server</p>
        <p class="mt-1 text-red-700">
          The app is using <span class="break-all font-medium">{apiUrl()}</span>.{' '}
          {emulatorOnly()
            ? 'That address only works in the Android emulator. On a phone, enter the address of the computer running the demo API.'
            : 'Check that the demo API is running and that this device is on the same network.'}
        </p>
        <div class="mt-2 flex gap-4">
          <button type="button" class="font-medium text-forest-800 underline" onClick={() => navigate('/settings/server')}>Change server address</button>
          <button type="button" class="font-medium text-forest-800 underline" onClick={() => void checkServer()}>Try again</button>
        </div>
      </div>
    </Show>
  );
}

/* ---------- Shared pieces ---------- */

/** Hero photo of the welcome and sign-up screens. The image carries the design's curved edge. */
function Hero(props: { src: string; class: string; children?: JSX.Element }) {
  return (
    <div class={`relative w-full shrink-0 overflow-hidden ${props.class}`}>
      <img src={props.src} alt="" class="absolute inset-0 size-full object-cover object-bottom" />
      {props.children}
    </div>
  );
}

function BackButton(props: { to: string }) {
  return (
    <button type="button" class="press absolute left-[5vw] top-[max(11.5vw,calc(env(safe-area-inset-top)+0.5rem))] grid size-[clamp(2.5rem,9vw,2.9rem)] place-items-center rounded-full bg-white/75 text-ink-900 shadow-sm backdrop-blur" aria-label="Back" onClick={() => back(props.to)}>
      <ChevronLeft size={22} />
    </button>
  );
}

function Steps(props: { step: number; class?: string }) {
  return (
    <div class={`text-right ${props.class ?? ''}`} aria-label={`Step ${props.step} of 3`}>
      <p class="text-[clamp(0.75rem,3.6vw,0.9rem)] text-ink-900">Step {props.step} of 3</p>
      <div class="mt-[1.6vw] flex gap-[2.3vw]">
        <For each={[1, 2, 3]}>{(s) => <span class={`h-[clamp(0.3rem,1.4vw,0.4rem)] w-[6.5vw] rounded-full ${s <= props.step ? 'bg-forest-700' : 'bg-[#e1e0dc]'}`} />}</For>
      </div>
    </div>
  );
}

/** Lockup + back button + step indicator, laid out as in the design's sign-up frame. */
function AuthHeroOverlay(props: { backTo: string; step?: number }) {
  return (
    <>
      <BackButton to={props.backTo} />
      <div class="absolute left-1/2 top-[max(8.2vw,env(safe-area-inset-top))] w-[35vw] max-w-[13rem] -translate-x-[51%]">
        <Logo variant="stack" emblem={79} />
      </div>
      <Show when={props.step}>
        <Steps step={props.step!} class="absolute right-[5vw] top-[max(12vw,calc(env(safe-area-inset-top)+0.5rem))]" />
      </Show>
    </>
  );
}

function IconField(props: { icon: JSX.Element; error?: string; children: JSX.Element }) {
  return (
    <div>
      <div class="relative">
        <span class="pointer-events-none absolute left-[clamp(1rem,4.3vw,1.25rem)] top-1/2 -translate-y-1/2 text-ink-900">{props.icon}</span>
        {props.children}
      </div>
      <Show when={props.error}><p class="field-error px-4" role="alert">{props.error}</p></Show>
    </div>
  );
}

const ICON = 'size-[clamp(1.1rem,4.6vw,1.35rem)]';

/* Brand marks for the sign-in buttons (official colours). */
const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" class={ICON} aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
  </svg>
);
const AppleIcon = () => (
  <svg viewBox="0 0 24 24" class={ICON} aria-hidden="true">
    <path fill="#000" d="M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.94-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.63-3.32 1.66-3.41-.04-.02-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.62 1.09zM15.53 3.83c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.45 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7z" />
  </svg>
);
const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" class={ICON} aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#0866FF" />
    <path fill="#fff" d="M16.67 15.47 17.2 12h-3.33V9.75c0-.95.47-1.87 1.95-1.87h1.51V4.92s-1.37-.23-2.69-.23c-2.74 0-4.53 1.66-4.53 4.66V12H7.07v3.47h3.04V24a12 12 0 0 0 3.76 0v-8.53h2.8z" />
  </svg>
);

/**
 * Social sign-in. The demo API has no Google, Apple or Facebook integration yet, so these say so
 * instead of pretending to sign anyone in.
 */
function SocialButtons() {
  const providers = [
    { name: 'Google', icon: <GoogleIcon /> },
    { name: 'Apple', icon: <AppleIcon /> },
    { name: 'Facebook', icon: <FacebookIcon /> },
  ];
  const notYet = (p: string) => toast(`${p} sign-in isn't available in the beta yet. Please use your email address.`, 'info');
  return (
    <>
      <div class="mt-[4.5vw] flex items-center justify-center gap-[3vw] auth-small">
        <span class="h-px w-[13.7vw] bg-ink-500/35" />Or continue with<span class="h-px w-[13.7vw] bg-ink-500/35" />
      </div>
      <div class="mt-[4vw] grid grid-cols-3 gap-[2.6vw]">
        <For each={providers}>
          {(p) => <button type="button" class="auth-social" aria-label={`Continue with ${p.name}`} onClick={() => notYet(p.name)}>{p.icon}<span class="truncate">{p.name}</span></button>}
        </For>
      </div>
    </>
  );
}

/* ---------- Welcome ---------- */

export function Welcome() {
  const items = [
    { icon: Users, label: 'Meet\nPeople' },
    { icon: Compass, label: 'Discover\nPlaces' },
    { icon: Camera, label: 'Share\nMoments' },
    { icon: Sprout, label: 'Be Part of\na Greater Story' },
  ];
  return (
    <div class="auth-screen flex flex-col">
      {/* Design height is 123vw. Short phones trim it a little but never below 116vw, so the logo stays on the sky and the page scrolls instead. */}
      <Hero src="/media/welcome-hero.webp" class="h-[clamp(116vw,calc(100dvh_-_95vw),123.2vw)]">
        <div class="absolute left-[10.5vw] top-[max(12.3vw,calc(env(safe-area-inset-top)+0.25rem))] w-[48vw] max-w-[15rem]">
          <Logo variant="stack" emblem={73} />
        </div>
        <button type="button" class="absolute right-[4vw] top-[max(11.5vw,calc(env(safe-area-inset-top)+0.25rem))] px-[2vw] py-[1.5vw] text-[clamp(0.85rem,3.9vw,1rem)] font-medium text-forest-800" onClick={() => navigate('/signin')}>Skip</button>
      </Hero>
      <div class="auth-pad relative -mt-[4.2vw] flex flex-1 flex-col pb-[max(env(safe-area-inset-bottom),6vw)] screen-enter">
        <span class="block h-[3px] w-[8.6vw] rounded-full bg-gold-500" />
        <h1 class="mt-[2.4vw] text-[clamp(1.65rem,8.46vw,2.7rem)] leading-[1.04] text-forest-900">Connect<br />Beyond Borders</h1>
        <p class="auth-lead mt-[3.2vw]">A community for people who love nature, travel, culture and meaningful connections.</p>
        <ul class="-mx-[4vw] mt-[5.6vw] grid grid-cols-4 text-center">
          <For each={items}>
            {(it) => (
              <li class="flex flex-col items-center whitespace-pre text-[clamp(0.6rem,3vw,0.85rem)] leading-[1.25] text-forest-900">
                <span class="grid size-[clamp(2.75rem,12.3vw,3.5rem)] place-items-center rounded-full bg-[#e7ebe6] text-forest-700"><it.icon class="size-[52%]" stroke-width={1.75} /></span>
                <span class="mt-[2vw]">{it.label}</span>
              </li>
            )}
          </For>
        </ul>
        <div class="mt-auto pt-[7vw]">
          <button type="button" class="auth-btn h-[clamp(3rem,11.2vw,3.6rem)] gap-[5vw]" onClick={() => navigate('/signup')}>Create an Account <ArrowRight class="size-[clamp(1.1rem,5vw,1.4rem)]" /></button>
          <p class="mt-[5.5vw] flex items-center justify-center gap-[3vw] auth-small">
            <span class="h-px w-[6.8vw] bg-ink-500/40" />
            <span>Already have an account? <a href="#/signin" class="font-semibold text-forest-800">Sign In</a></span>
            <span class="h-px w-[6.8vw] bg-ink-500/40" />
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Create account ---------- */

export function SignUp() {
  const [v, setV] = createSignal({ name: '', email: '', password: '', dob: '', acceptTerms: false });
  let values = v();
  const set = (k: string, val: unknown) => { values = { ...values, [k]: val }; setV(values); if (submitted()) setErrors(validateRegister(values)); };
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [submitted, setSubmitted] = createSignal(false);
  const [show, setShow] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [failure, setFailure] = createSignal('');

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    setSubmitted(true);
    const errs = validateRegister(values);
    setErrors(errs);
    if (!isValid(errs)) return;
    setBusy(true);
    setFailure('');
    try {
      const r = await api().auth.register({ ...values, dob: values.dob || undefined });
      setServerDown(false);
      await signedIn(r.token, r.user);
      navigate('/onboarding/interests', { replace: true });
    } catch (er) {
      // A wrong server address shows the server notice; anything the server said goes by the field or above the button.
      if (unreachable(er)) { setServerDown(true); return; }
      const fe = fieldErrors(er);
      setErrors(fe);
      setFailure(Object.keys(fe).length ? '' : errorMessage(er));
    } finally { setBusy(false); }
  }
  const inv = (k: string) => (errors()[k] ? 'true' : 'false');
  // The password rule shows while it isn't met yet (the design has no hint line at rest).
  const pwHint = () => !errors().password && v().password.length > 0 && !!validateRegister({ ...values, password: v().password }).password;

  return (
    <div class="auth-screen pb-[max(env(safe-area-inset-bottom),6vw)]">
      <Hero src="/media/signup-hero.webp" class="h-[82.2vw]">
        <AuthHeroOverlay backTo="/welcome" step={1} />
      </Hero>
      <form class="auth-pad relative -mt-[8.4vw] screen-enter" onSubmit={submit} novalidate>
        <h1 class="text-[clamp(1.5rem,7.5vw,2.4rem)] leading-[1.07] text-forest-900">Create<br />Your Account</h1>
        <p class="auth-lead mt-[2vw]">Join a global community and be part<br />of a brighter tomorrow.</p>
        <div class="mt-[4.2vw] space-y-[2.2vw]">
          <IconField icon={<User class={ICON} />} error={errors().name}>
            <input class="auth-field" placeholder="Full Name" autocomplete="name" aria-label="Full name" value={v().name} aria-invalid={inv('name')} onInput={(e) => set('name', e.currentTarget.value)} />
          </IconField>
          <IconField icon={<Mail class={ICON} />} error={errors().email}>
            <input class="auth-field" type="email" inputmode="email" autocapitalize="none" placeholder="Email Address" autocomplete="email" aria-label="Email address" value={v().email} aria-invalid={inv('email')} onInput={(e) => set('email', e.currentTarget.value)} />
          </IconField>
          <IconField icon={<Lock class={ICON} />} error={errors().password}>
            <input class="auth-field pr-14" type={show() ? 'text' : 'password'} placeholder="Create Password" autocomplete="new-password" aria-label="Password" value={v().password} aria-invalid={inv('password')} onInput={(e) => set('password', e.currentTarget.value)} />
            <button type="button" class="absolute right-[3vw] top-1/2 grid size-10 -translate-y-1/2 place-items-center text-ink-500" aria-label={show() ? 'Hide password' : 'Show password'} onClick={() => setShow(!show())}>{show() ? <Eye class={ICON} /> : <EyeOff class={ICON} />}</button>
          </IconField>
          <Show when={pwHint()}><p class="px-4 text-xs text-ink-500">At least 8 characters, with letters and a number.</p></Show>
          <IconField icon={<CalendarDays class={ICON} />} error={errors().dob}>
            {/* Android's date picker fires change, not always input: listen to both. */}
            <input class={`auth-field auth-date ${v().dob ? '' : 'text-transparent'}`} type="date" aria-label="Date of birth (optional)" max={new Date().toISOString().slice(0, 10)} value={v().dob} aria-invalid={inv('dob')}
              onInput={(e) => set('dob', e.currentTarget.value)} onChange={(e) => set('dob', e.currentTarget.value)} />
            <Show when={!v().dob}><span class="pointer-events-none absolute left-[clamp(2.75rem,12.7vw,3.5rem)] top-1/2 -translate-y-1/2 text-[clamp(0.875rem,3.75vw,1rem)] text-[#8b8b86]">Date of Birth (Optional)</span></Show>
          </IconField>
        </div>
        <label class="mt-[3.4vw] flex items-center gap-[2.2vw] px-[1vw] text-[clamp(0.66rem,3vw,0.9rem)] text-ink-700">
          <span class="relative grid shrink-0 place-items-center">
            <input type="checkbox" class="peer size-[clamp(1.15rem,4.4vw,1.4rem)] appearance-none rounded-full border-[1.5px] border-ink-500/55 bg-white transition checked:border-forest-700 checked:bg-forest-700" checked={v().acceptTerms} aria-invalid={inv('acceptTerms')} onChange={(e) => set('acceptTerms', e.currentTarget.checked)} />
            <Check size={13} stroke-width={3} class="pointer-events-none absolute text-white opacity-0 peer-checked:opacity-100" />
          </span>
          <span>I agree to the <button type="button" class="font-medium text-forest-800" onClick={() => openExternal(`${SITE_URL}/terms`)}>Terms of Service</button> and <button type="button" class="font-medium text-forest-800" onClick={() => openExternal(`${SITE_URL}/privacy`)}>Privacy Policy</button></span>
        </label>
        <Show when={errors().acceptTerms}><p class="field-error px-4" role="alert">{errors().acceptTerms}</p></Show>
        <div class="mt-[4.2vw] space-y-3">
          <ServerNotice />
          <Show when={failure()}><p class="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{failure()}</p></Show>
          <button type="submit" class="auth-btn" disabled={busy()} aria-busy={busy() ? 'true' : 'false'}>
            <Show when={!busy()} fallback={<><Spinner size={20} class="text-white" /><span>Creating your account…</span></>}>
              Create Account <ArrowRight class="absolute right-[6.5vw] size-[clamp(1.1rem,5vw,1.4rem)]" />
            </Show>
          </button>
        </div>
        <SocialButtons />
        <p class="mt-[7vw] text-center auth-small">Already have an account? <a href="#/signin" class="font-semibold text-forest-800">Sign In</a></p>
      </form>
    </div>
  );
}

/* ---------- Sign in (no frame in the design: same layout as Create Account) ---------- */

export function SignIn() {
  const [email, setEmail] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [failure, setFailure] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [show, setShow] = createSignal(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    const form = e.currentTarget as HTMLFormElement;
    const input = { email: (form.elements.namedItem('email') as HTMLInputElement).value, password: (form.elements.namedItem('password') as HTMLInputElement).value };
    const errs = validateLogin(input);
    setErrors(errs);
    if (!isValid(errs)) return;
    setBusy(true);
    setFailure('');
    try {
      const r = await api().auth.login(input.email, input.password);
      setServerDown(false);
      await signedIn(r.token, r.user);
      navigate(r.user.onboarded ? '/' : '/onboarding/interests', { replace: true });
    } catch (er) {
      if (unreachable(er)) { setServerDown(true); return; }
      setErrors(fieldErrors(er));
      setFailure(errorMessage(er));
    } finally { setBusy(false); }
  }

  return (
    <div class="auth-screen pb-[max(env(safe-area-inset-bottom),6vw)]">
      <Hero src="/media/signup-hero.webp" class="h-[82.2vw]">
        <AuthHeroOverlay backTo="/welcome" />
      </Hero>
      <form class="auth-pad relative -mt-[8.4vw] screen-enter" onSubmit={submit} novalidate>
        <h1 class="text-[clamp(1.5rem,7.5vw,2.4rem)] leading-[1.07] text-forest-900">Welcome<br />Back</h1>
        <p class="auth-lead mt-[2vw]">Sign in to continue your journey.</p>
        <div class="mt-[4.2vw] space-y-[2.2vw]">
          <IconField icon={<Mail class={ICON} />} error={errors().email}>
            <input name="email" class="auth-field" type="email" inputmode="email" autocapitalize="none" placeholder="Email Address" autocomplete="email" aria-label="Email address" value={email()} aria-invalid={errors().email ? 'true' : 'false'} onInput={(e) => setEmail(e.currentTarget.value)} />
          </IconField>
          <IconField icon={<Lock class={ICON} />} error={errors().password}>
            <input name="password" class="auth-field pr-14" type={show() ? 'text' : 'password'} placeholder="Password" autocomplete="current-password" aria-label="Password" value={password()} aria-invalid={errors().password ? 'true' : 'false'} onInput={(e) => setPassword(e.currentTarget.value)} />
            <button type="button" class="absolute right-[3vw] top-1/2 grid size-10 -translate-y-1/2 place-items-center text-ink-500" aria-label={show() ? 'Hide password' : 'Show password'} onClick={() => setShow(!show())}>{show() ? <Eye class={ICON} /> : <EyeOff class={ICON} />}</button>
          </IconField>
        </div>
        <div class="mt-2 text-right"><a href="#/forgot" class="auth-small font-medium text-forest-800">Forgot password?</a></div>
        <div class="mt-[3.4vw] space-y-3">
          <ServerNotice />
          <Show when={failure()}><p class="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{failure()}</p></Show>
          <button type="submit" class="auth-btn" disabled={busy()} aria-busy={busy() ? 'true' : 'false'}>
            <Show when={!busy()} fallback={<><Spinner size={20} class="text-white" /><span>Signing in…</span></>}>
              Sign In <ArrowRight class="absolute right-[6.5vw] size-[clamp(1.1rem,5vw,1.4rem)]" />
            </Show>
          </button>
        </div>
        <div class="mt-4 rounded-2xl border border-dashed border-gold-500/60 bg-sand-200/50 px-4 py-3 text-xs text-ink-700">
          <p class="font-medium text-forest-900">Beta demo account</p>
          <p>daniel@kaieteur.demo · Kaieteur2026!</p>
          <button type="button" class="mt-1 font-medium text-forest-700" onClick={() => { setEmail('daniel@kaieteur.demo'); setPassword('Kaieteur2026!'); }}>Fill in demo details</button>
        </div>
        <SocialButtons />
        <p class="mt-[7vw] text-center auth-small">New to Kaieteur? <a href="#/signup" class="font-semibold text-forest-800">Create an account</a></p>
      </form>
    </div>
  );
}

export function Forgot() {
  return (
    <div class="min-h-dvh bg-cream-100 px-5 pt-safe">
      <button type="button" class="mt-2 grid size-11 place-items-center rounded-full bg-white shadow" aria-label="Back" onClick={() => back('/signin')}><ChevronLeft size={22} /></button>
      <div class="mt-10 flex flex-col items-center text-center screen-enter">
        <span class="grid size-20 place-items-center rounded-full bg-forest-100 text-forest-700"><LifeBuoy size={36} /></span>
        <h1 class="mt-5 text-4xl text-forest-900">Reset your password</h1>
        <p class="mt-3 max-w-xs text-ink-500">Password reset emails aren't connected in the beta yet. Contact our support team and we'll help you get back in.</p>
        <button type="button" class="btn-primary mt-8 w-full" onClick={() => openExternal(`${SITE_URL}/contact?subject=Support#contact-form`)}>Contact Support</button>
        <button type="button" class="btn-ghost mt-2" onClick={() => back('/signin')}>Back to sign in</button>
      </div>
    </div>
  );
}

const INTEREST_ICONS: Record<(typeof INTERESTS)[number]['id'], () => JSX.Element> = {
  Travel: () => <Footprints size={22} />, Nature: () => <Leaf size={22} />, Culture: () => <Drama size={22} />, Food: () => <Utensils size={22} />,
  Lifestyle: () => <Building2 size={22} />, Photography: () => <Camera size={22} />, People: () => <Users size={22} />, Wellness: () => <Flower2 size={22} />,
  Sustainability: () => <Lightbulb size={22} />, Wildlife: () => <PawPrint size={22} />, Adventure: () => <MountainSnow size={22} />, 'Social Impact': () => <HandHeart size={22} />,
};

export function Interests() {
  const [picked, setPicked] = createSignal<string[]>(untrack(me)?.interests ?? []);
  const [busy, setBusy] = createSignal(false);
  const toggle = (id: string) => { tap(); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); };
  async function save(skip = false) {
    if (busy()) return;
    setBusy(true);
    try {
      updateMe(await api().me.update(skip ? {} : { interests: picked() }));
      navigate('/onboarding/people');
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  }
  return (
    <div class="flex min-h-dvh flex-col bg-cream-100 px-4 pb-6 pt-safe">
      <div class="flex items-start justify-between pt-2">
        <button type="button" class="grid size-11 place-items-center rounded-full bg-white shadow" aria-label="Back" onClick={() => back('/')}><ChevronLeft size={22} /></button>
        <Logo variant="stack" emblem={79} class="w-[35vw] max-w-[13rem]" /><Steps step={2} />
      </div>
      <h1 class="mt-6 text-center text-[clamp(1.2rem,6vw,2rem)] leading-tight text-forest-900">What are you interested in?</h1>
      <p class="mt-1 text-center text-ink-500">Choose a few topics to personalise your experience.</p>
      <ul class="mt-5 grid grid-cols-3 gap-2.5">
        <For each={INTERESTS}>
          {(it) => {
            const on = () => picked().includes(it.id);
            return (
              <li>
                <button type="button" aria-pressed={on() ? 'true' : 'false'} onClick={() => toggle(it.id)}
                  class={`press relative block aspect-[0.92] w-full overflow-hidden rounded-2xl ${on() ? 'ring-[3px] ring-forest-700' : ''}`}>
                  <img src={it.image} alt="" class="absolute inset-0 size-full object-cover" style={it.id === 'Wellness' ? { 'object-position': '88% 30%', transform: 'scale(1.6)', 'transform-origin': '85% 25%' } : undefined} />
                  <span class="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <span class={`absolute right-2 top-2 grid size-6 place-items-center rounded-full border-2 ${on() ? 'border-forest-700 bg-forest-700' : 'border-white'}`}>{on() ? <Check size={14} class="text-white" /> : null}</span>
                  <span class="absolute inset-x-2 bottom-2 flex flex-col items-start gap-1 text-left text-sm font-medium leading-tight text-white">{INTEREST_ICONS[it.id]()}{it.id}</span>
                </button>
              </li>
            );
          }}
        </For>
      </ul>
      <div class="mt-auto pt-6">
        <button type="button" class="btn-primary w-full py-4" disabled={busy() || picked().length === 0} onClick={() => save()}>
          {picked().length ? <>Continue <ArrowRight size={18} /></> : 'Choose at least one'}
        </button>
        <button type="button" class="btn-ghost mt-1 w-full" onClick={() => save(true)}>Skip for now</button>
      </div>
    </div>
  );
}

export function FindPeople() {
  const [q, setQ] = createSignal('');
  const people = useData(() => api().users.list({ q: q().trim() || undefined, suggested: true, limit: 12 }), () => q());
  const [busy, setBusy] = createSignal(false);
  async function finish() {
    if (busy()) return;
    setBusy(true);
    try {
      updateMe(await api().me.update({ onboarded: true }));
      navigate('/', { replace: true });
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  }
  return (
    <div class="flex min-h-dvh flex-col bg-cream-100 pt-safe">
      <div class="flex items-start justify-between px-4 pt-2">
        <button type="button" class="grid size-11 place-items-center rounded-full bg-white shadow" aria-label="Back" onClick={() => back('/onboarding/interests')}><ChevronLeft size={22} /></button>
        <Logo variant="stack" emblem={79} class="w-[35vw] max-w-[13rem]" /><Steps step={3} />
      </div>
      <div class="px-4">
        <h1 class="mt-6 text-[clamp(1.5rem,7vw,2.4rem)] leading-tight text-forest-900">Find Your People</h1>
        <p class="mt-1 text-ink-500">Follow people to see their stories, photos and experiences in your feed.</p>
        <div class="mt-4"><SearchField value={q()} onInput={setQ} placeholder="Search people, interests or places" /></div>
        <h2 class="mt-5 font-sans text-lg font-semibold text-ink-900">{q() ? 'Results' : 'Suggested for you'}</h2>
      </div>
      <div class="flex-1 divide-y divide-line px-4">
        <Async data={people.data()} loading={people.loading()} error={people.error()} retry={() => people.reload()} skeleton={<SkeletonRows count={6} />}>
          {(list: PersonView[]) => (
            <Show when={list.length} fallback={<p class="py-10 text-center text-sm text-ink-500"><Search size={20} class="mx-auto mb-2" />No one matches “{q()}”.</p>}>
              <For each={list}>{(p) => <PersonRow person={p} />}</For>
            </Show>
          )}
        </Async>
      </div>
      <div class="sticky bottom-0 bg-gradient-to-t from-cream-100 via-cream-100 to-transparent px-4 pb-6 pt-6">
        <button type="button" class="btn-primary w-full py-4" disabled={busy()} onClick={finish}>Continue <ArrowRight size={18} /></button>
        <button type="button" class="btn-ghost mt-1 w-full" onClick={finish}>Skip for now</button>
      </div>
    </div>
  );
}
