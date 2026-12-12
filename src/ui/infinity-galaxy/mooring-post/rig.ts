import { holdingForce } from './line';
export type Point = { x: number; y: number };
export type Rig = { position: number; wraps: number; tail: number };
export type Trip = Rig & { round: number };
export const post = { x: 168, y: 245, r: 28, k: 0.7, pitch: 8 };
export const banks = [
    [4, 7],
    [7, 10],
  ] as const,
  turn = Math.PI * 2;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const boatX = (p: number) => 220 + 26 * p;
export const bow = (p: number): Point => ({ x: boatX(p) - 38, y: 190 });
export const cargoY = 185,
  shelfY = 132;
export const bank = (r: number) => banks[r === 1 ? 1 : 0];
export const atBank = (p: number, r: number) => {
  const [a, b] = bank(r);
  return p >= a && p <= b;
};
export const loadOf = (r: number) => (r ? 4 : 2);
export function incoming(p: number) {
  const b = bow(p),
    dx = b.x - post.x,
    dy = (b.y - post.y) / post.k;
  return Math.atan2(dy, dx) + Math.acos(post.r / Math.hypot(dx, dy));
}
export const onPost = (a: number, w: number): Point => ({
  x: post.x + post.r * Math.cos(a),
  y: post.y + post.pitch * w + post.k * post.r * Math.sin(a),
});
export function ends(g: Rig) {
  const a = incoming(g.position),
    b = a + turn * g.wraps,
    l = 76 + 60 * g.tail,
    knot = onPost(b, g.wraps);
  return {
    a,
    b,
    l,
    knot,
    entry: onPost(a, 0),
    tail: { x: knot.x - l * Math.sin(b), y: knot.y + post.k * l * Math.cos(b) },
  };
}
function signed(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
export function guide(g: Rig, p: Point, kind: 'tail' | 'wrap'): Rig {
  const angles = ends(g),
    dx = p.x - post.x;
  let w = g.wraps,
    length = angles.l;
  // The height changes with each turn. Invert that projection together with the true tangent.
  for (let i = 0; i < 12; i++) {
    const y = (p.y - post.y - post.pitch * w) / post.k,
      rho = Math.max(post.r, Math.hypot(dx, y));
    const a =
      Math.atan2(y, dx) - (kind === 'tail' ? Math.acos(post.r / rho) : 0);
    w = clamp(g.wraps + signed(a - angles.b) / turn, 0, 3);
    length = Math.sqrt(Math.max(0, rho * rho - post.r * post.r));
  }
  return {
    ...g,
    wraps: w,
    tail: kind === 'tail' ? clamp((length - 76) / 60, 0, 1) : g.tail,
  };
}
export function moveBoat(g: Rig, dx: number, r: number) {
  const load = loadOf(r);
  const ratio =
    dx < 0 ? 1 : Math.max(0, 1 - holdingForce(g.wraps, g.tail) / load);
  return { ...g, position: clamp(g.position + (dx / 26) * ratio, 0, 12) };
}
export function winding(g: Rig) {
  const a = incoming(g.position),
    n = Math.max(1, Math.ceil(g.wraps * 80));
  return Array.from({ length: n + 1 }, (_, i) => {
    const w = (g.wraps * i) / n,
      angle = a + w * turn;
    return { ...onPost(angle, w), angle, front: Math.sin(angle) >= 0 };
  });
}
export function clue(trip: Trip): 'boat' | 'wrap' | 'tail' | 'dock' {
  if (!atBank(trip.position, trip.round)) return 'boat';
  const load = loadOf(trip.round);
  if (holdingForce(trip.wraps, trip.tail) >= load) return 'dock';
  return holdingForce(trip.wraps, 1) < load ? 'wrap' : 'tail';
}
