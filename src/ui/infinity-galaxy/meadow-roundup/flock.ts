export type P = { u: number; v: number };
export type Screen = { x: number; y: number };
export type Side = 'left' | 'right' | 'up' | 'down';
export type Note =
  | 'start'
  | 'near'
  | 'quiet'
  | 'back'
  | 'hedge'
  | 'passed'
  | 'home'
  | 'next'
  | 'supper';
export type Lamb = {
  id: number;
  dark: boolean;
  p: P;
  home: boolean;
  trail: P[];
  east: boolean;
};
export type Meadow = {
  lane: 0 | 1;
  dog: P;
  sheep: Lamb[];
  visits: Lamb[][];
  phase: 'field' | 'supper';
  note: Note;
  chosen: 0 | 1;
};
const bounds = { minU: 5, maxU: 356, minV: -125, maxV: 125 };
export const hedge = 263;
export const gate = (lane: 0 | 1) => (lane === 0 ? 36 : -33);
export const gap = 40;
const pt = (u: number, v: number): P => ({ u, v });
const limit = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export function screen(p: P, lane: 0 | 1): Screen {
  return lane === 0
    ? { x: 55 + 1.36 * p.u, y: 199 + 0.99 * p.v }
    : { x: 295 + 1.65 * p.v, y: 337 - 0.79 * p.u };
}
export function local(p: Screen, lane: 0 | 1): P {
  return lane === 0
    ? pt((p.x - 55) / 1.36, (p.y - 199) / 0.99)
    : pt((337 - p.y) / 0.79, (p.x - 295) / 1.65);
}
function flock(lane: 0 | 1): Lamb[] {
  const pos =
    lane === 0
      ? [pt(108, -24), pt(127, -12), pt(104, 1)]
      : [pt(115, 24), pt(134, 11), pt(96, 12), pt(120, 1)];
  return pos.map((p, id) => ({
    id,
    p,
    dark: lane === 0 ? id === 1 : id % 2 === 0,
    home: false,
    trail: [p],
    east: true,
  }));
}
export function start(lane: 0 | 1 = 0): Meadow {
  return {
    lane,
    dog: pt(61, lane === 0 ? -49 : 62),
    sheep: flock(lane),
    visits: [],
    phase: 'field',
    note: lane === 0 ? 'start' : 'next',
    chosen: 0,
  };
}
const distance = (a: P, b: P) => Math.hypot(a.u - b.u, a.v - b.v);
function safe(p: P): P {
  return pt(
    limit(p.u, bounds.minU, bounds.maxU),
    limit(p.v, bounds.minV, bounds.maxV),
  );
}
export function centre(s: Meadow): P {
  const away = s.sheep.filter((a) => !a.home);
  if (!away.length) return pt(hedge + 33, gate(s.lane));
  return pt(
    away.reduce((n, a) => n + a.p.u, 0) / away.length,
    away.reduce((n, a) => n + a.p.v, 0) / away.length,
  );
}
function addTrail(previous: P[], p: P) {
  const last = previous.at(-1);
  if (last && distance(last, p) < 3) return previous;
  const trail =
    previous.length >= 180 ? previous.filter((_, i) => i % 2 === 0) : previous;
  return [...trail, p];
}
export function respond(s: Meadow, dog: P): Meadow {
  if (s.phase !== 'field' || s.sheep.every((a) => a.home)) return s;
  const c = centre(s),
    g = gate(s.lane),
    d = safe(dog);
  let moved = false,
    blocked = false,
    passed = false,
    retreated = false;
  const pressure = (p: P) => {
    const span = distance(p, d),
      strength = (11 * Math.max(0, 1 - span / 107)) / Math.max(span, 1);
    return pt((p.u - d.u) * strength, (p.v - d.v) * strength);
  };
  const active = s.sheep.filter((l) => !l.home);
  const impulses = active.map((l) => pressure(l.p));
  const flow = pt(
    impulses.reduce((n, f) => n + f.u, 0) / active.length,
    impulses.reduce((n, f) => n + f.v, 0) / active.length,
  );
  const sheep = s.sheep.map((l) => {
    if (l.home) return l;
    const own = pressure(l.p);
    let du = 0.48 * own.u + 0.52 * flow.u,
      dv = 0.48 * own.v + 0.52 * flow.v;
    // A quiet dog across the meadow leaves resting sheep at their grass.
    if (Math.hypot(flow.u, flow.v) + Math.hypot(own.u, own.v) > 0.05) {
      du += (c.u - l.p.u) * 0.12;
      dv += (c.v - l.p.v) * 0.12;
      for (const other of s.sheep) {
        if (other.id === l.id || other.home) continue;
        const space = distance(l.p, other.p),
          apart = (Math.max(0, 23 - space) * 0.35) / Math.max(1, space);
        du += (l.p.u - other.p.u) * apart;
        dv += (l.p.v - other.p.v) * apart;
      }
    }
    const speed = Math.hypot(du, dv),
      scale = speed > 8 ? 8 / speed : 1;
    let p = safe(pt(l.p.u + du * scale, l.p.v + dv * scale));
    const inside = Math.abs(p.v - g) <= gap - 7;
    if (p.u >= hedge - 7 && !inside) {
      p = { ...p, u: hedge - 7 };
      blocked = true;
    }
    const home = p.u >= hedge + 3 && inside;
    const approach = p;
    if (home) {
      p = pt(hedge + 25 + (l.id % 2) * 18, g - 23 + l.id * 14);
      passed = true;
    }
    moved ||= distance(p, l.p) > 0.5;
    retreated ||= p.u < l.p.u - 2.0;
    const before = screen(l.p, s.lane),
      after = screen(p, s.lane);
    return {
      ...l,
      p,
      home,
      trail: addTrail(home ? addTrail(l.trail, approach) : l.trail, p),
      east: Math.abs(after.x - before.x) > 0.45 ? after.x > before.x : l.east,
    };
  });
  const note: Note = sheep.every((l) => l.home)
    ? 'home'
    : passed
      ? 'passed'
      : blocked
        ? 'hedge'
        : retreated
          ? 'back'
          : moved
            ? 'near'
            : 'quiet';
  return { ...s, dog: d, sheep, note };
}
export function lead(s: Meadow, to: P): Meadow {
  const d = safe(to),
    startAt = s.dog,
    n = Math.max(1, Math.ceil(distance(startAt, d) / 15));
  let next = s;
  for (let i = 1; i <= n; i++)
    next = respond(
      next,
      pt(
        startAt.u + ((d.u - startAt.u) * i) / n,
        startAt.v + ((d.v - startAt.v) * i) / n,
      ),
    );
  return next;
}
export function followFinger(s: Meadow, to: P, remainder: number) {
  const begin = s.dog,
    end = safe(to),
    span = distance(begin, end);
  if (span < 0.001 || s.sheep.every((l) => l.home))
    return { field: s, remainder };
  let next = s;
  for (let travel = 12 - remainder; travel <= span; travel += 12) {
    next = respond(
      next,
      pt(
        begin.u + ((end.u - begin.u) * travel) / span,
        begin.v + ((end.v - begin.v) * travel) / span,
      ),
    );
  }
  return { field: { ...next, dog: end }, remainder: (remainder + span) % 12 };
}
export function flank(s: Meadow, side: Side): Meadow {
  if (s.phase !== 'field') return s;
  const c = centre(s);
  const offset =
    s.lane === 0
      ? ({
          left: pt(-40, 0),
          right: pt(40, 0),
          up: pt(0, -40),
          down: pt(0, 40),
        } as const)
      : ({
          left: pt(0, -40),
          right: pt(0, 40),
          up: pt(40, 0),
          down: pt(-40, 0),
        } as const);
  const a = offset[side];
  // Bram circles round the outside so this picture stays useful on a keyboard.
  return advance(advance(respond(s, pt(c.u + a.u, c.v + a.v))));
}
function advance(s: Meadow) {
  const c = centre(s),
    d = distance(c, s.dog);
  if (d < 1) return respond(s, s.dog);
  const step = Math.min(9, Math.max(0, d - 35));
  return respond(
    s,
    pt(
      s.dog.u + ((c.u - s.dog.u) * step) / d,
      s.dog.v + ((c.v - s.dog.v) * step) / d,
    ),
  );
}
export function walk(s: Meadow) {
  return advance(advance(advance(s)));
}
export function home(s: Meadow): Meadow {
  if (s.phase !== 'field' || !s.sheep.every((l) => l.home)) return s;
  const visits = [...s.visits, s.sheep];
  if (s.lane === 0) return { ...start(1), visits };
  return { ...s, phase: 'supper', visits, chosen: 1, note: 'supper' };
}
