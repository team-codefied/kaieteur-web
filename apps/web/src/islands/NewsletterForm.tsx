import { createSignal, onSettled, Show } from 'solid-js';
import { CheckCircle2, Loader2, Mail } from '@lucide/solid';
import { ApiRequestError, validateNewsletter } from '@kaieteur/shared';
import { api } from '../lib/api.ts';

export default function NewsletterForm(props: { source: string; tone?: 'light' | 'dark'; compact?: boolean }) {
  const [email, setEmail] = createSignal('');
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [done, setDone] = createSignal<'' | 'new' | 'existing'>('');
  const [ready, setReady] = createSignal(false);
  onSettled(() => { setReady(true); });

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return;
    // Read the live input: a signal read in the same tick as a write may be stale (Solid 2 batching).
    const input = (e.currentTarget as HTMLFormElement).querySelector<HTMLInputElement>("input[type=email]");
    const value = (input?.value ?? email()).trim();
    const errs = validateNewsletter({ email: value });
    if (errs.email) return setError(errs.email);
    setError('');
    setBusy(true);
    try {
      const r = await api.newsletter(value, props.source);
      setDone(r.alreadySubscribed ? 'existing' : 'new');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.fields?.email ?? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Show
      when={!done()}
      fallback={
        <div class="flex items-start gap-3 rounded-2xl bg-forest-100 p-4 text-sm text-forest-900" role="status">
          <CheckCircle2 size={20} class="mt-0.5 shrink-0" />
          <span>
            {done() === 'existing' ? 'You\'re already on the list. Thanks for staying inspired!' : 'You\'re subscribed! Look out for travel stories in your inbox.'}
            <span class="mt-1 block text-xs text-forest-700/80">Beta: email delivery is not connected yet; your subscription is saved.</span>
          </span>
        </div>
      }
    >
      <form onSubmit={submit} novalidate class="flex flex-col gap-3">
        <label class="sr-only" for={`nl-${props.source}`}>Email address</label>
        <div class="relative">
          <Mail size={18} class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-500" />
          <input
            id={`nl-${props.source}`}
            type="email"
            autocomplete="email"
            placeholder="Your email address"
            class="field pl-11"
            value={email()}
            onInput={(e) => setEmail(e.currentTarget.value)}
            aria-invalid={(!!error()) ? 'true' : 'false'}
            aria-describedby={error() ? `nl-err-${props.source}` : undefined}
          />
        </div>
        <Show when={error()}>
          <p id={`nl-err-${props.source}`} class="field-error -mt-1">{error()}</p>
        </Show>
        <button type="submit" class="btn-primary w-full" disabled={busy() || !ready()}>
          <Show when={busy()} fallback="Subscribe">
            <Loader2 size={16} class="animate-spin" /> Subscribing…
          </Show>
        </button>
      </form>
    </Show>
  );
}
