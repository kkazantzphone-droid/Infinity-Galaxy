export type Side = -1 | 1;
export type Motif = 'flower' | 'star';
export interface Mark {
  u: number;
  side: Side;
  motif: Motif;
}
export interface Paper {
  half: boolean;
  joined: boolean;
  cut: number;
  pull: number;
  blue: boolean;
  marks: Mark[];
}
export const clamp = (n: number, lo = 0, hi = 1) =>
  Math.max(lo, Math.min(hi, n));
export const fresh = (second = false): Paper => ({
  half: false,
  joined: false,
  cut: 0,
  pull: 0,
  blue: second,
  marks: [
    { u: 0.26, side: -1, motif: 'flower' },
    { u: 0.76, side: 1, motif: 'star' },
  ],
});
export const turnEnd = (s: Paper): Paper =>
  s.joined ? s : { ...s, half: !s.half };
export const join = (s: Paper): Paper =>
  s.joined ? s : { ...s, joined: true };
export const unroll = (s: Paper): Paper => ({
  ...s,
  joined: false,
  cut: 0,
  pull: 0,
});
export const rollWheel = (s: Paper, n: number): Paper =>
  s.joined && s.cut < 1 ? { ...s, cut: clamp(s.cut + n) } : s;
export const pullPaper = (s: Paper, n: number): Paper =>
  s.cut >= 1 ? { ...s, pull: clamp(n) } : s;
export function stamp(s: Paper, u: number, side: Side, motif: Motif): Paper {
  if (s.joined) return s;
  const mark = { u: clamp(u, 0.025, 0.975), side, motif };
  const remaining = s.marks.filter(
    (m) => m.side !== side || Math.abs(m.u - mark.u) > 0.04,
  );
  return { ...s, marks: [...remaining.slice(-11), mark] };
}
export const acrossSeam = (s: Paper, side: Side): Side =>
  s.half ? (side === 1 ? -1 : 1) : side;
export function rings(s: Paper): Side[][] {
  if (s.cut < 1) return [];
  const remaining = new Set<Side>([-1, 1]),
    components: Side[][] = [];
  for (const start of remaining) {
    let lane = start;
    const component: Side[] = [];
    while (remaining.delete(lane)) {
      component.push(lane);
      lane = acrossSeam(s, lane);
    }
    components.push(component);
  }
  return components;
}
export function ready(s: Paper, second: boolean) {
  return rings(s).length === (second ? 1 : 2) && s.pull >= 0.38;
}
export interface Point {
  x: number;
  y: number;
  z: number;
}
const tau = 2 * Math.PI;
export function paperPoint(s: Paper, u: number, v: number, side: Side): Point {
  const gapAngle = s.joined ? 0 : 0.61,
    theta = gapAngle + u * (tau - 2 * gapAngle),
    phi = 0.95 + (s.half ? Math.PI * u : 0);
  const slit = s.cut > 0 && u <= s.cut + 0.00001 ? 2 * side : 0;
  const w = 29 * v + slit,
    r = 105 + w * Math.cos(phi);
  const wrapped = {
    x: 270 + 1.28 * r * Math.cos(theta),
    y: 158 + 0.52 * r * Math.sin(theta) - 0.92 * w * Math.sin(phi),
    z: 0.86 * r * Math.sin(theta) + 0.54 * w * Math.sin(phi),
  };
  if (!s.pull || s.cut < 1) return wrapped;
  const long = s.half,
    angle = long
      ? Math.PI * (u + (side === 1 ? 1 : 0)) + 0.5 * Math.PI
      : tau * u;
  const localW = (v - side * 0.5) * (long && side === 1 ? -1 : 1) * 27;
  const orientation = long ? 0.68 + 2 * angle : 0.9;
  const rr = (long ? 201 : 104) + localW * Math.cos(orientation);
  const wide = {
    x: 270 + (long ? 0 : side * 93) + (long ? 1 : 0.8) * rr * Math.cos(angle),
    y:
      154 +
      (long ? 0 : side * 9) +
      (long ? 0.3 : 0.52) * rr * Math.sin(angle) -
      0.9 * localW * Math.sin(orientation),
    z: 0.84 * rr * Math.sin(angle) + 0.48 * localW * Math.sin(orientation),
  };
  const mix = (a: number, b: number) => a + (b - a) * s.pull;
  return {
    x: mix(wrapped.x, wide.x),
    y: mix(wrapped.y, wide.y),
    z: mix(wrapped.z, wide.z),
  };
}
export function centre(s: Paper, u: number) {
  const a = paperPoint(s, u, 0, -1),
    b = paperPoint(s, u, 0, 1);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}
export function nearestOnLine(s: Paper, x: number, y: number, at: number) {
  let best = at,
    dist = Infinity;
  for (let i = 0; i <= 180; i++) {
    const t = i / 180,
      p = centre(s, t),
      delta = Math.abs(t - at);
    // A cutter can only advance to a neighbouring piece of the dotted path.
    if (delta > 0.21) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < dist) {
      dist = d;
      best = t;
    }
  }
  return dist < 46 ? best : at;
}
