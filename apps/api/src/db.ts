// Tiny document store on Node's built-in SQLite. Each collection holds JSON
// documents keyed by id. Good enough for a demo dataset of a few thousand rows;
// a production backend would replace this with a relational schema.

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export type Doc = { id: string };

export class Store {
  private db: DatabaseSync;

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

  putMany<T extends Doc>(col: string, docs: T[]) {
    this.db.exec('BEGIN');
    try {
      for (const d of docs) this.put(col, d);
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }

  getMeta(key: string): string | null {
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  setMeta(key: string, value: string) {
    this.db.prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)').run(key, value);
  }

  wipe() {
    this.db.exec('DELETE FROM docs; DELETE FROM meta;');
  }

  close() {
    this.db.close();
  }
}
