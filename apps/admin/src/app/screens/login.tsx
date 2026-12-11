import { createSignal, Show, untrack } from 'solid-js';
import Eye from '@lucide/solid/icons/eye';
import EyeOff from '@lucide/solid/icons/eye-off';
import ShieldCheck from '@lucide/solid/icons/shield-check';
import { validateLogin, isValid } from '@kaieteur/shared';
import { signIn } from '../lib/session.ts';
import { errorMessage } from '../lib/data.ts';
import { navigate, here } from '../lib/router.ts';
import { ErrorBox, Logo } from '../components/ui.tsx';
import { loadPlatformPrefs, refreshUnread } from '../components/shell.tsx';

export const DEMO_ACCOUNTS = [
  { email: 'derrick@kaieteur.demo', role: 'Owner (everything)' },
  { email: 'moderator@kaieteur.demo', role: 'Moderator (content and moderation)' },
];

export default function Login(props: { notice?: string }) {
  const [errors, setErrors] = createSignal<Record<string, string>>({});
  const [error, setError] = createSignal(untrack(() => props.notice) ?? '');
  const [busy, setBusy] = createSignal(false);
  const [show, setShow] = createSignal(false);
  let emailEl!: HTMLInputElement;
  let passEl!: HTMLInputElement;

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    const input = { email: emailEl.value.trim(), password: passEl.value };
    const v = validateLogin(input);
    setErrors(v);
    if (!isValid(v)) return;
    setBusy(true);
    setError('');
    try {
      await signIn(input.email, input.password);
      void refreshUnread();
      void loadPlatformPrefs();
      const next = here().query.get('next');
      navigate(next && next.startsWith('/') && next !== '/login' ? next : '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const fill = (email: string) => {
    emailEl.value = email;
    passEl.value = 'Kaieteur2026!';
    setErrors({});
  };

  return (
    <div class="grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      <div class="relative hidden overflow-hidden bg-forest-950 lg:block">
        <img src="/media/welcome-falls.webp" alt="" class="absolute inset-0 size-full object-cover opacity-80" />
        <div class="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/30 to-forest-950/40" />
        <div class="absolute left-10 top-10"><Logo light /></div>
        <p class="absolute bottom-12 left-10 max-w-sm font-display text-[2.4rem] leading-tight text-white">Nature inspires a brighter tomorrow.</p>
      </div>
      <div class="flex items-center justify-center px-6 py-12">
        <div class="w-full max-w-sm">
          <div class="mb-8 lg:hidden"><Logo /></div>
          <p class="flex items-center gap-2 text-[0.78rem] font-semibold uppercase tracking-[0.18em] text-gold-600"><ShieldCheck size={16} /> Staff only</p>
          <h1 class="mt-2 font-sans text-[1.9rem] font-bold tracking-tight">Sign in to the dashboard</h1>
          <p class="mt-1 text-ink-700">Use your Kaieteur staff account.</p>
          <form class="mt-6 space-y-4" novalidate onSubmit={submit}>
            <Show when={error()}><ErrorBox message={error()} /></Show>
            <label class="block">
              <span class="label">Email</span>
              <input ref={emailEl} type="email" name="email" autocomplete="username" class="field py-2.5" aria-invalid={errors().email ? 'true' : undefined} />
              <Show when={errors().email}><span class="field-error block">{errors().email}</span></Show>
            </label>
            <label class="block">
              <span class="label">Password</span>
              <span class="relative block">
                <input ref={passEl} type={show() ? 'text' : 'password'} name="password" autocomplete="current-password" class="field py-2.5 pr-10" aria-invalid={errors().password ? 'true' : undefined} />
                <button type="button" class="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-ink-500 hover:text-ink-900" aria-label={show() ? 'Hide password' : 'Show password'} onClick={() => setShow(!show())}>
                  {show() ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
              <Show when={errors().password}><span class="field-error block">{errors().password}</span></Show>
            </label>
            <button type="submit" class="btn-primary w-full py-2.5 text-[0.92rem]" disabled={busy()}>{busy() ? 'Signing in…' : 'Sign in'}</button>
          </form>
          <div class="mt-6 rounded-xl border border-dashed border-gold-500/50 bg-sand-200/40 p-4 text-[0.82rem]">
            <p class="font-semibold text-ink-900">Beta demo accounts</p>
            <p class="mt-0.5 text-ink-700">Password for both: Kaieteur2026!</p>
            <ul class="mt-2 space-y-1">
              {DEMO_ACCOUNTS.map((a) => (
                <li class="flex items-center justify-between gap-2">
                  <span><span class="font-medium">{a.email}</span><br /><span class="text-xs text-ink-500">{a.role}</span></span>
                  <button type="button" class="btn-outline btn-sm" onClick={() => fill(a.email)}>Fill in</button>
                </li>
              ))}
            </ul>
          </div>
          <p class="mt-6 text-xs text-ink-500">Forgotten your password? Ask the platform owner to reset it from Users. Password-reset email isn't connected in the beta.</p>
        </div>
      </div>
    </div>
  );
}
