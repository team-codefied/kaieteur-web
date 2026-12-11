// Minimal toast notifications without a framework dependency.
let host: HTMLElement | null = null;

export function toast(message: string, tone: 'info' | 'error' = 'info') {
  if (typeof document === 'undefined') return;
  if (!host) {
    host = document.createElement('div');
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    host.className = 'pointer-events-none fixed inset-x-0 bottom-5 z-[80] flex flex-col items-center gap-2 px-4';
    document.body.append(host);
  }
  const el = document.createElement('div');
  el.className = `fade-in pointer-events-auto rounded-full px-5 py-3 text-sm shadow-xl ${
    tone === 'error' ? 'bg-red-600 text-white' : 'bg-forest-900 text-white'
  }`;
  el.textContent = message;
  host.append(el);
  setTimeout(() => {
    el.style.transition = 'opacity .3s';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 2600);
}
