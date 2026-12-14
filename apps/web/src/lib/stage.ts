/** Inline custom properties that place an element on a design-size stage (see global.css). */
export function pos(x: number, y: number, more: { w?: number; h?: number; fs?: number; lh?: number; gap?: number } = {}): string {
  return Object.entries({ x, y, ...more }).map(([k, v]) => `--${k}:${v}`).join(';');
}
