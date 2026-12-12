import { geometry, strandAt, turns, type Band, type Sleeve } from './braid';
export const threads: Record<Band, readonly [string, string, string, string]> =
  {
    sea: ['#267e87', '#82c7bc', '#db923e', '#ffda7f'],
    berry: ['#b14863', '#f59d9d', '#678758', '#b4cf78'],
    honey: ['#b87a38', '#ffd482', '#705fa1', '#bcabd9'],
  };
type Hand = -1 | 1;
export interface Ribbon {
  path: string;
  side: Hand;
  index: number;
  front: boolean;
}
export function weave(s: Sleeve) {
  const { length, radius } = geometry(s),
    lines: Ribbon[] = [],
    joins: Ribbon[] = [];
  function point(u: number, i: number, h: Hand) {
    return strandAt(length, radius, i, h, u);
  }
  function path(start: number, end: number, i: number, h: Hand) {
    const steps = Math.max(2, Math.ceil((end - start) * 78));
    return Array.from({ length: steps + 1 }, (_, n) => {
      const p = point(start + ((end - start) * n) / steps, i, h);
      return (n ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2);
    }).join(' ');
  }
  for (const h of [-1, 1] as const)
    for (let i = 0; i < 6; i++) {
      const cuts = [0, 1];
      for (let k = -4; k <= 5; k++) {
        const u = (0.25 + 0.5 * k - i / 6) / (h * turns);
        if (u > 0 && u < 1) cuts.push(u);
      }
      cuts.sort((a, b) => a - b);
      for (let n = 1; n < cuts.length; n++) {
        const lo = cuts[n - 1] ?? 0,
          hi = cuts[n] ?? 1;
        lines.push({
          index: i,
          side: h,
          front: point((lo + hi) / 2, i, h).front >= 0,
          path: path(lo, hi, i, h),
        });
      }
    }
  // On each physical intersection, alternating crossings show the upper ribbon.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++)
      for (let k = -2; k <= 2; k++) {
        const u = ((j - i) / 6 + k) / (2 * turns);
        if (u <= 0.02 || u >= 0.98) continue;
        const h: Hand = (i + j) % 2 === 0 ? 1 : -1,
          n = h === 1 ? i : j;
        joins.push({
          index: n,
          side: h,
          front: point(u, n, h).front >= 0,
          path: path(Math.max(0, u - 0.017), Math.min(1, u + 0.017), n, h),
        });
      }
  return { lines, joins };
}
