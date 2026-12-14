import { createSignal, untrack } from 'solid-js';
import { here, setQuery } from './router.ts';
import { useData } from './data.ts';

type Filters = Record<string, string>;

/**
 * State for a filterable, paged admin list. Filters live in the URL (so links like
 * `/moderation?tab=pending` work) and the selected row is `?id=`.
 */
export function useList<T>(load: (q: Record<string, string | number>) => Promise<T>, defaults: Filters, options: { preselect?: boolean } = {}) {
  const q = here().query;
  const initial: Filters = {};
  for (const k of Object.keys(defaults)) initial[k] = q.get(k) ?? defaults[k]!;
  const [filters, setFilters] = createSignal<Filters>(initial);
  const [page, setPage] = createSignal(Number(q.get('page')) || 1);
  const [pageSize, setPageSize] = createSignal(10);
  const [picked, setSelectedId] = createSignal<string | null>(q.get('id'));
  const [dismissed, setDismissed] = createSignal(false);

  const data = useData(
    () => {
      const f = untrack(filters);
      const clean: Filters = {};
      for (const [k, v] of Object.entries(f)) if (v) clean[k] = v;
      return load({ ...clean, page: untrack(page), pageSize: untrack(pageSize) });
    },
    () => JSON.stringify([filters(), page(), pageSize()]),
  );

  /** With `preselect`, wide screens show the first row's details until the panel is closed, as in the mockups. */
  const selected = () => {
    if (picked()) return picked();
    if (!options.preselect || dismissed() || window.innerWidth < 1280) return null;
    return (data.data() as { items?: { id: string }[] } | undefined)?.items?.[0]?.id ?? null;
  };

  function set(key: string, value: string) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
    setQuery(key, value === defaults[key] ? null : value);
    setQuery('page', null);
  }

  return {
    ...data,
    filters,
    f: (k: string) => filters()[k] ?? '',
    set,
    page,
    pageSize,
    setPage: (p: number) => {
      setPage(p);
      setQuery('page', p > 1 ? String(p) : null);
    },
    setPageSize: (n: number) => {
      setPageSize(n);
      setPage(1);
    },
    selected,
    select: (id: string | null) => {
      setSelectedId(id);
      setDismissed(!id);
      setQuery('id', id);
      // Below xl the detail panel sits under the table: bring it into view.
      if (id && window.innerWidth < 1280) setTimeout(() => document.querySelector('aside[data-detail]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    },
  };
}

/** Checkbox selection for bulk actions. */
export function useSelection() {
  const [ids, setIds] = createSignal<Set<string>>(new Set());
  return {
    ids,
    has: (id: string) => ids().has(id),
    toggle: (id: string) =>
      setIds((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      }),
    setAll: (list: string[], on: boolean) => setIds(on ? new Set(list) : new Set<string>()),
    clear: () => setIds(new Set<string>()),
    size: () => ids().size,
  };
}
