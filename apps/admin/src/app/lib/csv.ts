/** Builds a CSV file in the browser and saves it. Values are quoted; formula-like cells are neutralised. */
export function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return false;
  const headers = Object.keys(rows[0]!);
  const cell = (v: unknown) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheets from running it as a formula
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(cell).join(','), ...rows.map((r) => headers.map((h) => cell(r[h])).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Loads every page of a paged admin list (up to 2,000 rows) for export. */
export async function fetchAll<T>(load: (page: number) => Promise<{ items: T[]; pages: number }>): Promise<T[]> {
  const first = await load(1);
  const out = [...first.items];
  for (let p = 2; p <= Math.min(first.pages, 20); p++) out.push(...(await load(p)).items);
  return out;
}
