import type { Store } from '../db.ts';

/**
 * A one-off change to data that already exists in a database (rename a field, backfill a default, fix a value).
 * Each migration runs once per database, in the order of its id, inside one transaction: if it throws, nothing
 * from that migration is kept and the deploy stops.
 *
 * Write `up` so that running it twice would also be harmless (check before changing), because a database copied
 * from another server may already contain the change.
 */
export interface Migration {
  /** Sortable and never changed once released, for example "0002-add-user-locale". */
  id: string;
  up(store: Store): void | Promise<void>;
}
