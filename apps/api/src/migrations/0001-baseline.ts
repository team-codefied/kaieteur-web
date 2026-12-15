import type { Migration } from './types.ts';

/** Marks the starting point: databases created before migrations existed are treated as already up to date. */
export const baseline: Migration = {
  id: '0001-baseline',
  up() {},
};
