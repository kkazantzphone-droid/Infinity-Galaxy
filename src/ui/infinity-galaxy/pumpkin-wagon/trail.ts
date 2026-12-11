export type Point = { x: number; y: number };
export const xy = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
export type Produce = 'pumpkin' | 'apple';
export type Pose = {
  nose: Point;
  hip: Point;
  axle: Point;
  odom: [number, number];
};
export type Frame = { pose: Pose; loads: Produce[] };
export type Catch = {
  part: 'wheel' | 'pony' | 'shaft' | 'bed';
  post: number;
  side: number;
  point: Point;
};
export type State = {
  phase: 'orchard' | 'picnic';
  route: Frame[];
  back: Pose[];
  loads: Produce[];
  caught: Catch | null;
  result:
    | 'start'
    | 'leading'
    | 'caught'
    | 'clear'
    | 'far'
    | 'loaded'
    | 'both'
    | 'edge'
    | 'picnic';
  replay: number;
};
export const hipLength = 36,
  shaftLength = 48,
  halfAxle = 19,
  postRadius = 8;
export const posts: Point[] = [
  { x: 268, y: 177 },
  { x: 348, y: 177 },
];
export const patches: Record<Produce, Point> = {
  apple: { x: 105, y: 104 },
  pumpkin: { x: 495, y: 104 },
};
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function direction(from: Point, to: Point) {
  const d = dist(from, to);
  return d
    ? { x: (to.x - from.x) / d, y: (to.y - from.y) / d }
    : { x: 0, y: -1 };
}
function add(a: Point, u: Point, d: number) {
  return { x: a.x + u.x * d, y: a.y + u.y * d };
}
function follow(p: Point, old: Point, len: number) {
  return add(p, direction(p, old), len);
}
export function wheel(p: Pose, side: number) {
  const u = direction(p.axle, p.hip);
  return add(p.axle, { x: -u.y, y: u.x }, side * halfAxle);
}
const initial: Pose = {
  nose: { x: 308, y: 270 },
  hip: { x: 308, y: 306 },
  axle: { x: 308, y: 354 },
  odom: [0, 0],
};
export const opening = (): State => ({
  phase: 'orchard',
  route: [{ pose: initial, loads: [] }],
  back: [initial],
  loads: [],
  caught: null,
  result: 'start',
  replay: 1,
});
export const current = (s: State) =>
  s.route[s.route.length - 1]?.pose ?? initial;
