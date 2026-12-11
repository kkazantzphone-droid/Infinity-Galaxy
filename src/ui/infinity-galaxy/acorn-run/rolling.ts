export interface Point {
  x: number;
  y: number;
}
export type Friend = 'wren' | 'shrew';
export type Acorn = 'gold' | 'rose';
export type Message = 'rest' | 'rolling' | 'wall' | 'moss' | 'home' | 'visited';
export interface Ball extends Point {
  vx: number;
  vy: number;
  spin: number;
  trace: Point[];
  event: Message;
  goal: Friend | null;
  moss: Point | null;
  leavingMoss: boolean;
}
export interface Delivery {
  kind: Acorn;
  friend: Friend;
  trail: Point[];
}
export const cups: Record<Friend, Point> = {
  wren: { x: 132, y: 122 },
  shrew: { x: 468, y: 122 },
};
export const fern = { x: 300, y: 300 };
export const rails = { left: 68, right: 532, top: 82, bottom: 336 };
export const fence = { left: 220, right: 380, top: 185, bottom: 201 };
export const radius = 11;
export const flat: Point = { x: 0, y: 0 };
export const start = (): Ball => ({
  x: 300,
  y: 260,
  vx: 0,
  vy: 0,
  spin: 0,
  trace: [{ x: 300, y: 260 }],
  event: 'rest',
  goal: null,
  moss: null,
  leavingMoss: false,
});
const limit = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export function lean(dx: number, dy: number): Point {
  const size = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / size, y: dy / size };
}
function rail(ball: Ball, axis: 'x' | 'y', low: number, high: number) {
  const bound = limit(ball[axis], low + radius, high - radius);
  if (bound === ball[axis]) return;
  ball[axis] = bound;
  const speed = axis === 'x' ? 'vx' : 'vy';
  ball[speed] *= -0.16;
  ball.event = 'wall';
}
function pegFence(ball: Ball) {
  const dx = ball.x - limit(ball.x, fence.left, fence.right);
  const dy = ball.y - limit(ball.y, fence.top, fence.bottom);
  const gap = Math.hypot(dx, dy);
  if (gap >= radius || gap === 0) return;
  const nx = dx / gap,
    ny = dy / gap,
    normal = ball.vx * nx + ball.vy * ny;
  ball.x += nx * (radius - gap);
  ball.y += ny * (radius - gap);
  if (normal < 0) {
    ball.vx -= 1.12 * normal * nx;
    ball.vy -= 1.12 * normal * ny;
  }
  ball.event = 'wall';
}
function remember(ball: Ball, force = false) {
  const last = ball.trace.at(-1);
  if (last && Math.hypot(ball.x - last.x, ball.y - last.y) < (force ? 0.01 : 3))
    return;
  const trace =
    ball.trace.length >= 450
      ? ball.trace.filter((_, i) => i % 2 === 0 || i === ball.trace.length - 1)
      : ball.trace;
  ball.trace = [...trace, { x: ball.x, y: ball.y }];
}
function tick(ball: Ball, tilt: Point, dt: number, visited: Friend | null) {
  if (ball.moss) {
    if (tilt.x * ball.moss.x + tilt.y * ball.moss.y > -0.25) return;
    ball.moss = null;
    ball.leavingMoss = true;
    ball.vx = tilt.x * 24;
    ball.vy = tilt.y * 24;
  }
  const oldX = ball.x,
    oldY = ball.y;
  // Rolling resistance gradually dissipates momentum even after the tray levels out.
  const drag = Math.exp(-4.3 * dt);
  ball.vx = (ball.vx + tilt.x * 560 * dt) * drag;
  ball.vy = (ball.vy + tilt.y * 560 * dt) * drag;
  if (!tilt.x && Math.abs(ball.vx) < 0.65) ball.vx = 0;
  if (!tilt.y && Math.abs(ball.vy) < 0.65) ball.vy = 0;
  if (!ball.vx && !ball.vy) {
    if (ball.event === 'rolling') ball.event = 'rest';
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.event = 'rolling';
  rail(ball, 'x', rails.left, rails.right);
  rail(ball, 'y', rails.top, rails.bottom);
  pegFence(ball);
  const mossDistance = Math.hypot(ball.x - fern.x, ball.y - fern.y);
  if (mossDistance > 29) ball.leavingMoss = false;
  if (mossDistance < 16 && !ball.leavingMoss) {
    const speed = Math.hypot(ball.vx, ball.vy) || 1;
    ball.moss = { x: ball.vx / speed, y: ball.vy / speed };
    ball.x = fern.x;
    ball.y = fern.y;
    ball.vx = 0;
    ball.vy = 0;
    ball.event = 'moss';
  }
  for (const name of ['wren', 'shrew'] as const) {
    const cup = cups[name];
    if (Math.hypot(ball.x - cup.x, ball.y - cup.y) > 22) continue;
    if (name === visited) {
      ball.event = 'visited';
      continue;
    }
    ball.x = cup.x;
    ball.y = cup.y;
    ball.vx = 0;
    ball.vy = 0;
    ball.goal = name;
    ball.event = 'home';
    break;
  }
  const distance = Math.hypot(ball.x - oldX, ball.y - oldY);
  if (distance > 0.001)
    ball.spin +=
      distance *
      3 *
      Math.sign(Math.abs(ball.vx) > Math.abs(ball.vy) ? ball.vx : ball.vy);
  remember(ball, !!ball.goal || !!ball.moss);
}
export function advance(
  before: Ball,
  tilt: Point,
  seconds: number,
  visited: Friend | null = null,
): Ball {
  if (
    before.goal ||
    seconds <= 0 ||
    !Number.isFinite(seconds) ||
    !Number.isFinite(tilt.x) ||
    !Number.isFinite(tilt.y)
  )
    return before;
  const next = { ...before };
  const force = lean(tilt.x, tilt.y);
  const steps = Math.ceil(Math.min(seconds, 2) * 120),
    dt = Math.min(seconds, 2) / steps;
  for (let i = 0; i < steps && !next.goal; i++) tick(next, force, dt, visited);
  return next;
}
export function pulse(
  before: Ball,
  tilt: Point,
  visited: Friend | null = null,
) {
  const tipped = advance(before, tilt, 0.32, visited);
  return advance(tipped, flat, 1.18, visited);
}
export const asTrail = (trail: Point[]) =>
  trail.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ');
