export type Bed = 'bell' | 'star';
export type Material = 'amber' | 'slate';
export type Point = { x: number; y: number };
export type Grain = { id: number; kind: Material };
export type Terrain = Grain[][];
export type Travel = { grain: Grain; points: Point[] };
export type Land = {
  columns: Terrain;
  stock: Record<Material, Grain[]>;
  cup: Grain[];
  material: Material;
  x: number;
  y: number;
  moved: Travel[];
};
export type Walk = { positions: number[]; peak: number; success: boolean };
export const X = 142,
  GAP = 9,
  UNIT = 4,
  FLOOR = 310,
  COUNT = 47,
  CAP = 48;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const centre = (i: number) => X + i * GAP;
export const cell = (x: number) =>
  clamp(Math.round((x - X) / GAP), 0, COUNT - 1);
export const edge: Record<Bed, number> = { bell: 30, star: 34 };
export const aim: Record<Bed, number> = { bell: 28, star: 32 };
export const origin = (b: Bed) => centre(3 + (b === 'star' ? 1 : 0));
export const flowerX = (b: Bed) => centre(edge[b] + 4);
export function rock(b: Bed, i: number) {
  if (b === 'bell') return i >= 30 ? 16 : clamp(i - 17, 0, 8);
  if (i >= 34) return 13;
  return i <= 12 ? 6 : i < 19 ? Math.max(1, 18 - i) : clamp(i - 23, 1, 6);
}
export function fresh(b: Bed): Land {
  const make = (k: Material, o: number) =>
    Array.from({ length: CAP * 5 }, (_, i) => ({ id: i + o, kind: k }));
  const a = make('amber', 0),
    s = make('slate', 1000);
  return {
    columns: Array.from({ length: COUNT }, () => []),
    stock: { amber: a.slice(CAP), slate: s },
    cup: a.slice(0, CAP),
    material: 'amber',
    x: centre(aim[b]),
    y: 152,
    moved: [],
  };
}
export function column(t: Terrain, i: number) {
  const c = t[i];
  if (!c) throw new RangeError('Outside the pebble bed');
  return c;
}
export const height = (b: Bed, t: Terrain, i: number) =>
  rock(b, i) + column(t, i).length;
