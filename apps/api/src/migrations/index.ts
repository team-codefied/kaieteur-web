// Add new migrations to the END of this list, with the next number. Never edit or reorder released ones.
import type { Migration } from './types.ts';
import { baseline } from './0001-baseline.ts';

export const migrations: Migration[] = [baseline];
