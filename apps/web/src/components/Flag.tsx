// Country flags drawn as SVG: Windows has no flag emoji, so emoji flags show up as two letters.
import type { JSX } from '@solidjs/web';

const bands = (colors: string[], vertical = false) =>
  colors.map((c, i) =>
    vertical ? <rect x={(i * 24) / colors.length} width={24 / colors.length} height="16" fill={c} /> : <rect y={(i * 16) / colors.length} width="24" height={16 / colors.length} fill={c} />,
  );

const unionJack = () => (
  <>
    <rect width="24" height="16" fill="#012169" />
    <path d="M0 0 24 16M24 0 0 16" stroke="#fff" stroke-width="3.2" />
    <path d="M0 0 24 16M24 0 0 16" stroke="#c8102e" stroke-width="1.4" />
    <path d="M12 0V16M0 8H24" stroke="#fff" stroke-width="5.2" />
    <path d="M12 0V16M0 8H24" stroke="#c8102e" stroke-width="3" />
  </>
);
const star = (x: number, y: number, r: number, fill: string) => <circle cx={x} cy={y} r={r} fill={fill} />;

const FLAGS: Record<string, () => JSX.Element> = {
  'United Kingdom': unionJack,
  'United States': () => (
    <>
      {bands(['#b22234', '#fff', '#b22234', '#fff', '#b22234', '#fff', '#b22234'])}
      <rect width="11" height="8.6" fill="#3c3b6e" />
    </>
  ),
  Canada: () => (
    <>
      <rect width="24" height="16" fill="#fff" />
      <rect width="6" height="16" fill="#d80621" />
      <rect x="18" width="6" height="16" fill="#d80621" />
      <path fill="#d80621" d="M12 3l1.1 2.2 1.3-.6-.5 3 1.6-1.4.3 1 1.7-.3-.8 2 .8.5-2.8 2.2.3 1.1-2.6-.4V14h-.8v-1.7l-2.6.4.3-1.1-2.8-2.2.8-.5-.8-2 1.7.3.3-1 1.6 1.4-.5-3 1.3.6z" />
    </>
  ),
  Japan: () => (<><rect width="24" height="16" fill="#fff" /><circle cx="12" cy="8" r="4.6" fill="#bc002d" /></>),
  Indonesia: () => <>{bands(['#ce1126', '#fff'])}</>,
  Thailand: () => <>{bands(['#a51931', '#f4f5f8', '#2d2a4a', '#2d2a4a', '#f4f5f8', '#a51931'])}</>,
  'Costa Rica': () => <>{bands(['#002b7f', '#fff', '#ce1126', '#ce1126', '#fff', '#002b7f'])}</>,
  Brazil: () => (<><rect width="24" height="16" fill="#009b3a" /><path d="M12 2 22 8 12 14 2 8z" fill="#fedf00" /><circle cx="12" cy="8" r="3.2" fill="#002776" /></>),
  Guyana: () => (
    <>
      <rect width="24" height="16" fill="#009e49" />
      <path d="M0 0 24 8 0 16z" fill="#fcd116" stroke="#fff" stroke-width=".8" />
      <path d="M0 0 12 8 0 16z" fill="#ce1126" stroke="#000" stroke-width=".8" />
    </>
  ),
  Australia: () => (
    <>
      <rect width="24" height="16" fill="#012169" />
      <g transform="scale(.5)">{unionJack()}</g>
      {star(6, 12, 1.6, '#fff')}{star(18, 3, 0.9, '#fff')}{star(16, 8, 0.9, '#fff')}{star(21, 7, 0.9, '#fff')}{star(18, 13, 0.9, '#fff')}
    </>
  ),
  'New Zealand': () => (
    <>
      <rect width="24" height="16" fill="#012169" />
      <g transform="scale(.5)">{unionJack()}</g>
      {star(18, 3.5, 1.1, '#c8102e')}{star(15.5, 8, 1.1, '#c8102e')}{star(20.5, 7.5, 1.1, '#c8102e')}{star(18, 13, 1.1, '#c8102e')}
    </>
  ),
};

/** Falls back to a globe for places without a flag (for example "Online"). */
export default function Flag(props: { country: string }) {
  const draw = () => FLAGS[props.country];
  return (
    <svg viewBox="0 0 24 16" width="21" height="14" aria-hidden="true" class="shrink-0 rounded-[2px] ring-1 ring-black/10">
      {draw() ? draw()() : (<><rect width="24" height="16" fill="#e3ece6" /><circle cx="12" cy="8" r="5.5" fill="none" stroke="#1d5a47" stroke-width="1.2" /><path d="M6.5 8h11M12 2.5c-3.5 3.5-3.5 7.500 0 11M12 2.5c3.5 3.500 3.5 7.500 0 11" fill="none" stroke="#1d5a47" stroke-width="1" /></>)}
    </svg>
  );
}
