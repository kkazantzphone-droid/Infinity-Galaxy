export type Drum = 'acorn' | 'berry';
export type Scoop = 'gold' | 'ruby';
export type Point = { u: number; v: number };
export type Kernel = Point & { du: number; dv: number; hop: number };
export type Frame = { foot: Point; grains: Kernel[]; pulse: number };
export type Pattern = { scoop: Scoop; frames: Frame[] };
export const SIZE = 268;
export const ORIGIN = { x: 222, y: 74 };
const pi = Math.PI;
const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const footPosition = ({ u, v }: Point): Point => ({
  u: clamp(u, 0.075, 0.925),
  v: clamp(v, 0.075, 0.925),
});
export function frameAt(p: Pattern, index: number): Frame {
  const frame = p.frames[index];
  if (!frame)
    throw new RangeError('The seed recording has no frame at this position.');
  return frame;
}
export const last = (p: Pattern) => frameAt(p, p.frames.length - 1);
export function modes({ u, v }: Point) {
  return {
    a: Math.sin(pi * u) * Math.sin(2 * pi * v),
    b: Math.sin(2 * pi * u) * Math.sin(pi * v),
  };
}
export function field(p: Point, mix: ReturnType<typeof modes>) {
  const x = pi * p.u,
    y = pi * p.v;
  const { a, b } = mix;
  return {
    w: a * Math.sin(x) * Math.sin(2 * y) + b * Math.sin(2 * x) * Math.sin(y),
    dx:
      pi *
      (a * Math.cos(x) * Math.sin(2 * y) +
        2 * b * Math.cos(2 * x) * Math.sin(y)),
    dy:
      pi *
      (2 * a * Math.sin(x) * Math.cos(2 * y) +
        b * Math.sin(2 * x) * Math.cos(y)),
  };
}
export function fits(drum: Drum, foot: Point) {
  const { a, b } = modes(foot);
  const larger = Math.max(Math.abs(a), Math.abs(b)),
    smaller = Math.min(Math.abs(a), Math.abs(b));
  if (larger < 0.25) return false;
  return drum === 'acorn' ? smaller <= larger / 2.4 : smaller >= larger * 0.5;
}
const fraction = (n: number) => {
  const a = Math.sin(n * 77.47 + 18.19) * 19853.15;
  return a - Math.floor(a);
};
export function scatter(scoop: Scoop, drum: Drum): Pattern {
  const offset = (scoop === 'gold' ? 0 : 91) + (drum === 'acorn' ? 0 : 27);
  const grains = Array.from({ length: 64 }, (_, i) => ({
    u: 0.15 + (((i % 8) + 0.2 + 0.6 * fraction(i + offset)) / 8) * 0.7,
    v:
      0.15 +
      ((Math.floor(i / 8) + 0.2 + 0.6 * fraction(i + offset + 105)) / 8) * 0.7,
    du: 0,
    dv: 0,
    hop: 0,
  }));
  return { scoop, frames: [{ foot: { u: 0.5, v: 0.5 }, grains, pulse: 0 }] };
}
export function fresh(): Record<Drum, Pattern> {
  return { acorn: scatter('gold', 'acorn'), berry: scatter('ruby', 'berry') };
}
export function potential(grains: readonly Point[], foot: Point) {
  const mix = modes(foot);
  return grains.reduce((s, p) => s + field(p, mix).w ** 2, 0) / grains.length;
}
export function alignment(p: Pattern) {
  const f = last(p),
    initial = potential(frameAt(p, 0).grains, f.foot);
  return initial < 0.00001 ? 0 : 1 - potential(f.grains, f.foot) / initial;
}
export const canKeep = (drum: Drum, p: Pattern) =>
  fits(drum, last(p).foot) && alignment(p) >= 0.9;
function settleStep(gs: Kernel[], foot: Point): Kernel[] {
  const mix = modes(foot);
  if (Math.hypot(mix.a, mix.b) < 0.00001)
    return gs.map((g) => ({ ...g, du: 0, dv: 0, hop: 0 }));
  // A driven grain drifts toward lower mean-square displacement; collisions keep its neighbours apart.
  const next = gs.map((g, i) => {
    const { w, dx, dy } = field(g, mix);
    const mobility = 0.00036 * (0.92 + 0.16 * fraction(i + 8));
    const du = 0.71 * g.du - mobility * 2 * w * dx;
    const dv = 0.71 * g.dv - mobility * 2 * w * dy;
    const u = clamp(g.u + du, 0.023, 0.977),
      v = clamp(g.v + dv, 0.023, 0.977);
    return { u, v, du: u - g.u, dv: v - g.v, hop: Math.min(1, Math.abs(w)) };
  });
  const minSpace = 0.02;
  for (const [i, p] of next.entries()) {
    for (let k = i + 1; k < next.length; k++) {
      const q = next[k];
      if (!q) continue;
      const dx = q.u - p.u,
        dy = q.v - p.v,
        d = Math.hypot(dx, dy);
      if (d < minSpace && d > 0) {
        const push = (minSpace - d) / (2 * d);
        p.u = clamp(p.u - push * dx, 0.023, 0.977);
        p.v = clamp(p.v - push * dy, 0.023, 0.977);
        q.u = clamp(q.u + push * dx, 0.023, 0.977);
        q.v = clamp(q.v + push * dy, 0.023, 0.977);
      }
    }
  }
  return next;
}
export function playBurst(p: Pattern, foot: Point, ticks: number): Pattern {
  let prev = last(p);
  const target = footPosition(foot),
    start = prev.foot,
    freshFrames: Frame[] = [];
  for (let t = 1; t <= ticks; t++) {
    const f = {
      u: start.u + ((target.u - start.u) * t) / ticks,
      v: start.v + ((target.v - start.v) * t) / ticks,
    };
    const grains = settleStep(prev.grains, f);
    prev = { foot: f, grains, pulse: prev.pulse + 1 };
    freshFrames.push(prev);
  }
  return { scoop: p.scoop, frames: [...p.frames, ...freshFrames] };
}
export function moveFoot(p: Pattern, foot: Point): Pattern {
  const start = last(p).foot,
    target = footPosition(foot),
    dist = Math.hypot(start.u - target.u, start.v - target.v);
  if (dist < 0.000001) return p;
  return playBurst(p, target, Math.ceil(dist * 28));
}
export function preserve(p: Pattern): Pattern {
  if (p.frames.length <= 540) return p;
  const frames = p.frames.filter(
    (_, i) => i === 0 || i === p.frames.length - 1 || i % 2 === 0,
  );
  return { ...p, frames };
}
