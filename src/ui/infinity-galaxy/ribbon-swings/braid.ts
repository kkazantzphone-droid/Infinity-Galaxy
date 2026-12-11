export type Colour = 'coral' | 'river' | 'gold';
export type Guest = 'mouse' | 'robin';
export type Side = 'left' | 'right';
export type Point = { x: number; y: number };
export type Order = [Colour, Colour, Colour];
export type Curve = { a: Point; b: Point; c: Point; d: Point };
export type Band = {
  colour: Colour;
  curve: Curve;
  role: 'outside' | 'under' | 'over';
};
export type Row = { side: Side; before: Order; after: Order; bands: Band[] };
export type Braid = { start: Order; rows: Row[] };
export const slots = [-17, 0, 17] as const,
  rowHeight = 25,
  maximum = 6;
export const inks: Record<Colour, string> = {
  coral: '#ed675a',
  river: '#118c9e',
  gold: '#e9ae27',
};
export const ends: [Point, Point, Point] = [
  { x: -108, y: 252 },
  { x: 0, y: 261 },
  { x: 108, y: 252 },
];
export const patterns: Order[] = [
  ['coral', 'river', 'gold'],
  ['gold', 'coral', 'river'],
  ['river', 'gold', 'coral'],
  ['river', 'coral', 'gold'],
  ['gold', 'river', 'coral'],
  ['coral', 'gold', 'river'],
];
export const blank = (index = 0): Braid => ({
  start: [
    ...(patterns[index % patterns.length] ??
      patterns[0] ?? ['coral', 'river', 'gold']),
  ],
  rows: [],
});
export const order = (b: Braid) => b.rows.at(-1)?.after ?? b.start;
export const loose = (b: Braid) =>
  b.rows.some((r, i) => i > 0 && r.side === b.rows[i - 1]?.side);
export const ready = (b: Braid) => b.rows.length >= 4 && !loose(b);
const limit = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export const outside = (side: Side) => (side === 'left' ? 0 : 2);
export const target = (side: Side): Point => ({
  x: side === 'left' ? 22 : -22,
  y: 220,
});
export const progress = (side: Side, p: Point) =>
  limit((side === 'left' ? 108 + p.x : 108 - p.x) / 108, 0, 1);
export function landed(side: Side, p: Point) {
  const signed = side === 'left' ? p.x : -p.x;
  return signed >= -3 && signed <= 89 && p.y <= 243 && p.y >= 115;
}
export function crossing(
  before: Order,
  side: Side,
  index: number,
  fraction = 1,
): Row {
  const from = outside(side),
    other = 2 - from,
    f = limit(fraction, 0, 1),
    y = index * rowHeight,
    h = rowHeight * f;
  const after: Order = [...before];
  [after[from], after[1]] = [before[1], before[from]];
  const bands: Band[] = [other, 1, from].map((i) => {
    const x = slots[i] ?? 0,
      to = i === from ? 0 : i === 1 ? (slots[from] ?? 0) : x,
      end = x + (to - x) * f;
    const bow = i === other ? 3 * (other === 0 ? -1 : 1) * f : 0;
    return {
      colour: before[i] ?? 'gold',
      role: i === from ? 'over' : i === 1 ? 'under' : 'outside',
      curve: {
        a: { x, y },
        b: { x: x + bow, y: y + h * 0.42 },
        c: { x: end + bow, y: y + h * 0.58 },
        d: { x: end, y: y + h },
      },
    };
  });
  return { side, before, after, bands };
}
export function cross(b: Braid, side: Side): Braid {
  return b.rows.length >= maximum
    ? b
    : { ...b, rows: [...b.rows, crossing(order(b), side, b.rows.length)] };
}
export const undo = (b: Braid): Braid =>
  b.rows.length ? { ...b, rows: b.rows.slice(0, -1) } : b;
export type Drag = { side: Side; point: Point };
export function fan(b: Braid, drag: Drag | null) {
  const before = order(b),
    f = drag ? progress(drag.side, drag.point) : 0;
  const partial = drag ? crossing(before, drag.side, b.rows.length, f) : null;
  const from: number = drag ? outside(drag.side) : -1;
  const bands: Band[] = before.map((colour, i) => {
    const start = partial?.bands.find((s) => s.colour === colour)?.curve.d ?? {
      x: slots[i] ?? 0,
      y: b.rows.length * rowHeight,
    };
    const end = ends[i] ?? { x: 0, y: 261 };
    const d =
      i === from && drag
        ? drag.point
        : i === 1 && drag
          ? { x: (ends[from]?.x ?? 0) * f, y: 261 - 9 * f }
          : end;
    const dy = d.y - start.y;
    return {
      colour,
      role: i === from ? 'over' : i === 1 ? 'under' : 'outside',
      curve: {
        a: start,
        b: { x: start.x, y: start.y + dy * 0.48 },
        c: { x: d.x, y: d.y - dy * 0.31 },
        d,
      },
    };
  });
  bands.sort(
    (a, z) => (a.role === 'over' ? 1 : 0) - (z.role === 'over' ? 1 : 0),
  );
  return { partial, bands };
}
export function swingAngle(phase: number) {
  const p = limit(phase, 0, 1);
  return Math.sin(2 * Math.PI * p) * Math.sin(Math.PI * p) * 17;
}
export const path = (c: Curve) =>
  'M' +
  c.a.x +
  ' ' +
  c.a.y +
  ' C' +
  c.b.x +
  ' ' +
  c.b.y +
  ' ' +
  c.c.x +
  ' ' +
  c.c.y +
  ' ' +
  c.d.x +
  ' ' +
  c.d.y;
export function at(c: Curve, t: number): Point {
  const u = 1 - t;
  return {
    x:
      u ** 3 * c.a.x +
      3 * u * u * t * c.b.x +
      3 * u * t * t * c.c.x +
      t ** 3 * c.d.x,
    y:
      u ** 3 * c.a.y +
      3 * u * u * t * c.b.y +
      3 * u * t * t * c.c.y +
      t ** 3 * c.d.y,
  };
}
