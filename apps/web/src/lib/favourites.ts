// Favourites ("hearts") and community interest are stored in the visitor's browser.
// A delegated click handler (installed once by BaseLayout) keeps every button in sync,
// whether it was rendered by Astro or by a Solid island.

const KEY = 'kaieteur:favourites';
const JOIN_KEY = 'kaieteur:community-interest';

function read(key: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* storage full or blocked: keep working without persistence */
  }
}

export const isFav = (id: string) => read(KEY).includes(id);

export function toggleFav(id: string): boolean {
  const list = read(KEY);
  const on = !list.includes(id);
  write(KEY, on ? [...list, id] : list.filter((x) => x !== id));
  return on;
}

export const hasJoinInterest = (id: string) => read(JOIN_KEY).includes(id);
export function addJoinInterest(id: string) {
  const list = read(JOIN_KEY);
  if (!list.includes(id)) write(JOIN_KEY, [...list, id]);
}

/** Syncs aria-pressed on every [data-fav] and [data-join] in the document. */
export function syncButtons(root: ParentNode = document) {
  const favs = read(KEY);
  root.querySelectorAll<HTMLElement>('[data-fav]').forEach((b) => b.setAttribute('aria-pressed', String(favs.includes(b.dataset.fav!))));
}
