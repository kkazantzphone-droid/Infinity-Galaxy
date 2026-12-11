export type Foot = 0 | 1;
export type Place = 0 | 1;
export type Point = { x: number; y: number };
export type Feet = [Point, Point];
export type Print = { foot: Foot; from: Point; to: Point };
export type Trail = { place: Place; prints: Print[] };
export type Walk = {
  place: Place;
  feet: Feet;
  balance: number;
  raised: { foot: Foot; at: Point } | null;
  prints: Print[];
  kept: Trail[];
  notice:
    | 'lean'
    | 'light'
    | 'heavy'
    | 'choose'
    | 'grass'
    | 'far'
    | 'home'
    | 'landed'
    | 'arrived';
};
export const feet: Foot[] = [0, 1];
export const other = (foot: Foot): Foot => (foot === 0 ? 1 : 0);
export function picturedCan(s: Walk, foot: Foot): Point {
  return s.raised?.foot === foot
    ? { x: s.raised.at.x, y: s.raised.at.y - 9 }
    : s.feet[foot];
}
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const limit = 47;
export const steps = 5;
export const initialFeet = (): Feet => [
  { x: 31, y: 148 },
  { x: 62, y: 146 },
];
export const begin = (place: Place = 0, kept: Trail[] = []): Walk => ({
  place,
  kept,
  feet: initialFeet(),
  balance: 0.5,
  raised: null,
  prints: [],
  notice: 'lean',
});
export function stones(place: Place, step: number): Feet {
  const x = 89 + 32 * step;
  return [
    { x: x + (place === 1 ? 4 : 0), y: 135 + (step % 2) * 2 },
    { x: x + (place === 1 ? 0 : 6), y: 157 - (step % 2) * 2 },
  ];
}
export const finished = (s: Walk) => s.prints.length === steps;
export const leading = (s: Walk): Foot => (s.feet[0].x > s.feet[1].x ? 0 : 1);
export function centre(s: Walk): Point {
  const [a, b] = s.feet,
    t = s.balance;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
export function loads(s: Walk): [number, number] {
  if (s.raised) return s.raised.foot === 0 ? [0, 1] : [1, 0];
  const [a, b] = s.feet,
    c = centre(s);
  const moment =
    ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) /
    Math.max(0.001, distance(a, b) ** 2);
  return [1 - moment, moment];
}
export function shift(s: Walk, value: number): Walk {
  if (s.raised || finished(s) || s.kept.length === 2) return s;
  const balance = clamp(value, 0, 1);
  return {
    ...s,
    balance,
    notice: Math.min(balance, 1 - balance) < 0.15 ? 'light' : 'lean',
  };
}
export function pickUp(s: Walk, foot: Foot): Walk {
  if (s.raised || finished(s) || s.kept.length === 2) return s;
  const support = other(foot),
    ground = s.feet[support];
  // The weight projection must fit inside the footprint of the can that stays down.
  if (distance(centre(s), ground) > 6) return { ...s, notice: 'heavy' };
  return {
    ...s,
    balance: support,
    raised: { foot, at: { ...s.feet[foot] } },
    notice: 'choose',
  };
}
export function reach(s: Walk, at: Point): Walk {
  if (!s.raised) return s;
  const origin = s.feet[other(s.raised.foot)],
    span = distance(origin, at),
    ratio = Math.min(1, limit / Math.max(0.001, span));
  return {
    ...s,
    raised: {
      ...s.raised,
      at: {
        x: origin.x + (at.x - origin.x) * ratio,
        y: origin.y + (at.y - origin.y) * ratio,
      },
    },
  };
}
export function setDown(s: Walk, target: Point): Walk {
  if (!s.raised) return s;
  const foot = s.raised.foot,
    old = s.feet[foot],
    planted = s.feet[other(foot)];
  if (distance(old, target) < 9) return { ...s, raised: null, notice: 'home' };
  const stone = stones(s.place, s.prints.length).find(
    (p) => distance(p, target) <= 12,
  );
  if (!stone) return { ...s, notice: 'grass' };
  if (distance(planted, stone) > limit) return { ...s, notice: 'far' };
  const positions: Feet = [...s.feet];
  positions[foot] = stone;
  const prints = [...s.prints, { foot, from: old, to: stone }];
  return {
    ...s,
    feet: positions,
    raised: null,
    balance: 0.5,
    prints,
    notice: prints.length === steps ? 'arrived' : 'landed',
  };
}
export function undo(s: Walk): Walk {
  if (s.raised) return { ...s, raised: null, notice: 'home' };
  const last = s.prints.at(-1);
  if (!last || s.kept.length === 2) return s;
  const positions: Feet = [...s.feet];
  positions[last.foot] = last.from;
  return {
    ...s,
    feet: positions,
    prints: s.prints.slice(0, -1),
    balance: other(last.foot),
    notice: 'home',
  };
}
export function keep(s: Walk): Walk {
  if (!finished(s) || s.kept.length === 2) return s;
  const kept = [
    ...s.kept,
    {
      place: s.place,
      prints: s.prints.map((p) => ({
        ...p,
        from: { ...p.from },
        to: { ...p.to },
      })),
    },
  ];
  return s.place === 0 ? begin(1, kept) : { ...s, kept };
}
export function replay(trail: Trail, count: number): Walk {
  let s = begin(trail.place);
  for (const p of trail.prints.slice(0, count))
    s = setDown(pickUp(shift(s, other(p.foot)), p.foot), p.to);
  return s;
}
