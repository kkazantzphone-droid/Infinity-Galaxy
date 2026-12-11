export type Point = { x: number; y: number };
export type Flag = 'sun' | 'moon';
export type Kind = 'star' | 'moon' | 'leaf' | 'spark';
export const felt = { left: 110, right: 240, top: 86, bottom: 139 };
export const peg = { x: 303, y: 90 };
export const flags: Record<Flag, Point> = {
  sun: { x: 361, y: 157 },
  moon: { x: 481, y: 157 },
};
export const width = 91,
  height = 131;
export const kinds: Kind[] = ['star', 'moon', 'leaf', 'spark'];
export const stock: Record<
  Kind,
  {
    p: Point;
    weight: number;
    ink: string;
    accent: string;
    shape: string;
    mark: string;
  }
> = {
  star: {
    p: { x: 120, y: 290 },
    weight: 0.44,
    ink: '#f5856e',
    accent: '#ffcf9f',
    shape: 'M0-12 3.8-4 12-3 6 3.1 7.7 12 0 7.5-8 12-6 3-12-3-3.8-4Z',
    mark: 'M0-8 0 5 6 9',
  },
  moon: {
    p: { x: 205, y: 318 },
    weight: 0.51,
    ink: '#ffce62',
    accent: '#fff1b3',
    shape: 'M5-12C-9-15-16 0-7 9 0 16 11 11 13 3 2 9-5-3 5-12Z',
    mark: 'M-4-7Q-12 5 0 10',
  },
  leaf: {
    p: { x: 277, y: 281 },
    weight: 0.47,
    ink: '#77dbad',
    accent: '#dcf5b0',
    shape: 'M-12 9Q-14-10 11-12 15 9-9 10L-13 13Z',
    mark: 'M-10 9 8-8M-5 4-5-3M1-2 7-1',
  },
  spark: {
    p: { x: 310, y: 343 },
    weight: 0.59,
    ink: '#c4a0f3',
    accent: '#fee3ff',
    shape: 'M0-14 4-5 10-7 8-2 15 1 6 4 7 11 2 8-2 15-5 6-12 8-9 2-15-2-5-5Z',
    mark: 'M-6 1 5 0M-1-6-2 7',
  },
};
export const clamp = (a: number, l: number, h: number) =>
  Math.max(l, Math.min(h, a));
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const projection = (b: Point): Point => ({ x: b.x, y: b.y + 56 });
export const startPosition = { x: 175, y: 112 };
export function woolDistance(a: Point, b: Point) {
  let lo = 0,
    hi = 1;
  for (const [from, to, min, max] of [
    [a.x, b.x, felt.left, felt.right],
    [a.y, b.y, felt.top, felt.bottom],
  ] as const) {
    const delta = to - from;
    if (Math.abs(delta) < 1e-8) {
      if (from < min || from > max) return 0;
      continue;
    }
    const u = (min - from) / delta,
      v = (max - from) / delta;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
  }
  return dist(a, b) * Math.max(0, hi - lo);
}
export function force(q: number, d: number) {
  return (q * q) / (1 + (d / 46) ** 2) ** 2;
}
export type Pose = Point & { z: number; angle: number };
type Loose = { kind: Kind; state: 'free'; p: Point; angle: number };
type Held = {
  kind: Kind;
  state: 'held';
  offset: Point;
  z: number;
  angle: number;
};
type Falling = {
  kind: Kind;
  state: 'falling';
  origin: Pose;
  end: Point;
  spin: number;
};
type Pasted = {
  kind: Kind;
  state: 'pasted';
  flag: Flag;
  local: Point;
  angle: number;
  order: number;
};
export type Paper = Loose | Held | Falling | Pasted;
export type State = {
  b: Point;
  q: number;
  pieces: Paper[];
  time: number;
  rubbed: number;
  note:
    | 'start'
    | 'rub'
    | 'carry'
    | 'weak'
    | 'ground'
    | 'fall'
    | 'miss'
    | 'one'
    | 'both'
    | 'undo';
};
export const start = (): State => ({
  b: { ...startPosition },
  q: 0,
  pieces: kinds.map((kind) => ({
    kind,
    state: 'free',
    p: { ...stock[kind].p },
    angle: 0,
  })),
  time: 0,
  rubbed: 0,
  note: 'start',
});
function contact(kind: Kind, p: Point, b: Point, occupied: Held[]): Held {
  const floor = projection(b),
    dx = p.x - floor.x,
    dy = p.y - floor.y;
  let side = clamp(dx / 32, -0.9, 0.9);
  const gap = (s: number) =>
    Math.min(
      ...occupied.map((h) =>
        Math.hypot(
          25 * s - h.offset.x,
          29 * Math.sqrt(1 - s * s) - (56 + h.offset.y - h.z),
        ),
      ),
    );
  if (occupied.length && gap(side) < 16) {
    const options = Array.from({ length: 25 }, (_, i) => (i - 12) * 0.08).sort(
      (a, b) => Math.abs(a - side) - Math.abs(b - side),
    );
    side =
      options.find((v) => gap(v) >= 16) ??
      options.reduce((a, b) => (gap(a) > gap(b) ? a : b));
  }
  const offset = { x: 25 * side, y: clamp(dy * 0.28, -7, 7) };
  const surface = 29 * Math.sqrt(1 - side * side);
  return {
    kind,
    state: 'held',
    offset,
    z: 56 + offset.y - surface,
    angle: side * 34,
  };
}
function resting(p: Loose, b: Point, q: number, occupied: Held[]): Pose {
  const base = projection(b),
    strength = force(q, dist(p.p, base)),
    weight = stock[p.kind].weight,
    lift = clamp((strength / weight - 0.15) / 0.85, 0, 1),
    h = contact(p.kind, p.p, b, occupied);
  return {
    x: mix(p.p.x, base.x + h.offset.x, lift),
    y: mix(p.p.y, base.y + h.offset.y, lift),
    z: h.z * lift,
    angle: mix(p.angle, h.angle, lift),
  };
}
export function inFlag(p: Point, id: Flag) {
  const { x, y } = flags[id],
    dx = p.x - x,
    dy = p.y - y;
  if (dx < 8 || dx > width - 8 || dy < 8) return false;
  return dy <= height - 9 - 24 * Math.abs((2 * dx) / width - 1);
}
export function pose(p: Paper, s: State): Pose {
  if (p.state === 'held') {
    const f = projection(s.b);
    return { x: f.x + p.offset.x, y: f.y + p.offset.y, z: p.z, angle: p.angle };
  }
  if (p.state === 'free')
    return resting(
      p,
      s.b,
      s.q,
      s.pieces.filter((v): v is Held => v.state === 'held'),
    );
  if (p.state === 'pasted')
    return {
      x: flags[p.flag].x + p.local.x,
      y: flags[p.flag].y + p.local.y,
      z: 0,
      angle: p.angle,
    };
  const duration = Math.sqrt(p.origin.z / 90),
    t = clamp(s.time / duration, 0, 1);
  return {
    x: mix(p.origin.x, p.end.x, t) + Math.sin(Math.PI * t) * p.spin * 0.25,
    y: mix(p.origin.y, p.end.y, t),
    z: Math.max(0, p.origin.z - 90 * s.time * s.time),
    angle: p.origin.angle + p.spin * t,
  };
}
export function heldCount(s: State) {
  return s.pieces.filter((p) => p.state === 'held').length;
}
export function decorated(s: State) {
  return (['sun', 'moon'] as const).filter((f) =>
    s.pieces.some((p) => p.state === 'pasted' && p.flag === f),
  );
}
export function electrodeContact(b: Point, leaf: Point) {
  return [
    [11, -16],
    [-9, 8],
    [5, 9],
    [-10, 1],
    [14, -5],
  ].some(
    ([x = 0, y = 0]) =>
      ((leaf.x + x - b.x) / 26) ** 2 + ((leaf.y + y - b.y) / 32) ** 2 <= 1,
  );
}
export function touchOnWay(b: Point, a: Point, to: Point): Point | null {
  const steps = Math.max(1, Math.ceil(dist(a, to) / 2));
  let previous = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      p = { x: mix(a.x, to.x, t), y: mix(a.y, to.y, t) };
    if (electrodeContact(b, p)) {
      let lo = previous,
        hi = t;
      for (let j = 0; j < 12; j++) {
        const m = (lo + hi) / 2;
        if (electrodeContact(b, { x: mix(a.x, to.x, m), y: mix(a.y, to.y, m) }))
          hi = m;
        else lo = m;
      }
      return { x: mix(a.x, to.x, hi), y: mix(a.y, to.y, hi) };
    }
    previous = t;
  }
  return null;
}
export function discharge(s: State): State {
  const pieces = s.pieces.map((p): Paper => {
    if (p.state !== 'held' && p.state !== 'free') return p;
    const origin = pose(p, s);
    if (origin.z < 0.1) return p;
    const i = kinds.indexOf(p.kind),
      spin = [10, -16, 13, -9][i] ?? 0;
    return {
      kind: p.kind,
      state: 'falling',
      origin,
      end: { x: origin.x + spin * 0.22, y: origin.y + (i % 2 ? 2 : -2) },
      spin,
    };
  });
  return {
    ...s,
    q: 0,
    pieces,
    time: 0,
    note: pieces.some((p) => p.state === 'falling') ? 'fall' : 'ground',
  };
}
function travel(s: State, to: Point): State {
  const r = woolDistance(s.b, to),
    q = clamp(s.q + r / 140, 0, 1);
  const occupied = s.pieces.filter((p): p is Held => p.state === 'held');
  const pieces = s.pieces.map((p): Paper => {
    if (
      p.state !== 'free' ||
      force(q, dist(p.p, projection(to))) < stock[p.kind].weight
    )
      return p;
    const bit = contact(p.kind, p.p, to, occupied);
    occupied.push(bit);
    return bit;
  });
  const n = { ...s, b: to, q, rubbed: s.rubbed + r, pieces };
  if (q > 0.001 && electrodeContact(to, peg)) return discharge(n);
  const nearby = pieces.some(
    (p) => p.state === 'free' && dist(p.p, projection(to)) < 29,
  );
  n.note = heldCount(n)
    ? 'carry'
    : r > 0.001
      ? 'rub'
      : nearby
        ? 'weak'
        : s.note;
  return n;
}
export function move(s: State, p: Point): State {
  if (s.pieces.some((i) => i.state === 'falling')) return s;
  const to = { x: clamp(p.x, 85, 565), y: clamp(p.y, 55, 302) },
    a = s.b,
    steps = Math.ceil(dist(a, to) / 3);
  for (let i = 1; i <= steps; i++) {
    s = travel(s, {
      x: mix(a.x, to.x, i / steps),
      y: mix(a.y, to.y, i / steps),
    });
    if (s.pieces.some((v) => v.state === 'falling')) break;
  }
  return s;
}
export function settle(s: State, dt: number): State {
  if (!s.pieces.some((p) => p.state === 'falling')) return s;
  const next = { ...s, time: s.time + Math.max(0, dt) },
    flagsInOrder = ['sun', 'moon'] as const;
  let n = Math.max(
      0,
      ...s.pieces.map((p) => (p.state === 'pasted' ? p.order : 0)),
    ),
    miss = false;
  next.pieces = s.pieces.map((p): Paper => {
    if (p.state !== 'falling') return p;
    const end = pose(p, next);
    if (end.z > 0) return p;
    const flag = flagsInOrder.find((f) => inFlag(end, f));
    if (!flag) {
      miss = true;
      return {
        kind: p.kind,
        state: 'free',
        p: { x: end.x, y: end.y },
        angle: end.angle,
      };
    }
    return {
      kind: p.kind,
      state: 'pasted',
      flag,
      local: { x: end.x - flags[flag].x, y: end.y - flags[flag].y },
      angle: end.angle,
      order: ++n,
    };
  });
  if (!next.pieces.some((p) => p.state === 'falling'))
    next.note = decorated(next).length === 2 ? 'both' : miss ? 'miss' : 'one';
  return next;
}
export function undo(s: State): State {
  if (s.pieces.some((p) => p.state === 'falling')) return s;
  const last = s.pieces
    .filter((p): p is Pasted => p.state === 'pasted')
    .sort((a, b) => b.order - a.order)[0];
  if (!last) return s;
  return {
    ...s,
    note: 'undo',
    pieces: s.pieces.map((p) =>
      p === last
        ? { kind: p.kind, state: 'free', p: { ...stock[p.kind].p }, angle: 0 }
        : p,
    ),
  };
}
