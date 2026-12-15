// Tiny document store on Node's built-in SQLite. Each collection holds JSON
// documents keyed by id. Good enough for a demo dataset of a few thousand rows;
// a production backend would replace this with a relational schema.

import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { dirname } from 'node:path';

export type Doc = { id: string };

export class Store {
  private db: DatabaseSync;
  private depth = 0;

  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS docs (
        collection TEXT NOT NULL,
        id TEXT NOT NULL,
        data TEXT NOT NULL,
        PRIMARY KEY (collection, id)
      );
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      -- Migrations that have run, so each runs once (see src/migrations).
      CREATE TABLE IF NOT EXISTS migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
      -- Seed documents that were inserted once, so seeding never overwrites or resurrects anything.
      CREATE TABLE IF NOT EXISTS seeded (collection TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY (collection, id));
    `);
  }

  all<T extends Doc>(col: string): T[] {
    const rows = this.db.prepare('SELECT data FROM docs WHERE collection = ?').all(col) as { data: string }[];
    return rows.map((r) => JSON.parse(r.data) as T);
  }

  get<T extends Doc>(col: string, id: string): T | null {
    const row = this.db.prepare('SELECT data FROM docs WHERE collection = ? AND id = ?').get(col, id) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as T) : null;
  }

  find<T extends Doc>(col: string, pred: (t: T) => boolean): T | null {
    return this.all<T>(col).find(pred) ?? null;
  }

  filter<T extends Doc>(col: string, pred: (t: T) => boolean): T[] {
    return this.all<T>(col).filter(pred);
  }

  put<T extends Doc>(col: string, doc: T): T {
    this.db.prepare('INSERT OR REPLACE INTO docs (collection, id, data) VALUES (?, ?, ?)').run(col, doc.id, JSON.stringify(doc));
    return doc;
  }

  patch<T extends Doc>(col: string, id: string, changes: Partial<T>): T | null {
    const cur = this.get<T>(col, id);
    if (!cur) return null;
    return this.put(col, { ...cur, ...changes, id });
  }

  remove(col: string, id: string): boolean {
    return this.db.prepare('DELETE FROM docs WHERE collection = ? AND id = ?').run(col, id).changes > 0;
  }

  /** Runs fn in one transaction. Nested calls join the outer one. Rolls everything back if fn throws. */
  transaction<R>(fn: () => R): R {
    if (this.depth > 0) return fn();
    this.db.exec('BEGIN');
    this.depth++;
    try {
      const r = fn();
      this.db.exec('COMMIT');
      return r;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    } finally {
      this.depth--;
    }
  }

  /** Same as transaction() for work that awaits. Nothing else may write to this store meanwhile. */
  async transactionAsync<R>(fn: () => Promise<R>): Promise<R> {
    if (this.depth > 0) return fn();
    this.db.exec('BEGIN');
    this.depth++;
    try {
      const r = await fn();
      this.db.exec('COMMIT');
      return r;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    } finally {
      this.depth--;
    }
  }

  putMany<T extends Doc>(col: string, docs: T[]) {
    this.transaction(() => { for (const d of docs) this.put(col, d); });
  }

  /** Inserts the document only when that id does not exist yet. Returns whether it was inserted. */
  insertIfMissing<T extends Doc>(col: string, doc: T): boolean {
    return this.db.prepare('INSERT OR IGNORE INTO docs (collection, id, data) VALUES (?, ?, ?)').run(col, doc.id, JSON.stringify(doc)).changes > 0;
  }

  /** "collection:id" of every seed document that was inserted before. */
  seededKeys(): Set<string> {
    const rows = this.db.prepare('SELECT collection, id FROM seeded').all() as { collection: string; id: string }[];
    return new Set(rows.map((r) => r.collection + ':' + r.id));
  }

  markSeeded(col: string, id: string) {
    this.db.prepare('INSERT OR IGNORE INTO seeded (collection, id) VALUES (?, ?)').run(col, id);
  }

  appliedMigrations(): Set<string> {
    const rows = this.db.prepare('SELECT id FROM migrations').all() as { id: string }[];
    return new Set(rows.map((r) => r.id));
  }

  recordMigration(id: string, at = new Date()) {
    this.db.prepare('INSERT OR IGNORE INTO migrations (id, applied_at) VALUES (?, ?)').run(id, at.toISOString());
  }

  /** Writes a consistent copy of the whole database to a new file (SQLite VACUUM INTO). */
  backup(file: string) {
    mkdirSync(dirname(file), { recursive: true });
    if (existsSync(file)) unlinkSync(file);
    this.db.exec(`VACUUM INTO '${file.replaceAll("'", "''")}'`);
  }

  getMeta(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  setMeta(key: string, value: string) {
    this.db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(key, value);
  }

  wipe() {
    this.db.exec('DELETE FROM docs; DELETE FROM meta; DELETE FROM seeded;');
  }

  close() {
    this.db.close();
  }
}
