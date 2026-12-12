export type Animal = 'butterfly' | 'turtle';
export type Face = 'front' | 'back';
export type Ink = 'berry' | 'gold' | 'teal';
export type Point = { x: number; y: number };
export type Span = { from: number; to: number; face: Face };
export type Pass = Span & { startTip: Point; pull: number };
export type Card = {
  animal: Animal;
  ink: Ink;
  face: Face;
  route: number[];
  tip: Point;
  pending: Pass | null;
};
export const CX = 340,
  CY = 199,
  RIM = 165,
  DEPTH = 8,
  SLACK = 46,
  LEADER = 19,
  MIN = 4;
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export const ports: Record<Animal, Point[]> = {
  butterfly: [
    { x: -106, y: -34 },
    { x: -56, y: -65 },
    { x: 52, y: -65 },
    { x: 106, y: -31 },
    { x: 85, y: 47 },
    { x: 4, y: 57 },
    { x: -78, y: 46 },
  ],
  turtle: [
    { x: -112, y: 24 },
    { x: -91, y: -28 },
    { x: -39, y: -57 },
    { x: 23, y: -52 },
    { x: 67, y: -14 },
    { x: 49, y: 37 },
    { x: -32, y: 43 },
  ],
};
export const other = (f: Face): Face => (f === 'front' ? 'back' : 'front');
export const inkFace = (n: number): Face => (n % 2 === 0 ? 'front' : 'back');
export const angleFor = (f: Face) => (f === 'front' ? 0 : Math.PI);
export const depthFor = (f: Face) => (f === 'front' ? DEPTH / 2 : -DEPTH / 2);
export const project = (pt: Point, theta: number, z: number): Point => ({
  x: CX + pt.x * Math.cos(theta) + z * Math.sin(theta),
  y: CY + pt.y,
});
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function hole(a: Animal, i: number) {
  const p = ports[a][i];
  if (!p) throw new RangeError('Outside the card');
  return p;
}
export function fresh(a: Animal): Card {
  const h = hole(a, 0);
  return {
    animal: a,
    ink: a === 'butterfly' ? 'berry' : 'gold',
    face: 'front',
    route: [0],
    tip: { x: h.x - 31, y: h.y + 41 },
    pending: null,
  };
}
export const last = (c: Card) => c.route.at(-1) ?? 0;
export const activeFace = (c: Card) =>
  c.pending ? other(c.pending.face) : inkFace(c.route.length - 1);
export const phase = (c: Card) =>
  c.face !== activeFace(c) ? 'turn' : c.pending ? 'pull' : 'thread';
export const available = (c: Card, i: number) =>
  i >= 0 && i < ports[c.animal].length && !c.route.includes(i);
export const nextHole = (c: Card, start = 0) => {
  for (let j = 0; j < 7; j++) {
    const i = (start + j + 7) % 7;
    if (available(c, i)) return i;
  }
  return -1;
};
export const ready = (c: Card) => !c.pending && c.route.length > MIN;
export function spans(c: Card): Span[] {
  return c.route
    .slice(1)
    .map((to, i) => ({ from: c.route[i] ?? 0, to, face: inkFace(i) }));
}
export function carryTip(c: Card, p: Point): Card {
  return { ...c, tip: { x: clamp(p.x, -203, 204), y: clamp(p.y, -158, 160) } };
}
export function nearHole(c: Card, p: Point, radius = 26) {
  let best = -1,
    dist = radius;
  for (const [i, h] of ports[c.animal].entries()) {
    const d = distance(h, p);
    if (d <= dist) {
      dist = d;
      best = i;
    }
  }
  return best;
}
export function emerge(c: Card, p: Pass) {
  const h = hole(c.animal, p.to),
    axis = h.x > 55 ? -1 : 1;
  return { x: h.x + axis * LEADER, y: h.y };
}
export function insert(c: Card, to: number): Card {
  if (phase(c) !== 'thread' || !available(c, to)) return c;
  const pass = { from: last(c), to, face: c.face, startTip: c.tip, pull: 0 };
  return { ...c, pending: pass, tip: emerge(c, pass) };
}
export function turn(c: Card): Card {
  return { ...c, face: other(c.face) };
}
export function pull(c: Card, point: Point, commit = true): Card {
  if (!c.pending || phase(c) !== 'pull') return c;
  const h = hole(c.animal, c.pending.to),
    dx = point.x - h.x,
    dy = point.y - h.y,
    d = Math.hypot(dx, dy),
    extension = clamp(d - LEADER, 0, SLACK),
    len = LEADER + extension;
  const norm = d ? { x: dx / d, y: dy / d } : { x: 1, y: 0 };
  const tip = { x: h.x + norm.x * len, y: h.y + norm.y * len };
  if (commit && extension >= SLACK - 0.05)
    return { ...c, route: [...c.route, c.pending.to], pending: null, tip };
  return { ...c, tip, pending: { ...c.pending, pull: extension } };
}
export function snug(c: Card) {
  if (!c.pending) return c;
  const h = hole(c.animal, c.pending.to),
    s = emerge(c, c.pending);
  return pull(c, {
    x: h.x + ((s.x - h.x) * (LEADER + SLACK + 1)) / LEADER,
    y: h.y,
  });
}
export function unlace(c: Card): Card {
  if (c.pending)
    return {
      ...c,
      tip: c.pending.startTip,
      face: c.pending.face,
      pending: null,
    };
  if (c.route.length < 2) return c;
  const rest = c.route.slice(0, -1),
    h = hole(c.animal, rest.at(-1) ?? 0);
  return {
    ...c,
    route: rest,
    face: inkFace(rest.length - 1),
    tip: { x: h.x + 20, y: h.y + 25 },
  };
}
export function turnAngle(f: Face, dx: number) {
  return Math.acos(clamp((f === 'front' ? 1 : -1) + dx / RIM, -1, 1));
}
export function cordLength(d: number, h: number) {
  return h < 0.00001
    ? d
    : 0.5 * Math.hypot(d, 2 * h) +
        ((d * d) / (4 * h)) * Math.asinh((2 * h) / d);
}
// The bowed segment holds exactly the material still to be pulled through the hole.
export function bowed(a: Point, b: Point, extra: number) {
  const d = distance(a, b);
  if (d < 0.001) return { x: a.x, y: a.y };
  let lo = 0,
    hi = d + extra;
  for (let i = 0; i < 30 && extra > 0; i++) {
    const m = (lo + hi) / 2;
    if (cordLength(d, m) < d + extra) lo = m;
    else hi = m;
  }
  const sag = extra > 0 ? (lo + hi) / 2 : 0,
    dx = b.x - a.x,
    dy = b.y - a.y,
    sign = dx < 0 ? -1 : 1;
  return {
    x: (a.x + b.x) / 2 - ((sign * dy) / d) * sag,
    y: (a.y + b.y) / 2 + ((sign * dx) / d) * sag,
  };
}
export function cordPath(a: Point, b: Point, slack = 0) {
  const cp = bowed(a, b, slack);
  return (
    'M' + a.x + ' ' + a.y + 'Q' + cp.x + ' ' + cp.y + ' ' + b.x + ' ' + b.y
  );
}
