// Headline figures for the demo dataset. `demo_metrics` (seeded with the sample data) holds the
// numbers shown in the dashboard designs. The first time a figure is read, the current row count is
// remembered; from then on the figure moves with the data. Without the document (a real database),
// every figure is simply the live count.

import type { Store } from './db.ts';

export interface DemoMetrics {
  id: 'demo';
  figures: Record<string, [value: number, change: number]>;
  base: Record<string, number>;
  [section: string]: any;
}

export function demoFigures(store: Store) {
  const doc = store.get<DemoMetrics>('demo_metrics', 'demo');
  let dirty = false;
  return {
    doc,
    /** The figure to show for `key`, given the live count of matching rows. */
    value(key: string, live: number): number {
      const f = doc?.figures[key];
      if (!doc || !f) return live;
      if (doc.base[key] === undefined) {
        doc.base[key] = live;
        dirty = true;
      }
      return Math.max(0, f[0] + live - doc.base[key]!);
    },
    change<T extends number | null>(key: string, computed: T): number | T {
      return doc?.figures[key]?.[1] ?? computed;
    },
    save() {
      if (doc && dirty) store.put('demo_metrics', doc);
      dirty = false;
    },
  };
}
