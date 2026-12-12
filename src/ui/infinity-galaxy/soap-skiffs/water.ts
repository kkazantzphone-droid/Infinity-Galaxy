import { hulls } from './hulls';
export type Stage = 0 | 1;
export type Place = 0 | 1 | 2;
export type P = { x: number; y: number };
export type Pose = P & { a: number };
export type Patch = P & { age: number; amount: number };
export const clip = (v: number, a: number, b: number) =>
  Math.max(a, Math.min(b, v));
export const fresh = (stage: Stage): Pose => ({
  x: 155,
  y: stage ? 183 : 160,
  a: 0,
});
export const turn = (p: P, a: number): P => ({
  x: p.x * Math.cos(a) - p.y * Math.sin(a),
  y: p.x * Math.sin(a) + p.y * Math.cos(a),
});
export function world(p: Pose, v: readonly [number, number]): P {
  const q = turn({ x: v[0], y: v[1] }, p.a);
  return { x: p.x + q.x, y: p.y + q.y };
}
export const notch = (stage: Stage, p: Pose, place: Place) =>
  world(p, hulls[stage].stern[place]);
export function onCork(stage: Stage, pose: Pose, point: P) {
  const p = turn({ x: point.x - pose.x, y: point.y - pose.y }, -pose.a),
    rim = hulls[stage].outline;
  let inside = false;
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i],
      b = rim[(i + 1) % rim.length];
    if (!a || !b) continue;
    if (
      a[1] > p.y !== b[1] > p.y &&
      p.x < ((b[0] - a[0]) * (p.y - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
export const spread = (base: readonly Patch[], age: number): Patch[] =>
  base.map((f) => ({ ...f, age: f.age + age })).filter((f) => f.age < 12);
export const radius = (f: Patch) => 9 + Math.min(11, f.age * 2.7);
export function soap(p: P, patches: readonly Patch[]) {
  let clean = 1;
  for (const f of patches) {
    const r = radius(f),
      dx = p.x - f.x,
      dy = p.y - f.y;
    const sigma =
      (f.amount * Math.exp((-0.5 * (dx * dx + dy * dy)) / (r * r))) /
      (1 + 0.38 * f.age);
    clean *= 1 - clip(sigma, 0, 1);
  }
  return 1 - clean;
}
function shoreline(stage: Stage) {
  const outline = hulls[stage].outline,
    rows: { r: P; n: P }[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i],
      b = outline[(i + 1) % outline.length];
    if (!a || !b) continue;
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let j = 0; j < steps; j++) {
      const f = (j + 0.5) / steps;
      rows.push({
        r: { x: a[0] + f * dx, y: a[1] + f * dy },
        n: { x: dy / steps, y: -dx / steps },
      });
    }
  }
  return rows;
}
const rims = [shoreline(0), shoreline(1)] as const;
export function pull(stage: Stage, p: Pose, patches: readonly Patch[]) {
  let x = 0,
    y = 0,
    moment = 0;
  const ca = Math.cos(p.a),
    sa = Math.sin(p.a);
  for (const e of rims[stage]) {
    const rx = e.r.x * ca - e.r.y * sa,
      ry = e.r.x * sa + e.r.y * ca,
      wet = soap({ x: p.x + rx, y: p.y + ry }, patches),
      fx = -(e.n.x * ca - e.n.y * sa) * wet,
      fy = -(e.n.x * sa + e.n.y * ca) * wet;
    x += fx;
    y += fy;
    moment += rx * fy - ry * fx;
  }
  return { x, y, moment };
}
export const targets = [
  { x: 285, y: 160 },
  { x: 280, y: 133 },
] as const;
export function berthed(stage: Stage, p: Pose) {
  const dock = targets[stage];
  return Math.hypot(p.x - dock.x, p.y - dock.y) <= 25;
}
export type Trip = { boat: Pose; patches: Patch[] };
export const launch = (stage: Stage): Trip => ({
  boat: fresh(stage),
  patches: [],
});
export function dab(stage: Stage, trip: Trip, at: P) {
  const before = soap(at, trip.patches),
    added = Math.max(0, 1 - before);
  let patches: Patch[] = [...trip.patches, { ...at, age: 0, amount: added }];
  let p = { ...trip.boat },
    vx = 0,
    vy = 0,
    spin = 0;
  const frames = [p],
    first = pull(stage, p, patches),
    dt = 0.03;
  for (let i = 0; i < 48; i++) {
    const force = pull(stage, p, patches);
    vx = (vx + force.x * 16 * dt) * Math.exp(-2.2 * dt);
    vy = (vy + force.y * 16 * dt) * Math.exp(-2.2 * dt);
    spin = (spin + force.moment * 0.018 * dt) * Math.exp(-2.3 * dt);
    const x = clip(p.x + vx * dt, 76, 462),
      y = clip(p.y + vy * dt, 61, 263);
    if (x === 76 || x === 462) vx = 0;
    if (y === 61 || y === 263) vy = 0;
    p = { x, y, a: p.a + spin * dt };
    patches = spread(patches, dt);
    if (i % 2 === 1) frames.push(p);
  }
  return {
    at: { ...at },
    before,
    added,
    first,
    frames,
    trip: { boat: p, patches: patches.filter((f) => f.age < 12) },
  };
}
export function blot(trip: Trip, at: P): Trip {
  return {
    ...trip,
    patches: trip.patches.filter(
      (f) => Math.hypot(f.x - at.x, f.y - at.y) > radius(f) * 2.6,
    ),
  };
}
export function pollen(seed: P, patches: readonly Patch[]): P {
  let x = seed.x,
    y = seed.y;
  for (const f of patches) {
    const dx = seed.x - f.x,
      dy = seed.y - f.y,
      d = Math.hypot(dx, dy),
      r = radius(f);
    if (d > 0.01 && d < r * 3) {
      const push =
        (6 * f.amount * Math.exp((-d * d) / (2 * r * r))) / (1 + 0.3 * f.age);
      x += (dx / d) * push;
      y += (dy / d) * push;
    }
  }
  return { x, y };
}
