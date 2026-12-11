import { createSignal, For, onSettled, Show } from 'solid-js';
import { Menu, X, Smartphone, ArrowRight } from '@lucide/solid';
import { Portal } from '@solidjs/web';

interface Props {
  links: { href: string; label: string }[];
  current: string;
}

export default function MobileMenu(props: Props) {
  const [open, setOpen] = createSignal(false);

  const set = (v: boolean) => {
    setOpen(v);
    document.documentElement.style.overflow = v ? 'hidden' : '';
  };

  onSettled(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && set(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  });

  return (
    <div class="xl:hidden">
      <button
        type="button"
        class="grid size-11 place-items-center rounded-full border border-forest-900/15 bg-white/80 text-forest-900 backdrop-blur"
        aria-label="Open menu"
        aria-expanded={(open()) ? 'true' : 'false'}
        aria-controls="mobile-menu"
        onClick={() => set(true)}
      >
        <Menu size={22} />
      </button>
      <Show when={open()}>
        {/* Portal: the sticky header uses backdrop-filter, which would otherwise trap position:fixed. */}
        <Portal>
        <div class="fixed inset-0 z-[60]" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Site menu">
          <div class="absolute inset-0 bg-forest-950/50 backdrop-blur-sm fade-in" onClick={() => set(false)} />
          <nav class="absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col bg-cream-50 p-6 shadow-2xl fade-in">
            <div class="mb-6 flex items-center justify-between">
              <span class="font-display text-2xl text-forest-900">Menu</span>
              <button
                type="button"
                class="grid size-10 place-items-center rounded-full bg-white text-forest-900 shadow"
                aria-label="Close menu"
                onClick={() => set(false)}
              >
                <X size={20} />
              </button>
            </div>
            <ul class="flex flex-col gap-1">
              <For each={props.links}>
                {(l) => {
                  const active = () => (l.href === '/' ? props.current === '/' : props.current.startsWith(l.href));
                  return (
                    <li>
                      <a
                        href={l.href}
                        class={`flex items-center justify-between rounded-xl px-4 py-3.5 text-base transition ${
                          active() ? 'bg-forest-900 text-white' : 'text-ink-900 hover:bg-white'
                        }`}
                        aria-current={active() ? 'page' : undefined}
                      >
                        {l.label}
                        <ArrowRight size={16} class="opacity-60" />
                      </a>
                    </li>
                  );
                }}
              </For>
            </ul>
            <a href="/download" class="btn-primary mt-auto w-full">
              <Smartphone size={18} /> Download App
            </a>
          </nav>
        </div>
        </Portal>
      </Show>
    </div>
  );
}
