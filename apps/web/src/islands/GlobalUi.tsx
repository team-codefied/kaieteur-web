// One island mounted by the layout. It handles delegated UI that can be triggered from
// static Astro markup or other islands:
//   [data-join]   → "Join community" sheet (website joining continues in the app)
//   [data-video]  → video modal (falls back to a "coming soon" message without a URL)
//   [data-fav]    → favourite toggle (persisted in localStorage)
import { createSignal, onSettled, Show } from 'solid-js';
import { CheckCircle2, Smartphone, PlayCircle } from '@lucide/solid';
import Modal from './Modal.tsx';
import { addJoinInterest, syncButtons, toggleFav } from '../lib/favourites.ts';
import { toast } from '../lib/toast.ts';

interface Props {
  appStoreHref: string;
  playStoreHref: string;
}

export default function GlobalUi(props: Props) {
  const [join, setJoin] = createSignal<{ id: string; name: string } | null>(null);
  const [video, setVideo] = createSignal<{ title: string; src: string } | null>(null);

  onSettled(() => {
    syncButtons();
    const onClick = (ev: MouseEvent) => {
      const t = ev.target as HTMLElement;
      const fav = t.closest<HTMLElement>('[data-fav]');
      if (fav) {
        ev.preventDefault();
        ev.stopPropagation();
        const on = toggleFav(fav.dataset.fav!);
        document.querySelectorAll<HTMLElement>(`[data-fav="${CSS.escape(fav.dataset.fav!)}"]`).forEach((b) => b.setAttribute('aria-pressed', String(on)));
        toast(on ? 'Saved to your favourites on this device.' : 'Removed from favourites.');
        return;
      }
      const j = t.closest<HTMLElement>('[data-join]');
      if (j) {
        ev.preventDefault();
        const id = j.dataset.join!;
        addJoinInterest(id);
        document.querySelectorAll<HTMLElement>(`[data-join="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute('aria-pressed', 'true'));
        setJoin({ id, name: j.dataset.joinName ?? 'this community' });
        return;
      }
      const v = t.closest<HTMLElement>('[data-video]');
      if (v) {
        ev.preventDefault();
        setVideo({ title: v.dataset.videoTitle ?? 'Video', src: v.dataset.video ?? '' });
      }
    };
    document.addEventListener('click', onClick);
    // Islands render later than static HTML; re-sync once they settle.
    const timer = setTimeout(() => syncButtons(), 400);
    return () => {
      document.removeEventListener('click', onClick);
      clearTimeout(timer);
    };
  });

  return (
    <>
      <Modal open={!!join()} onClose={() => setJoin(null)} title="Join community">
        <div class="text-center">
          <span class="mx-auto grid size-14 place-items-center rounded-full bg-forest-100 text-forest-700">
            <CheckCircle2 size={28} />
          </span>
          <h2 class="mt-4 text-2xl text-forest-900">You're almost in!</h2>
          <p class="mt-2 text-sm leading-6 text-ink-700">
            We've noted your interest in <strong>{join()?.name}</strong>. Members join, post and chat inside the Kaieteur app.
            Download it and sign in to finish joining.
          </p>
          <div class="mt-6 flex flex-col gap-3">
            <a href={props.appStoreHref} class="btn-primary w-full" data-autofocus>
              <Smartphone size={18} /> Get the iOS app
            </a>
            <a href={props.playStoreHref} class="btn-outline w-full">
              <Smartphone size={18} /> Get the Android app
            </a>
          </div>
          <p class="mt-4 text-xs text-ink-500">Beta: joining is completed in the app; the website remembers your interest on this device.</p>
        </div>
      </Modal>

      <Modal open={!!video()} onClose={() => setVideo(null)} title={video()?.title ?? 'Video'} wide>
        <h2 class="pr-10 text-2xl text-forest-900">{video()?.title}</h2>
        <Show
          when={video()?.src}
          fallback={
            <div class="mt-5 grid aspect-video place-items-center rounded-2xl bg-forest-900 text-center text-white">
              <div class="px-6">
                <PlayCircle size={44} class="mx-auto text-gold-400" />
                <p class="mt-3 font-display text-xl">Our film is in production</p>
                <p class="mt-1 text-sm text-white/70">The full story video will appear here once the client supplies it.</p>
              </div>
            </div>
          }
        >
          <video class="mt-5 aspect-video w-full rounded-2xl bg-black" src={video()!.src} controls autoplay playsinline />
        </Show>
      </Modal>
    </>
  );
}
