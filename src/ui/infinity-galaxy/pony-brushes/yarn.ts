export type Pony = 'cream' | 'cocoa';
export type Flower = 'daisy' | 'poppy';
export type Point = { x: number; y: number };
export type Lock = { tangle: number; lean: number };
export type Mane = { pony: Pony; locks: Lock[]; flower: Flower | null };
const crest = [
  [168, 180],
  [190, 160],
  [209, 134],
  [230, 106],
  [253, 83],
] as const;
const startLean = [-15, -19, -16, -13, -10];
const lengths = [84, 78, 89, 80, 77];
export const origin = { x: 174, y: 22, scale: 0.83 };
export const width = 34;
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const fresh = (pony: Pony): Mane => ({
  pony,
  flower: null,
  locks: startLean.map((lean, i) => ({ lean, tangle: 0.74 + (i % 3) * 0.07 })),
});
export const rootAt = (pony: Pony, i: number): Point => {
  const [x, y] = crest[i] ?? crest[0];
  return {
    x: origin.x + x * origin.scale,
    y: origin.y + (y + (pony === 'cocoa' ? 4 : 0)) * origin.scale,
  };
};
export const smooth = (mane: Mane) => mane.locks.every((l) => l.tangle <= 0.24);
export const nextLoose = (mane: Mane, after: number) => {
  for (let n = 1; n <= mane.locks.length; n++) {
    const i = (after + n) % mane.locks.length;
    if ((mane.locks[i]?.tangle ?? 0) > 0.24) return i;
  }
  return (after + 1) % mane.locks.length;
};
export function fibre(pony: Pony, i: number, lock: Lock): Point[] {
  const a = rootAt(pony, i),
    length = lengths[i] ?? 82;
  return Array.from({ length: 41 }, (_, j) => {
    const t = j / 40,
      wrap = clamp((t - 0.36) / 0.61, 0, 1),
      k = wrap * 2 * Math.PI;
    const bow = -7 * Math.sin(t * Math.PI) * (1 - 2 * t);
    return {
      x: a.x + lock.lean * t ** 2.45 + bow + 17 * lock.tangle * Math.sin(k),
      y:
        a.y +
        (length - 18 * lock.tangle) * t -
        15 * lock.tangle * (1 - Math.cos(k)),
    };
  });
}
export function line(points: Point[]) {
  return points
    .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2))
    .join(' ');
}
export function tip(m: Mane, i: number): Point {
  const l = m.locks[i];
  if (!l) return rootAt(m.pony, i);
  const root = rootAt(m.pony, i);
  return { x: root.x + l.lean, y: root.y + (lengths[i] ?? 82) - 18 * l.tangle };
}
export function flowerAt(m: Mane) {
  const a = rootAt(m.pony, 4);
  return { x: a.x + 2, y: a.y + 3 };
}
type Bristles = { kind: 'root' | 'end'; distance: number };
export type Stroke = {
  before: Mane;
  mane: Mane;
  point: Point;
  contacts: (Bristles | null)[];
  distance: number;
  wrong: boolean;
};
export const begin = (mane: Mane, point: Point): Stroke => ({
  before: mane,
  mane,
  point,
  contacts: mane.locks.map(() => null),
  distance: 0,
  wrong: false,
});
function contact(points: Point[], p: Point) {
  let best = 1,
    t = -1;
  for (let j = 0; j < points.length; j++) {
    const v = points[j];
    if (!v) continue;
    const d = ((v.x - p.x) / width) ** 2 + ((v.y - p.y) / 11) ** 2;
    if (d <= best) {
      best = d;
      t = j / (points.length - 1);
    }
  }
  return t;
}
export function nearYarn(m: Mane, p: Point) {
  return m.locks.some((l, i) => contact(fibre(m.pony, i, l), p) >= 0);
}
function advance(s: Stroke, p: Point): Stroke {
  const dx = p.x - s.point.x,
    dy = p.y - s.point.y,
    travel = Math.hypot(dx, dy);
  let wrong = s.wrong;
  const contacts = s.contacts.slice();
  const locks = s.mane.locks.map((l, i) => {
    let engaged = contacts[i];
    const level = contact(fibre(s.mane.pony, i, l), s.point);
    if (!engaged && level >= 0) {
      engaged = { kind: level >= 0.53 ? 'end' : 'root', distance: 0 };
    }
    if (!engaged) return l;
    if (engaged.distance > 76) return l;
    contacts[i] = { ...engaged, distance: engaged.distance + travel };
    if (dy < -0.25) {
      wrong = true;
      return {
        lean: clamp(l.lean + dx * 0.21, -48, 48),
        tangle: clamp(l.tangle + (-dy + Math.abs(dx) * 0.24) / 68, 0, 1),
      };
    }
    if (engaged.kind === 'root' && l.tangle > 0.24)
      return { ...l, lean: clamp(l.lean + dx * 0.21, -48, 48) };
    return {
      lean: clamp(l.lean + dx * 0.78, -48, 48),
      tangle: clamp(l.tangle - Math.max(0, dy) / 48, 0, 1),
    };
  });
  return {
    ...s,
    point: p,
    mane: { ...s.mane, locks },
    contacts,
    wrong,
    distance: s.distance + travel,
  };
}
export function brushTo(s: Stroke, to: Point): Stroke {
  const from = s.point,
    dx = to.x - from.x,
    dy = to.y - from.y;
  const n = Math.ceil(Math.hypot(dx, dy) / 2.8);
  for (let j = 1; j <= n; j++)
    s = advance(s, { x: from.x + (dx * j) / n, y: from.y + (dy * j) / n });
  return s;
}
export function easyBrush(m: Mane, i: number, side: -1 | 1) {
  const p = tip(m, i);
  return brushTo(begin(m, p), { x: p.x + 38 * side, y: p.y + 49 });
}
export const threads = {
  cream: [
    ['#8f5a2a', '#e4a449', '#ffdfa0'],
    ['#965725', '#efba65', '#ffedb5'],
  ],
  cocoa: [
    ['#534057', '#a16e9d', '#e4bbd6'],
    ['#60435d', '#bf8db1', '#f5d2dd'],
  ],
} as const;
