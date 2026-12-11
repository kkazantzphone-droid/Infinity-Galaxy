export type Point = { x: number; y: number };
export const pads = ['seed', 'leaf', 'bell', 'moon', 'acorn', 'lamp'] as const;
export type Pad = (typeof pads)[number];
export type Card = 'fireflies' | 'den';
export type Strip = { from: Pad; to: Pad; points: Point[]; length: number };
export const maxStrip = 181;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const distance = (p: Point, q: Point) =>
  Math.hypot(p.x - q.x, p.y - q.y);
const fireflies: Record<Pad, Point> = {
  seed: { x: 86, y: 189 },
  leaf: { x: 206, y: 121 },
  bell: { x: 202, y: 246 },
  moon: { x: 326, y: 112 },
  acorn: { x: 330, y: 246 },
  lamp: { x: 449, y: 181 },
};
const den: Record<Pad, Point> = {
  seed: { x: 89, y: 174 },
  leaf: { x: 198, y: 115 },
  bell: { x: 211, y: 251 },
  moon: { x: 322, y: 149 },
  acorn: { x: 339, y: 265 },
  lamp: { x: 449, y: 208 },
};
export const layout = (card: Card) => (card === 'fireflies' ? fireflies : den);
export const flap = { x: 93, y: 303 };
export const windowAt = (card: Card) =>
  card === 'fireflies'
    ? { x: 510, y: 87, w: 43, h: 43 }
    : { x: 522, y: 60, w: 69, h: 68 };
export function strip(
  card: Card,
  from: Pad,
  to: Pad,
  bends: Point[] = [],
): Strip | null {
  if (from === to) return null;
  const at = layout(card),
    points = [at[from], ...bends, at[to]],
    trimmed: Point[] = [at[from]];
  let length = 0,
    previous = at[from];
  for (const p of points.slice(1)) {
    if (distance(previous, p) < 0.01) continue;
    length += distance(previous, p);
    trimmed.push(p);
    previous = p;
  }
  return length > maxStrip ? null : { from, to, points: trimmed, length };
}
export function closestPad(card: Card, p: Point, reach = 32): Pad | null {
  let closest: Pad | null = null,
    space = reach;
  for (const id of pads) {
    const gap = distance(layout(card)[id], p);
    if (gap <= space) {
      closest = id;
      space = gap;
    }
  }
  return closest;
}
