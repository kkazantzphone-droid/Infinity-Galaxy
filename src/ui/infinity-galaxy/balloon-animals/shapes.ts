export type Toy = 'rabbit' | 'butterfly';
export type Side = 'left' | 'right';
export type Ink = 'coral' | 'blue' | 'gold';
export type Point = { x: number; y: number };
export const sides = ['left', 'right'] as const,
  toys = ['rabbit', 'butterfly'] as const,
  inks = ['coral', 'blue', 'gold'] as const;
export const total = 330,
  base = { x: 160, y: 210 },
  low = 58,
  high = 124,
  minTwist = 150;
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const lengthOf = (points: Point[]) =>
  points.slice(1).reduce((sum, p, i) => sum + dist(points[i] ?? p, p), 0);
export const path = (p: Point[]) =>
  p.map((a, i) => (i ? 'L' : 'M') + a.x + ' ' + a.y).join(' ');
export const palettes = {
  coral: ['#a93e50', '#ff8a87', '#ffd5c1'],
  blue: ['#31718b', '#62c3d5', '#d0f9f2'],
  gold: ['#ae702e', '#f3c160', '#fff0ad'],
} as const;
export type Build = {
  toy: Toy;
  ink: Ink;
  pinches: number[];
  joined: Side[];
  twist: number;
  locked: boolean;
};
export const fresh = (toy: Toy): Build => ({
  toy,
  ink: toy === 'rabbit' ? 'coral' : 'blue',
  pinches: [],
  joined: [],
  twist: 0,
  locked: false,
});
export function phase(b: Build) {
  return b.locked
    ? 'locked'
    : b.pinches.length < 2
      ? 'pinch'
      : b.joined.length < 2
        ? 'bend'
        : 'twist';
}
export const rootAt = (b: Build) => ({
  x: base.x + (b.pinches[0] ?? 90),
  y: base.y,
});
export const remaining = (b: Build) =>
  total - b.pinches.reduce((a, v) => a + v, 0);
export const prefix = (b: Build) =>
  base.x + b.pinches.reduce((a, v) => a + v, 0);
export function pinch(b: Build, x: number) {
  if (phase(b) !== 'pinch') return b;
  const l = x - prefix(b);
  if (l < low || l > high || !Number.isFinite(l)) return b;
  return { ...b, pinches: [...b.pinches, l] };
}
export const span = (b: Build, side: Side) =>
  b.pinches[side === 'left' ? 0 : 1] ?? 88;
const origin = { x: 0, y: 0 };
export const openEnd = (b: Build, side: Side) => ({
  x: (side === 'left' ? -1 : 1) * span(b, side),
  y: 0,
});
export function reachable(b: Build, side: Side, p: Point) {
  const n = Math.hypot(p.x, p.y),
    k = n ? Math.min(1, span(b, side) / n) : 1;
  return { x: p.x * k, y: p.y * k };
}
export function join(b: Build, side: Side, p: Point) {
  if (
    phase(b) !== 'bend' ||
    b.joined.includes(side) ||
    Math.hypot(p.x, p.y) > 20
  )
    return b;
  return { ...b, joined: [...b.joined, side] };
}
export function rotate(b: Build, delta: number) {
  return phase(b) === 'twist' && Number.isFinite(delta)
    ? { ...b, twist: clamp(b.twist + delta, -180, 180) }
    : b;
}
export function release(b: Build) {
  return phase(b) === 'twist'
    ? Math.abs(b.twist) >= minTwist
      ? { ...b, locked: true, twist: Math.sign(b.twist) * 180 }
      : { ...b, twist: 0 }
    : b;
}
export function unwind(b: Build) {
  if (b.locked) return { ...b, locked: false, twist: 0 };
  if (b.twist) return { ...b, twist: 0 };
  if (b.joined.length) return { ...b, joined: b.joined.slice(0, -1) };
  return { ...b, pinches: b.pinches.slice(0, -1) };
}
export function degrees(p: Point) {
  return (Math.atan2(p.y, p.x) * 180) / Math.PI;
}
export const turnBetween = (a: number, b: number) =>
  ((((b - a) % 360) + 540) % 360) - 180;
// Interpolate the open chord with a closed lobe. Its material length stays fixed
// as its free end follows the hand within reach of the anchored neck.
export function lobe(b: Build, side: Side, end: Point): Point[] {
  const l = span(b, side),
    sign = side === 'left' ? -1 : 1,
    wide = b.toy === 'butterfly',
    ax = sign * (wide ? 0.91 : 0.38),
    ay = -Math.sqrt(1 - ax * ax),
    rx = sign * -ay,
    ry = sign * ax,
    width = wide ? 0.4 : 0.23,
    p = reachable(b, side, end),
    n = 40;
  const wave = Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n,
      h = (1 - Math.cos(a)) * 0.5,
      w = Math.sin(a) * width;
    return { x: ax * h + rx * w, y: ay * h + ry * w };
  });
  function curve(k: number) {
    return wave.map((v, i) =>
      i === 0
        ? origin
        : i === n
          ? p
          : { x: (p.x * i) / n + k * v.x, y: (p.y * i) / n + k * v.y },
    );
  }
  if (l - Math.hypot(p.x, p.y) < 1e-8) return curve(0);
  let lo = 0,
    hi = l * 2;
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (lengthOf(curve(m)) > l) hi = m;
    else lo = m;
  }
  return curve((lo + hi) / 2);
}
const contours: Record<Toy, readonly (readonly [number, number])[]> = {
  rabbit: [
    [0, 0],
    [-4, 12],
    [-7, 25],
    [-10, 38],
    [-9, 47],
    [-4, 53],
    [8, 55],
    [17, 51],
    [23, 43],
    [25, 34],
    [21, 28],
    [12, 26],
    [4, 29],
    [-1, 35],
    [-2, 42],
    [3, 47],
    [12, 51],
    [25, 52],
    [33, 48],
    [36, 42],
    [36, 36],
    [42, 31],
  ],
  butterfly: [
    [0, 0],
    [-3, 12],
    [-5, 25],
    [-5, 39],
    [-3, 50],
    [0, 56],
    [4, 57],
    [7, 51],
    [9, 39],
    [9, 26],
    [7, 14],
    [4, 5],
    [5, -4],
    [9, -11],
    [13, -16],
  ],
};
export function body(b: Build, end: Point) {
  const form = contours[b.toy].map(([x, y]) => ({ x, y }));
  const scale = remaining(b) / lengthOf(form);
  const fold = clamp(1 - Math.hypot(end.x, end.y) / span(b, 'right'), 0, 1);
  const points = [end];
  let at = end;
  let heading = 0;
  for (let i = 1; i < form.length; i++) {
    const p = form[i],
      previous = form[i - 1];
    if (!p || !previous) continue;
    const dx = p.x - previous.x,
      dy = p.y - previous.y;
    heading += turnBetween(heading, (Math.atan2(dy, dx) * 180) / Math.PI);
    const angle = (heading * fold * Math.PI) / 180,
      segment = Math.hypot(dx, dy) * scale;
    at = {
      x: at.x + segment * Math.cos(angle),
      y: at.y + segment * Math.sin(angle),
    };
    points.push(at);
  }
  return points;
}
export function endOf(
  b: Build,
  s: Side,
  hand?: { side: Side; p: Point } | null,
) {
  return b.joined.includes(s)
    ? origin
    : hand?.side === s
      ? reachable(b, s, hand.p)
      : openEnd(b, s);
}
export const signedDepth = (side: Side, angle: number) =>
  (side === 'left' ? -1 : 1) * Math.sin((angle * Math.PI) / 180);
