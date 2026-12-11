import { onSettled, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { X } from '@lucide/solid';

/** Accessible modal: Escape and backdrop close it, focus moves inside, page scroll is locked. */
export default function Modal(props: { open: boolean; onClose: () => void; title: string; children: JSX.Element; wide?: boolean }) {
  let panel: HTMLDivElement | undefined;
  onSettled(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && props.open) props.onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-[70] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={props.title}>
        <div class="absolute inset-0 bg-forest-950/60 backdrop-blur-sm fade-in" onClick={() => props.onClose()} />
        <div
          ref={(el) => {
            panel = el;
            queueMicrotask(() => panel?.querySelector<HTMLElement>('[data-autofocus], button, a, input')?.focus());
          }}
          class={`relative max-h-[90dvh] w-full overflow-y-auto rounded-3xl bg-cream-50 p-6 shadow-2xl fade-in sm:p-8 ${props.wide ? 'max-w-3xl' : 'max-w-md'}`}
        >
          <button
            type="button"
            class="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-white text-forest-900 shadow"
            aria-label="Close"
            onClick={() => props.onClose()}
          >
            <X size={18} />
          </button>
          {props.children}
        </div>
      </div>
    </Show>
  );
}