export function surface(b: Bed, t: Terrain, x: number): number {
  const q = clamp((x - X) / GAP, 0, COUNT - 1),
    i = Math.floor(q),
    j = Math.min(i + 1, COUNT - 1);
  return (
    FLOOR - UNIT * (height(b, t, i) * (1 - (q - i)) + height(b, t, j) * (q - i))
  );
}
export const place = (b: Bed, i: number, z: number): Point => ({
  x: centre(i),
  y: FLOOR - (rock(b, i) + z + 0.5) * UNIT,
});
export function load(s: Land, k: Material): Land {
  const stock = { amber: [...s.stock.amber], slate: [...s.stock.slate] };
  for (const p of s.cup) stock[p.kind].unshift(p);
  const cup = stock[k].splice(0, CAP);
  return { ...s, stock, cup, material: k, moved: [] };
}
export function carry(s: Land, x: number, y = s.y): Land {
  return {
    ...s,
    x: clamp(x, centre(1), centre(COUNT - 2)),
    y: clamp(y, 89, 331),
    moved: [],
  };
}
function addJourney(
  map: Map<number, Travel>,
  g: Grain,
  from: Point,
  to: Point,
) {
  const journey = map.get(g.id);
  if (journey) journey.points.push(to);
  else map.set(g.id, { grain: g, points: [from, to] });
}
// A free surface sheds its top grain when the local step exceeds that grain's repose limit.
// Every accepted move lowers gravitational potential, including after a cut into an old layer.
function settle(b: Bed, t: Terrain, journeys: Map<number, Travel>) {
  let changed: boolean;
  do {
    changed = false;
    for (let i = 0; i < COUNT; i++) {
      const c = column(t, i),
        g = c.at(-1);
      if (!g) continue;
      const left = i - 1,
        right = i + 1,
        yl = i > 0 ? height(b, t, left) : Infinity,
        yr = i + 1 < COUNT ? height(b, t, right) : Infinity;
      const j =
        yl === yr ? (g.id % 2 === 0 ? left : right) : yl < yr ? left : right;
      if (
        j < 0 ||
        j >= COUNT ||
        height(b, t, i) - height(b, t, j) <= (g.kind === 'amber' ? 1 : 2)
      )
        continue;
      const dest = column(t, j),
        a = place(b, i, c.length - 1),
        z = place(b, j, dest.length);
      c.pop();
      dest.push(g);
      addJourney(journeys, g, a, z);
      changed = true;
    }
  } while (changed);
}
export function pour(b: Bed, s: Land, count: number): Land {
  const n = clamp(Math.floor(count), 0, s.cup.length);
  if (!n) return s;
  const columns = s.columns.map((c) => [...c]),
    m = new Map<number, Travel>(),
    i = cell(s.x);
  for (const g of s.cup.slice(0, n)) {
    const c = column(columns, i);
    addJourney(m, g, { x: s.x, y: s.y }, place(b, i, c.length));
    c.push(g);
    settle(b, columns, m);
  }
  return { ...s, columns, cup: s.cup.slice(n), moved: [...m.values()] };
}
export function dig(b: Bed, s: Land, i: number): Land {
  const columns = s.columns.map((c) => [...c]),
    ix = clamp(i, 0, COUNT - 1);
  const choices = [ix, ix - 1, ix + 1, ix - 2, ix + 2].filter(
    (j) => j >= 0 && j < COUNT,
  );
  if (!choices.some((j) => column(columns, j).length)) return s;
  const stock = { amber: [...s.stock.amber], slate: [...s.stock.slate] };
  for (const g of s.cup) stock[g.kind].unshift(g);
  const cup: Grain[] = [],
    m = new Map<number, Travel>();
  while (cup.length < CAP / 2) {
    const donor = choices
      .filter((j) => column(columns, j).length)
      .sort((a, d) => height(b, columns, d) - height(b, columns, a))[0];
    if (donor === undefined) break;
    const c = column(columns, donor),
      from = place(b, donor, c.length - 1),
      g = c.pop();
    if (!g) break;
    cup.push(g);
    addJourney(m, g, from, { x: centre(ix), y: s.y });
  }
  settle(b, columns, m);
  return {
    ...s,
    columns,
    stock,
    cup,
    material: cup[0]?.kind ?? s.material,
    x: centre(ix),
    moved: [...m.values()],
  };
}
export function testWalk(b: Bed, s: Land): Walk {
  const from = origin(b),
    to = flowerX(b),
    out = [from];
  let peak = from;
  for (let x = from + 3; x <= to + 0.01; x += 3) {
    const up =
      (surface(b, s.columns, x - 4) - surface(b, s.columns, x + 14)) / 18;
    if (up > 0.69 || up < -1.05) {
      const last = peak;
      for (let j = 3; j <= 24 && last - j >= from; j += 3) out.push(last - j);
      return { positions: out, peak: last, success: false };
    }
    out.push(x);
    peak = x;
  }
  return { positions: out, peak, success: true };
}
export function hoofs(b: Bed, s: Land, x: number) {
  const originX = origin(b),
    stride = 18,
    offsets = [-10, -7, 7, 10];
  return offsets.map((o, i) => {
    const shift = i === 0 || i === 3 ? 0 : stride / 2,
      cycles = (x - originX + shift) / stride,
      whole = Math.floor(cycles),
      frac = cycles - whole;
    const swing = Math.max(0, (frac - 0.5) * 2),
      ease = swing * swing * (3 - 2 * swing);
    const px = originX + o + whole * stride - shift + 4.5 + ease * stride,
      ground = surface(b, s.columns, px);
    return { x: px, y: ground - 4.1 * Math.sin(Math.PI * swing), ground };
  });
}
export function pathPoint(points: Point[], t: number): Point {
  const first = points[0] ?? { x: 0, y: 0 };
  if (points.length < 2) return first;
  const lens = points
    .slice(1)
    .map((b, i) =>
      Math.hypot(b.x - (points[i]?.x ?? b.x), b.y - (points[i]?.y ?? b.y)),
    );
  let total = lens.reduce((a, v) => a + v, 0) * clamp(t, 0, 1);
  for (let i = 0; i < lens.length; i++) {
    const len = lens[i] ?? 0,
      a = points[i],
      b = points[i + 1];
    if (!a || !b) continue;
    if (total <= len) {
      const f = len ? total / len : 1;
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
    total -= len;
  }
  return points.at(-1) ?? first;
}
