import { createSignal } from 'solid-js';

export type Toast = { id: number; text: string; tone: 'ok' | 'error' | 'info' };
const [toasts, setToasts] = createSignal<Toast[]>([]);
export { toasts };

let n = 0;
export function toast(text: string, tone: Toast['tone'] = 'ok') {
  const t = { id: ++n, text, tone };
  setToasts((l) => [...l, t]);
  setTimeout(() => setToasts((l) => l.filter((x) => x.id !== t.id)), 3600);
}

export interface ConfirmOptions {
  title: string;
  body: string;
  confirm: string;
  danger?: boolean;
  /** When set, the user must type this word to enable the confirm button. */
  typeToConfirm?: string;
}
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };
const [pending, setPending] = createSignal<Pending | null>(null);
export { pending as confirmState };

/** Opens the confirm dialog (rendered once in App) and resolves with the user's choice. */
export function confirm(o: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => setPending({ ...o, resolve }));
}
export function answerConfirm(ok: boolean) {
  pending()?.resolve(ok);
  setPending(null);
}
