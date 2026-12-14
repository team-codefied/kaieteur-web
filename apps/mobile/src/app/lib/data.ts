import { createEffect, createSignal, onCleanup, untrack } from 'solid-js';
import { ApiRequestError } from '@kaieteur/shared';

export function errorMessage(e: unknown): string {
  if (e instanceof ApiRequestError) return e.message;
  return 'Something went wrong. Please try again.';
}

/** Small data loader with loading / error / reload, independent of Solid's async primitives. */
export function useData<T>(fn: () => Promise<T>, key?: () => unknown) {
  const [data, setData] = createSignal<T | undefined>(undefined);
  const [error, setError] = createSignal<string | null>(null);
  const [loading, setLoading] = createSignal(true);
  let seq = 0;
  let alive = true;
  onCleanup(() => (alive = false));

  async function load(silent = false) {
    const my = ++seq;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const d = await untrack(fn);
      if (alive && my === seq) setData(() => d);
    } catch (e) {
      if (alive && my === seq) setError(errorMessage(e));
    } finally {
      if (alive && my === seq) setLoading(false);
    }
  }

  createEffect(
    () => key?.(),
    () => {
      void load();
    },
  );

  return { data, error, loading, reload: load, mutate: (v: T | undefined) => setData(() => v) };
}

/** Field-error helper for forms backed by shared validators. */
export function fieldErrors(e: unknown): Record<string, string> {
  return e instanceof ApiRequestError && e.fields ? e.fields : {};
}
