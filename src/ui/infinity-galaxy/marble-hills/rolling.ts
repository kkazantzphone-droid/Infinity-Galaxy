export type Bed = 'tulip' | 'bell';
export type Post = 0 | 1 | 2;
export type Heights = [number, number, number];
export type Point = { x: number; y: number };
export const xs = [58, 177, 300, 423, 554] as const;
export const radius = 10,
  gravity = 280,
  drag = 0.052;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const initial = (bed: Bed): Heights =>
  bed === 'tulip' ? [252, 88, 218] : [244, 109, 196];
export function adjust(h: Heights, i: Post, y: number): Heights {
  const out: Heights = [...h];
  out[i] = clamp(y, 88, 274);
  return out;
}
export function elevations(bed: Bed, h: Heights) {
  return bed === 'tulip'
    ? ([141, ...h, 234] as const)
    : ([164, ...h, 254] as const);
}
export type Rail = ReturnType<typeof elevations>;
export function pathAt(ys: Rail, x: number) {
  const i = x <= xs[1] ? 0 : x <= xs[2] ? 1 : x <= xs[3] ? 2 : 3;
  const x0 = xs[i],
    x1 = xs[i + 1] ?? xs[4],
    y0 = ys[i],
    y1 = ys[i + 1] ?? ys[4];
  const span = x1 - x0,
    angle = Math.PI * clamp((x - x0) / span, 0, 1),
    delta = y1 - y0;
  const y = y0 + (delta * (1 - Math.cos(angle))) / 2,
    slope = (delta * Math.PI * Math.sin(angle)) / (2 * span);
  const bend = (delta * Math.PI ** 2 * Math.cos(angle)) / (2 * span * span),
    norm = Math.hypot(1, slope);
  return {
    y,
    slope,
    bend,
    cx: x + (radius * slope) / norm,
    cy: y - radius / norm,
    metric: norm * (1 + (radius * bend) / norm ** 3),
  };
}
export function line(ys: Rail) {
  const pts: string[] = [];
  for (let x = xs[0]; x < xs[4]; x += 2)
    pts.push((pts.length ? 'L' : 'M') + x + ' ' + pathAt(ys, x).y.toFixed(3));
  return pts.join(' ') + ' L' + xs[4] + ' ' + ys[4];
}
type Motion = { x: number; speed: number; distance: number };
const advance = (p: Motion, d: Motion, dt: number): Motion => ({
  x: p.x + d.x * dt,
  speed: p.speed + d.speed * dt,
  distance: p.distance + d.distance * dt,
});
function rate(ys: Rail, s: Motion): Motion {
  const t = pathAt(ys, s.x);
  return {
    x: s.speed / t.metric,
    speed:
      ((5 / 7) * gravity * t.slope) / Math.hypot(1, t.slope) - drag * s.speed,
    distance: s.speed,
  };
}
function tick(ys: Rail, p: Motion, dt: number) {
  const a = rate(ys, p),
    b = rate(ys, advance(p, a, dt / 2)),
    c = rate(ys, advance(p, b, dt / 2)),
    d = rate(ys, advance(p, c, dt));
  const avg = (k: keyof Motion) => (a[k] + 2 * b[k] + 2 * c[k] + d[k]) / 6;
  return advance(
    p,
    { x: avg('x'), speed: avg('speed'), distance: avg('distance') },
    dt,
  );
}
export type Sample = Motion & {
  t: number;
  cx: number;
  cy: number;
  floor: number;
  angle: number;
};
function sample(ys: Rail, p: Motion, t: number): Sample {
  const q = pathAt(ys, p.x);
  return {
    ...p,
    t,
    cx: q.cx,
    cy: q.cy,
    floor: q.y,
    angle: ((p.distance / radius) * 180) / Math.PI,
  };
}
export type Trip = {
  bed: Bed;
  heights: Heights;
  frames: Sample[];
  turn: number | null;
  result: 'cup' | 'return';
};
export function roll(bed: Bed, heights: Heights): Trip {
  const ys = elevations(bed, heights),
    dt = 1 / 120;
  let p: Motion = { x: xs[0], speed: 17, distance: 0 };
  const frames = [sample(ys, p, 0)];
  let turn: number | null = null;
  for (let i = 1; i <= 3600; i++) {
    const next = tick(ys, p, dt);
    const turning =
      (p.speed > 0 && next.speed <= 0) || (p.speed < 0 && next.speed >= 0);
    const edge = next.x >= xs[4] ? xs[4] : next.x < xs[0] ? xs[0] : null;
    if (turning || edge !== null) {
      const fraction = clamp(
        edge !== null
          ? (edge - p.x) / (next.x - p.x)
          : p.speed / (p.speed - next.speed),
        0,
        1,
      );
      const at = tick(ys, p, dt * fraction);
      if (edge !== null) at.x = edge;
      else at.speed = 0;
      frames.push(sample(ys, at, (i - 1 + fraction) * dt));
      if (edge !== null || turn !== null)
        return {
          bed,
          heights: [...heights],
          frames,
          turn,
          result: edge === xs[4] ? 'cup' : 'return',
        };
      turn = frames.length - 1;
    }
    if (i % 4 === 0) frames.push(sample(ys, next, i * dt));
    p = next;
  }
  return { bed, heights: [...heights], frames, turn, result: 'return' };
}
export function stepFrame(trip: Trip, frame: number) {
  const next = Math.min(trip.frames.length - 1, frame + 15);
  return trip.turn !== null && frame < trip.turn && next > trip.turn
    ? trip.turn
    : next;
}
export function trace(trip: Trip, index: number) {
  return trip.frames
    .slice(0, index + 1)
    .map((f, i) => (i ? 'L' : 'M') + f.cx.toFixed(2) + ' ' + f.cy.toFixed(2))
    .join(' ');
}
