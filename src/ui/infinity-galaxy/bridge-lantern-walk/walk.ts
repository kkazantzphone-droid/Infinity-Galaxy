export type Point = { x: number; y: number };
export type Ink = 'honey' | 'mint' | 'berry';
type Island = Point & { icon: number };
export type Bridge = { a: number; b: number; bend: Point };
export type Village = {
  islands: readonly Island[];
  bridges: readonly Bridge[];
  start: number;
};
export function onMap<T>(items: readonly T[], index: number): T {
  const place = items[index];
  if (place === undefined)
    throw new RangeError('Unknown village landmark ' + index);
  return place;
}
export const villages: readonly [Village, Village] = [
  {
    start: 2,
    islands: [
      { x: 80, y: 205, icon: 0 },
      { x: 195, y: 99, icon: 2 },
      { x: 316, y: 212, icon: 1 },
      { x: 463, y: 139, icon: 3 },
    ],
    bridges: [
      { a: 0, b: 1, bend: { x: 83, y: 125 } },
      { a: 1, b: 2, bend: { x: 277, y: 111 } },
      { a: 2, b: 0, bend: { x: 199, y: 278 } },
      { a: 2, b: 3, bend: { x: 421, y: 217 } },
    ],
  },
  {
    start: 0,
    islands: [
      { x: 67, y: 203, icon: 2 },
      { x: 150, y: 89, icon: 3 },
      { x: 267, y: 194, icon: 0 },
      { x: 379, y: 89, icon: 1 },
      { x: 466, y: 210, icon: 2 },
    ],
    bridges: [
      { a: 0, b: 1, bend: { x: 71, y: 131 } },
      { a: 1, b: 2, bend: { x: 228, y: 97 } },
      { a: 2, b: 0, bend: { x: 169, y: 262 } },
      { a: 2, b: 3, bend: { x: 290, y: 114 } },
      { a: 3, b: 4, bend: { x: 451, y: 112 } },
      { a: 4, b: 2, bend: { x: 352, y: 268 } },
    ],
  },
];
export type Step = { edge: number; from: number; to: number; ink: Ink };
export const position = (v: Village, t: readonly Step[]) =>
  t.at(-1)?.to ?? v.start;
export function cross(
  v: Village,
  t: readonly Step[],
  edge: number,
  ink: Ink,
): Step[] | null {
  const current = position(v, t),
    b = v.bridges[edge];
  if (
    !b ||
    t.some((s) => s.edge === edge) ||
    (b.a !== current && b.b !== current)
  )
    return null;
  return [...t, { edge, from: current, to: b.a === current ? b.b : b.a, ink }];
}
export function spot(
  v: Village,
  edge: number,
  fraction: number,
  from = onMap(v.bridges, edge).a,
): Point {
  const b = onMap(v.bridges, edge),
    a = onMap(v.islands, b.a),
    z = onMap(v.islands, b.b);
  const t = from === b.a ? fraction : 1 - fraction,
    u = 1 - t;
  return {
    x: u * u * a.x + 2 * t * u * b.bend.x + t * t * z.x,
    y: u * u * a.y + 2 * t * u * b.bend.y + t * t * z.y,
  };
}
export function nearest(v: Village, id: number, from: number, p: Point) {
  let best = { t: 0, dist: Infinity };
  for (let i = 0; i <= 80; i++) {
    const t = i / 80,
      q = spot(v, id, t, from),
      dist = Math.hypot(q.x - p.x, q.y - p.y);
    if (dist < best.dist) best = { t, dist };
  }
  return best;
}
export function options(v: Village, t: readonly Step[]) {
  return v.bridges
    .map((_, i) => i)
    .filter((i) => cross(v, t, i, 'honey') !== null);
}
export type Travel = { edge: number; t: number };
export function follow(
  v: Village,
  t: readonly Step[],
  p: Point,
  travel: Travel | null,
): Travel | null {
  const from = position(v, t);
  if (!travel) {
    const picks = options(v, t)
      .map((edge) => ({ edge, ...nearest(v, edge, from, p) }))
      .filter((s) => s.t >= 0.055 && s.t <= 0.32 && s.dist <= 18)
      .sort((a, b) => a.dist - b.dist);
    const best = picks[0];
    return best ? { edge: best.edge, t: best.t } : null;
  }
  const next = nearest(v, travel.edge, from, p);
  if (next.dist > 28 || Math.abs(next.t - travel.t) > 0.3) return travel;
  return { edge: travel.edge, t: next.t };
}
export const inks: Record<Ink, string> = {
  honey: '#ffce68',
  mint: '#71f3c6',
  berry: '#ffa1c6',
};
