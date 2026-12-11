export type Point = { x: number; y: number };
export type Frame = Point & { vx: number; vy: number; t: number };
export type Star = 'gold' | 'ice';
export const stars: Record<Star, Point> = {
  gold: { x: 500, y: 120 },
  ice: { x: 500, y: 280 },
};
export const ends = ['gold', 'ice'] as const;
export const start: Frame = { x: 120, y: 200, vx: 92, vy: 0, t: 0 },
  initialMoon: Point = { x: 300, y: 200 };
export const dt = 1 / 48,
  softening = 27,
  mu = 120000,
  moonRadius = 23,
  reach = 22;
export const bounds = { left: 92, right: 565, top: 48, bottom: 350 };
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(n, b));
export const moveMoon = (p: Point): Point => ({
  x: clamp(p.x, 204, 444),
  y: clamp(p.y, 80, 320),
});
export function acceleration(p: Point, moon: Point): Point {
  const dx = moon.x - p.x,
    dy = moon.y - p.y,
    k = mu / Math.hypot(dx, dy, softening) ** 3;
  return { x: dx * k, y: dy * k };
}
export function advance(p: Frame, moon: Point): Frame {
  const a = acceleration(p, moon),
    hx = p.vx + (a.x * dt) / 2,
    hy = p.vy + (a.y * dt) / 2,
    x = p.x + hx * dt,
    y = p.y + hy * dt,
    b = acceleration({ x, y }, moon);
  return {
    x,
    y,
    vx: hx + (b.x * dt) / 2,
    vy: hy + (b.y * dt) / 2,
    t: p.t + dt,
  };
}
function circleEntry(a: Point, b: Point, c: Point, r: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    px = a.x - c.x,
    py = a.y - c.y,
    A = dx * dx + dy * dy,
    B = 2 * (dx * px + dy * py),
    C = px * px + py * py - r * r;
  if (C <= 0) return 0;
  const disc = B * B - 4 * A * C;
  if (A === 0 || disc < 0) return null;
  const h = (-B - Math.sqrt(disc)) / (2 * A);
  return h >= 0 && h <= 1 ? h : null;
}
function edgeAt(a: Point, b: Point) {
  const d = [1];
  if (b.x > bounds.right) d.push((bounds.right - a.x) / (b.x - a.x));
  if (b.x < bounds.left) d.push((bounds.left - a.x) / (b.x - a.x));
  if (b.y < bounds.top) d.push((bounds.top - a.y) / (b.y - a.y));
  if (b.y > bounds.bottom) d.push((bounds.bottom - a.y) / (b.y - a.y));
  return Math.min(...d);
}
function lerp(a: Frame, b: Frame, p: number): Frame {
  const blend = (v: number, w: number) => v + (w - v) * p;
  return {
    x: blend(a.x, b.x),
    y: blend(a.y, b.y),
    vx: blend(a.vx, b.vx),
    vy: blend(a.vy, b.vy),
    t: blend(a.t, b.t),
  };
}
export type Flight = {
  moon: Point;
  frames: Frame[];
  hit: Star | null;
  wake: number;
  firstTouch: Point | null;
  end: 'moon' | 'edge' | 'wander';
};
export function fly(position: Point): Flight {
  const moon = moveMoon(position),
    frames: Frame[] = [{ ...start }];
  let p = start,
    hit: Star | null = null,
    wake = -1,
    firstTouch: Point | null = null,
    end: Flight['end'] = 'wander';
  for (let i = 1; i <= 540; i++) {
    const q = advance(p, moon),
      lunar = circleEntry(p, q, moon, moonRadius),
      edge = edgeAt(p, q);
    const fraction = Math.min(lunar ?? 1, edge);
    const f = fraction < 1 ? lerp(p, q, fraction) : q;
    if (!hit)
      for (const id of ends) {
        const at = circleEntry(p, f, stars[id], reach);
        if (at !== null) {
          hit = id;
          wake = i;
          firstTouch = lerp(p, f, at);
          break;
        }
      }
    frames.push(f);
    if (lunar !== null && lunar <= edge) {
      end = 'moon';
      break;
    }
    if (edge < 1) {
      end = 'edge';
      break;
    }
    p = q;
  }
  return { moon, frames, hit, wake, firstTouch, end };
}
export function sample(run: Flight, frame: number) {
  return (
    run.frames[clamp(Math.floor(frame), 0, run.frames.length - 1)] ?? start
  );
}
export function line(run: Flight, frame: number) {
  return run.frames
    .slice(0, Math.floor(frame) + 1)
    .map((p, i) => (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2))
    .join(' ');
}
export function step(run: Flight, frame: number) {
  const next = Math.min(run.frames.length - 1, Math.floor(frame) + 24);
  return run.wake > frame && run.wake < next ? run.wake : next;
}
export function mount(run: Flight, i: number) {
  const a = sample(run, 0),
    goal = run.hit ? stars[run.hit] : a,
    pts = [...run.frames, run.moon, goal];
  const xs = pts.map((p) => p.x),
    ys = pts.map((p) => p.y);
  const minX = Math.min(...xs) - 24,
    maxX = Math.max(...xs) + 24,
    minY = Math.min(...ys) - 24,
    maxY = Math.max(...ys) + 24;
  const scale = Math.min(405 / (maxX - minX), 103 / (maxY - minY), 0.99);
  return {
    scale,
    x: 346 - ((minX + maxX) * scale) / 2,
    y: (i === 0 ? 108 : 244) - ((minY + maxY) * scale) / 2,
  };
}
