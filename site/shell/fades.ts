import type { State } from '../state';
const A = [
  [0, 1],
  [8.1, 0.987],
  [15.5, 0.951],
  [22.5, 0.896],
  [29, 0.825],
  [35.3, 0.741],
  [41.2, 0.648],
  [47.1, 0.55],
  [52.9, 0.45],
  [58.8, 0.352],
  [64.7, 0.259],
  [71, 0.175],
  [77.5, 0.104],
  [84.5, 0.049],
  [91.9, 0.013],
  [100, 0],
];
// Leave gradients inline. The mask follows the measured height of each fade.
export function tint(direction: 'top' | 'bottom', color: 'side' | 'bg') {
  const stops = A.map(([p, a]) => 'color-mix(in srgb, var(--' + color + ') ' + (100 * a).toFixed(1) + '%, transparent) ' + p + '%');
  return 'linear-gradient(to ' + direction + ', ' + stops.join(', ') + ')';
}
export function masks(F: State['fadeH'], on: boolean) {
  const mk = (t: number, b: number) => {
    if (!on || !t || !b) return 'none';
    const top = A.map(([p, a]) => `rgba(0,0,0,${(1 - a).toFixed(3)}) ${((t * p) / 100).toFixed(1)}px`);
    const bot = A.slice()
      .reverse()
      .map(([p, a]) => `rgba(0,0,0,${(1 - a).toFixed(3)}) calc(100% - ${((b * p) / 100).toFixed(1)}px)`);
    return `linear-gradient(to bottom, ${top.join(', ')}, ${bot.join(', ')})`;
  };
  return { listMask: mk(F.lt, F.lb), chatMask: mk(F.ct, F.cb) };
}

export const measureFades = (el: HTMLElement | null) => {
  if (!el) return [0, 0];
  let t = 0,
    b = 0;
  el.parentElement?.querySelectorAll<HTMLElement>('div[style*="linear-gradient(to "]').forEach(g => {
    if (g.offsetWidth < 100 || g.parentElement === el || el.contains(g)) return;
    const bg = g.style.background || '';
    if (bg.includes('to bottom') && !t) t = g.offsetHeight;
    else if (bg.includes('to top') && !b) b = g.offsetHeight;
  });
  return [t, b];
};
