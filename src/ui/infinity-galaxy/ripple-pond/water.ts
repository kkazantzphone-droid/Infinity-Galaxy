export type Point = { x: number; y: number };
export const frogs = ['teal', 'gold'] as const;
export type Frog = (typeof frogs)[number];
export type Pads = Record<Frog, Point>;
export const pools = {
  bells: { x: 350, y: 164 },
  lanterns: { x: 350, y: 280 },
};
export type Pool = keyof typeof pools;
export const originalPads: Pads = {
  teal: { x: 260, y: 222 },
  gold: { x: 443, y: 222 },
};
export const initialAim = { x: 224, y: 258 };
export const waveEnd = 264;
export const stops = [64, 132, 200, waveEnd];
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export const aimAt = (p: Point) => ({
  x: clamp(p.x, 128, 544),
  y: clamp(p.y, 96, 318),
});
function wake(p: Point, o: Point, r: number): Point {
  const d = distance(p, o);
  if (d < 1 || d >= 230 || r <= d) return p;
  const u = clamp((r - d) / 34, 0, 1),
    pushed = 80 * (1 - d / 230) ** 1.6 * u * u * (3 - 2 * u);
  return {
    x: clamp(p.x + ((p.x - o.x) / d) * pushed, 150, 532),
    y: clamp(p.y + ((p.y - o.y) / d) * pushed, 121, 304),
  };
}
function positions(pads: Pads, origin: Point, r: number): Pads {
  return { teal: wake(pads.teal, origin, r), gold: wake(pads.gold, origin, r) };
}
export type Drop = { from: Pads; origin: Point; contact: number };
export function drop(from: Pads, origin: Point): Drop {
  // Stop the two floating discs at their first contact, including when a
  // nearer wave front would otherwise carry one through the stationary one.
  let contact = waveEnd;
  for (let r = 1; r <= waveEnd; r += 1) {
    const p = positions(from, origin, r);
    if (distance(p.teal, p.gold) < 55 - 1e-6) {
      let a = r - 1,
        b = r;
      for (let i = 0; i < 14; i++) {
        const m = (a + b) / 2,
          q = positions(from, origin, m);
        if (distance(q.teal, q.gold) < 55) b = m;
        else a = m;
      }
      contact = a;
      break;
    }
  }
  return { from, origin, contact };
}
export const atRadius = (w: Drop, r: number) =>
  positions(w.from, w.origin, clamp(r, 0, w.contact));
export function meeting(p: Pads): Pool | null {
  if (distance(p.teal, p.gold) > 80) return null;
  const fits = (q: Point, c: Point) =>
    ((q.x - c.x) / 100) ** 2 + ((q.y - c.y) / 42) ** 2 <= 1;
  for (const name of ['bells', 'lanterns'] as const)
    if (frogs.every((id) => fits(p[id], pools[name]))) return name;
  return null;
}
export type Pond = {
  phase: 'aim' | 'wave' | 'ready' | 'concert';
  aim: Point;
  pads: Pads;
  pulse: Drop | null;
  radius: number;
  pool: Pool | null;
  used: number;
  wider: boolean;
};
export const opening: Pond = {
  phase: 'aim',
  aim: initialAim,
  pads: originalPads,
  pulse: null,
  radius: 0,
  pool: null,
  used: 0,
  wider: false,
};
export type Action =
  | { type: 'aim'; p: Point }
  | { type: 'radius'; r: number }
  | { type: 'drop' | 'sing' | 'replay' };
export function ripple(s: Pond, a: Action): Pond {
  switch (a.type) {
    case 'replay':
      return opening;
    case 'aim':
      return s.phase === 'aim' ? { ...s, aim: aimAt(a.p) } : s;
    case 'drop':
      return s.phase === 'aim'
        ? {
            ...s,
            phase: 'wave',
            pulse: drop(s.pads, s.aim),
            radius: 0,
            used: s.used + 1,
          }
        : s;
    case 'radius': {
      if (s.phase !== 'wave' || !s.pulse) return s;
      const radius = clamp(a.r, s.radius, waveEnd),
        pads = atRadius(s.pulse, radius);
      if (radius < waveEnd) return { ...s, radius, pads };
      const pool = meeting(pads),
        previous = s.pulse.from;
      return {
        ...s,
        phase: pool ? 'ready' : 'aim',
        radius,
        pads,
        pool,
        wider:
          distance(pads.teal, pads.gold) >
          distance(previous.teal, previous.gold) + 2,
      };
    }
    case 'sing':
      return s.phase === 'ready' ? { ...s, phase: 'concert' } : s;
  }
}