function roll(p: Pose, nose: Point): Pose {
  const hip = follow(nose, p.hip, hipLength),
    next: Pose = {
      nose,
      hip,
      axle: follow(hip, p.axle, shaftLength),
      odom: [0, 0],
    };
  // Each tyre covers its own signed ground distance as the axle turns.
  const heading = direction(next.axle, next.hip);
  for (const side of [-1, 1]) {
    const i = side === -1 ? 0 : 1,
      from = wheel(p, side),
      to = wheel(next, side);
    next.odom[i] =
      p.odom[i] + (to.x - from.x) * heading.x + (to.y - from.y) * heading.y;
  }
  return next;
}
function closestBox(
  p: Point,
  c: Point,
  u: Point,
  halfLong: number,
  halfWide: number,
) {
  const x = p.x - c.x,
    y = p.y - c.y,
    clamp = (n: number, r: number) => Math.max(-r, Math.min(r, n)),
    along = clamp(x * u.x + y * u.y, halfLong),
    side = clamp(-x * u.y + y * u.x, halfWide);
  return {
    x: c.x + u.x * along - u.y * side,
    y: c.y + u.y * along + u.x * side,
  };
}
function closestSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    r = dx ** 2 + dy ** 2,
    t = r
      ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / r))
      : 0;
  return { x: a.x + t * dx, y: a.y + t * dy };
}
export function collision(p: Pose): Catch | null {
  const u = direction(p.axle, p.hip),
    horse = direction(p.hip, p.nose);
  for (const [i, post] of posts.entries()) {
    const touch = (
      q: Point,
      part: Catch['part'],
      side: number,
      r = 0,
    ): Catch | null =>
      dist(q, post) <= postRadius + r
        ? {
            part,
            post: i,
            side,
            point: add(post, direction(post, q), postRadius),
          }
        : null;
    for (const side of [-1, 1]) {
      const hit = touch(
        closestBox(post, wheel(p, side), u, 9, 3),
        'wheel',
        side,
      );
      if (hit) return hit;
    }
    const bed = touch(closestBox(post, p.axle, u, 17, 14), 'bed', 0);
    if (bed) return bed;
    for (const side of [-1, 1]) {
      const offset = { x: -u.y * side * 6, y: u.x * side * 6 };
      const q = closestSegment(
        post,
        add(add(p.axle, u, 13), offset, 1),
        add(p.hip, offset, 1),
      );
      const hit = touch(q, 'shaft', side, 1.5);
      if (hit) return hit;
    }
    const body = touch(
      closestSegment(post, add(p.hip, horse, 3), add(p.nose, horse, -4)),
      'pony',
      0,
      8,
    );
    if (body) return body;
  }
  return null;
}
export function nearestLoad(s: State): Produce | null {
  const p = current(s);
  let best: Produce | null = null,
    d = 83;
  for (const id of ['apple', 'pumpkin'] as const) {
    const near = dist(p.axle, patches[id]);
    if (!s.loads.includes(id) && near <= d) {
      d = near;
      best = id;
    }
  }
  return best;
}
function append(route: Frame[], frames: Frame[]) {
  const result = [...route, ...frames];
  if (result.length <= 4200) return result;
  return result.filter(
    (f, i) =>
      i === 0 ||
      i === result.length - 1 ||
      i % 2 === 0 ||
      f.loads.length !== result[i - 1]?.loads.length ||
      f.loads.length !== result[i + 1]?.loads.length,
  );
}
function onField(p: Pose) {
  return [p.hip, p.nose, p.axle, wheel(p, -1), wheel(p, 1)].every(
    (q) => q.x >= 12 && q.x <= 588 && q.y >= 12 && q.y <= 388,
  );
}
export function lead(s: State, target: Point): State {
  if (
    s.phase !== 'orchard' ||
    !Number.isFinite(target.x) ||
    !Number.isFinite(target.y)
  )
    return s;
  const to = {
      x: Math.min(565, Math.max(35, target.x)),
      y: Math.min(326, Math.max(42, target.y)),
    },
    start = current(s),
    distance = dist(start.nose, to);
  if (distance < 0.03) return s;
  const n = Math.ceil(distance / 1.2),
    u = direction(start.nose, to),
    frames: Frame[] = [],
    visited: Pose[] = [];
  let last = start,
    caught: Catch | null = null,
    edge = false;
  for (let i = 1; i <= n; i++) {
    const nose = add(start.nose, u, (distance * i) / n),
      next = roll(last, nose);
    caught = collision(next);
    edge = !onField(next);
    if (caught || edge) {
      let lo = 0,
        hi = 1;
      const stop = last;
      for (let j = 0; j < 12; j++) {
        const f = (lo + hi) / 2,
          test = roll(stop, {
            x: stop.nose.x + (nose.x - stop.nose.x) * f,
            y: stop.nose.y + (nose.y - stop.nose.y) * f,
          });
        if (collision(test) || !onField(test)) hi = f;
        else lo = f;
      }
      const safe = roll(stop, {
        x: stop.nose.x + (nose.x - stop.nose.x) * lo,
        y: stop.nose.y + (nose.y - stop.nose.y) * lo,
      });
      if (dist(safe.nose, stop.nose) > 0.001) {
        last = safe;
        visited.push(safe);
        frames.push({ pose: safe, loads: s.loads });
      }
      break;
    }
    last = next;
    visited.push(next);
    if (i % 3 === 0 || i === n) frames.push({ pose: next, loads: s.loads });
  }
  if (visited.length && frames[frames.length - 1]?.pose !== last)
    frames.push({ pose: last, loads: s.loads });
  return {
    ...s,
    route: append(s.route, frames),
    back: [...s.back, ...visited].slice(-460),
    caught,
    result: caught ? 'caught' : edge ? 'edge' : 'leading',
  };
}
export function backUp(s: State): State {
  if (s.phase !== 'orchard' || s.back.length <= 1) return s;
  let i = s.back.length - 1,
    d = 0;
  const frames: Frame[] = [];
  while (i > 0 && d < 38) {
    const now = s.back[i],
      prev = s.back[i - 1];
    if (!now || !prev) break;
    d += dist(now.nose, prev.nose);
    i--;
    if (frames.length === 0 || i % 3 === 0 || i === 0 || d >= 38)
      frames.push({ pose: prev, loads: s.loads });
  }
  return {
    ...s,
    route: append(s.route, frames),
    back: s.back.slice(0, i + 1),
    caught: null,
    result: 'clear',
  };
}
export function load(s: State): State {
  if (s.phase !== 'orchard') return s;
  const what = nearestLoad(s);
  if (!what) return { ...s, result: s.loads.length === 2 ? 'both' : 'far' };
  const loads = [...s.loads, what];
  return {
    ...s,
    loads,
    route: append(s.route, [{ pose: current(s), loads }]),
    result: loads.length === 2 ? 'both' : 'loaded',
  };
}
export function picnic(s: State): State {
  return s.loads.length === 2
    ? { ...s, phase: 'picnic', result: 'picnic', caught: null, replay: 1 }
    : s;
}
export function frameAt(s: State, t: number) {
  const at = Math.round(Math.max(0, Math.min(1, t)) * (s.route.length - 1));
  return s.route[at] ?? s.route[0] ?? { pose: initial, loads: [] };
}
export function track(frames: Frame[], side: number) {
  return frames
    .map((f) => {
      const p = wheel(f.pose, side);
      return p.x.toFixed(2) + ',' + p.y.toFixed(2);
    })
    .join(' ');
}
