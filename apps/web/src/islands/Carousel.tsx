import { createSignal, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { ChevronLeft, ChevronRight } from '@lucide/solid';

/** Scroll-snap carousel. Children are static cards rendered by Astro; this island only adds the controls. */
export default function Carousel(props: { children?: JSX.Element; label: string; tone?: 'light' | 'dark'; itemClass?: string }) {
  let track: HTMLDivElement | undefined;
  const [atStart, setAtStart] = createSignal(true);
  const [atEnd, setAtEnd] = createSignal(false);

  const update = () => {
    if (!track) return;
    setAtStart(track.scrollLeft < 8);
    setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 8);
  };
  const go = (dir: 1 | -1) => track?.scrollBy({ left: dir * Math.max(280, track.clientWidth * 0.8), behavior: 'smooth' });

  onSettled(() => {
    update();
    const ro = new ResizeObserver(update);
    if (track) ro.observe(track);
    return () => ro.disconnect();
  });

  const btn = 'absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white text-forest-900 shadow-lg transition hover:scale-105 disabled:opacity-0 md:grid';
  return (
    <div class="relative" role="region" aria-roledescription="carousel" aria-label={props.label}>
      <button type="button" class={`${btn} -left-5`} aria-label="Previous" disabled={atStart()} onClick={() => go(-1)}>
        <ChevronLeft size={20} />
      </button>
      <div
        ref={track}
        onScroll={update}
        tabindex="0"
        class={`scrollbar-none -mx-1 flex snap-x snap-mandatory gap-5 overflow-x-auto px-1 pb-2 [&_astro-slot>*]:shrink-0 [&_astro-slot>*]:snap-start ${props.itemClass ?? '[&_astro-slot>*]:w-[78%] sm:[&_astro-slot>*]:w-[44%] lg:[&_astro-slot>*]:w-[calc(25%-15px)]'}`}
      >
        {props.children}
      </div>
      <button type="button" class={`${btn} -right-5`} aria-label="Next" disabled={atEnd()} onClick={() => go(1)}>
        <ChevronRight size={20} />
      </button>
    </div>
  );
}
