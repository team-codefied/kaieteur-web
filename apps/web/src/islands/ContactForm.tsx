import { createSignal, For, onSettled, Show, untrack } from 'solid-js';
import { ArrowRight, CheckCircle2, Loader2, AlertTriangle } from '@lucide/solid';
import { ApiRequestError, CONTACT_SUBJECTS, LIMITS, validateContact, type FieldErrors } from '@kaieteur/shared';
import { api } from '../lib/api.ts';

const empty = { firstName: '', lastName: '', email: '', subject: '', message: '' };

export default function ContactForm(props: { initialSubject?: string }) {
  const initialSubject = untrack(() => props.initialSubject ?? '');
  const start = { ...empty, subject: (CONTACT_SUBJECTS as readonly string[]).includes(initialSubject) ? initialSubject : '' };
  const [v, setV] = createSignal(start);
  const [errors, setErrors] = createSignal<FieldErrors>({});
  const [touched, setTouched] = createSignal<Record<string, boolean>>({});
  const [busy, setBusy] = createSignal(false);
  const [failure, setFailure] = createSignal('');
  const [sentTo, setSentTo] = createSignal('');
  // Rendered disabled on the server so a click before hydration can't trigger a native submit.
  const [ready, setReady] = createSignal(false);
  onSettled(() => { setReady(true); });

  // Solid 2 batches writes, so reading v() right after setV() can be stale (e.g. browser autofill
  // fills several fields in one tick). Keep synchronous working copies as the source of truth.
  let values = { ...start };
  let touchedNow: Record<string, boolean> = {};
  const put = (next: typeof empty) => { values = next; setV(next); };
  const markTouched = (next: Record<string, boolean>) => { touchedNow = next; setTouched(next); };
  const set = (k: keyof typeof empty, val: string) => {
    put({ ...values, [k]: val });
    if (touchedNow[k]) setErrors(validateContact(values));
  };
  const blur = (k: string) => {
    markTouched({ ...touchedNow, [k]: true });
    setErrors(validateContact(values));
  };
  const err = (k: string) => (touched()[k] ? errors()[k] : undefined);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (busy()) return; // duplicate-submit guard
    const current = values;
    const errs = validateContact(current);
    setErrors(errs);
    markTouched({ firstName: true, lastName: true, email: true, subject: true, message: true });
    if (Object.keys(errs).length) {
      document.getElementById(`cf-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    setBusy(true);
    setFailure('');
    try {
      await api.contact(current);
      setSentTo(current.email.trim());
      put({ ...empty });
      markTouched({});
    } catch (er) {
      if (er instanceof ApiRequestError && er.fields) setErrors(er.fields);
      setFailure(er instanceof ApiRequestError ? er.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const field = (k: keyof typeof empty, label: string, input: (id: string, invalid: boolean) => any) => (
    <div>
      <label class="field-label" for={`cf-${k}`}>{label} <span class="text-red-600" aria-hidden="true">*</span></label>
      {input(`cf-${k}`, !!err(k))}
      <Show when={err(k)}><p class="field-error" id={`cf-${k}-err`}>{err(k)}</p></Show>
    </div>
  );

  return (
    <Show
      when={!sentTo()}
      fallback={
        <div class="rounded-2xl bg-white p-8 text-center" role="status">
          <CheckCircle2 size={44} class="mx-auto text-forest-700" />
          <h3 class="mt-4 text-2xl text-forest-900">Message sent. Thank you!</h3>
          <p class="mt-2 text-sm text-ink-700">We'll reply to <strong>{sentTo()}</strong>, usually within 24 hours on business days.</p>
          <p class="mt-1 text-xs text-ink-500">Beta: your message is saved to the team inbox; email notifications aren't connected yet.</p>
          <button type="button" class="btn-outline mt-6" onClick={() => setSentTo('')}>Send another message</button>
        </div>
      }
    >
      <form onSubmit={submit} novalidate class="space-y-5" aria-describedby={failure() ? 'cf-failure' : undefined}>
        <div class="grid gap-5 rounded-2xl bg-white p-5 sm:grid-cols-2 sm:p-6">
          {field('firstName', 'First Name', (id, invalid) => (
            <input id={id} class="field" autocomplete="given-name" placeholder="John" value={v().firstName} aria-invalid={(invalid) ? 'true' : 'false'}
              aria-describedby={invalid ? `${id}-err` : undefined} onInput={(e) => set('firstName', e.currentTarget.value)} onBlur={() => blur('firstName')} />
          ))}
          {field('lastName', 'Last Name', (id, invalid) => (
            <input id={id} class="field" autocomplete="family-name" placeholder="Doe" value={v().lastName} aria-invalid={(invalid) ? 'true' : 'false'}
              aria-describedby={invalid ? `${id}-err` : undefined} onInput={(e) => set('lastName', e.currentTarget.value)} onBlur={() => blur('lastName')} />
          ))}
          {field('email', 'Email Address', (id, invalid) => (
            <input id={id} type="email" class="field" autocomplete="email" placeholder="you@example.com" value={v().email} aria-invalid={(invalid) ? 'true' : 'false'}
              aria-describedby={invalid ? `${id}-err` : undefined} onInput={(e) => set('email', e.currentTarget.value)} onBlur={() => blur('email')} />
          ))}
          {field('subject', 'Subject', (id, invalid) => (
            <select id={id} class="field appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%236b726e%22 stroke-width=%222%22><path d=%22m4 6 4 4 4-4%22/></svg>')] bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10"
              value={v().subject} aria-invalid={(invalid) ? 'true' : 'false'} aria-describedby={invalid ? `${id}-err` : undefined}
              onChange={(e) => { set('subject', e.currentTarget.value); blur('subject'); }}>
              <option value="" disabled>Select a subject</option>
              <For each={CONTACT_SUBJECTS}>{(s) => <option value={s} selected={v().subject === s}>{s}</option>}</For>
            </select>
          ))}
          <div class="sm:col-span-2">
            {field('message', 'Your Message', (id, invalid) => (
              <div class="relative">
                <textarea id={id} rows="6" class="field resize-y pb-7" placeholder="Tell us how we can help…" maxlength={LIMITS.contactMessage}
                  value={v().message} aria-invalid={(invalid) ? 'true' : 'false'} aria-describedby={invalid ? `${id}-err` : `${id}-count`}
                  onInput={(e) => set('message', e.currentTarget.value)} onBlur={() => blur('message')} />
                <span id={`${id}-count`} class={`absolute bottom-3 right-4 text-xs ${v().message.length >= LIMITS.contactMessage ? 'text-red-600' : 'text-ink-500'}`}>
                  {v().message.length}/{LIMITS.contactMessage}
                </span>
              </div>
            ))}
          </div>
        </div>
        <Show when={failure()}>
          <p id="cf-failure" class="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            <AlertTriangle size={18} class="mt-0.5 shrink-0" /> {failure()}
          </p>
        </Show>
        <button type="submit" class="btn-gold w-full py-3.5" disabled={busy() || !ready()}>
          <Show when={busy()} fallback={<>Send Message <ArrowRight size={16} /></>}>
            <Loader2 size={16} class="animate-spin" /> Sending…
          </Show>
        </button>
      </form>
    </Show>
  );
}
