export type Page = 0 | 1;
export type P = { x: number; y: number };
export type Shoot = P & { tilt: number; light: number };
export type Flower = 'poppy' | 'gold';
export type Plant = { page: Page; nodes: Shoot[]; flower: Flower };
export type Garden = {
  page: Page;
  phase: 'grow' | 'bud' | 'window';
  sun: number;
  nodes: Shoot[];
  flower: Flower;
  plants: Plant[];
  selected: Page;
  note:
    | 'first'
    | 'aim'
    | 'leaf'
    | 'shelf'
    | 'edge'
    | 'undo'
    | 'seed'
    | 'bud'
    | 'flower'
    | 'second'
    | 'window';
};
export const beds = [
  {
    root: 365,
    hoop: { x: 211, y: 115 },
    shelf: { left: 318, right: 568, top: 193, bottom: 208 },
  },
  {
    root: 234,
    hoop: { x: 391, y: 122 },
    shelf: { left: 32, right: 269, top: 204, bottom: 220 },
  },
] as const;
export const hoopRadius = 32;
export const rail = { left: 68, right: 532, y: 38 };
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export function start(page: Page = 0): Garden {
  const x = beds[page].root;
  return {
    page,
    phase: 'grow',
    sun: x,
    nodes: [{ x, y: 303, tilt: 0, light: x }],
    flower: page === 0 ? 'poppy' : 'gold',
    plants: [],
    selected: 0,
    note: page === 0 ? 'first' : 'second',
  };
}
export function tip(s: Pick<Garden, 'nodes'>): Shoot {
  const last = s.nodes.at(-1);
  if (!last) throw new Error('A growing plant needs its root.');
  return last;
}
export function aim(s: Garden, x: number): Garden {
  return s.phase === 'grow' && Number.isFinite(x)
    ? { ...s, sun: clamp(x, rail.left, rail.right), note: 'aim' }
    : s;
}
export function growToward(from: Shoot, light: number): Shoot {
  const desired = clamp(
    1.28 * Math.atan2(light - from.x, Math.max(28, from.y - rail.y)),
    -1.11,
    1.11,
  );
  const tilt = from.tilt + clamp(desired - from.tilt, -0.35, 0.35);
  return {
    x: from.x + 32 * Math.sin(tilt),
    y: from.y - 32 * Math.cos(tilt),
    tilt,
    light,
  };
}
const mix = (a: P, b: P, t: number): P => ({
  x: a.x + t * (b.x - a.x),
  y: a.y + t * (b.y - a.y),
});
export function ringHit(a: P, b: P, center: P) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    px = a.x - center.x,
    py = a.y - center.y;
  const aa = dx * dx + dy * dy,
    c = px * px + py * py - hoopRadius ** 2;
  if (c <= 0) return 0;
  const bb = 2 * (px * dx + py * dy),
    disc = bb * bb - 4 * aa * c;
  if (aa === 0 || disc < 0) return Infinity;
  const t = (-bb - Math.sqrt(disc)) / (2 * aa);
  return t >= 0 && t <= 1 ? t : Infinity;
}
export function shelfHit(page: Page, a: P, b: P) {
  const s = beds[page].shelf;
  let lo = 0,
    hi = 1;
  for (const [from, to, min, max] of [
    [a.x, b.x, s.left - 3, s.right + 3],
    [a.y, b.y, s.top - 3, s.bottom + 3],
  ] as const) {
    const delta = to - from;
    if (Math.abs(delta) < 1e-8) {
      if (from < min || from > max) return Infinity;
      continue;
    }
    const u = (min - from) / delta,
      v = (max - from) / delta;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
    if (lo > hi) return Infinity;
  }
  return lo;
}
export function grow(s: Garden): Garden {
  if (s.phase !== 'grow') return s;
  const from = tip(s),
    to = growToward(from, s.sun),
    shelf = shelfHit(s.page, from, to),
    ring = ringHit(from, to, beds[s.page].hoop);
  const edge = to.y < 58 ? (58 - from.y) / (to.y - from.y) : Infinity;
  const t = Math.max(0, Math.min(1, shelf, ring, edge));
  const node = { ...to, ...mix(from, to, t) },
    nodes = t < 0.02 ? s.nodes : [...s.nodes, node];
  if (ring <= 1 && ring <= shelf && ring <= edge)
    return { ...s, phase: 'bud', nodes, note: 'bud' };
  return {
    ...s,
    nodes,
    note: shelf <= 1 ? 'shelf' : edge <= 1 ? 'edge' : 'leaf',
  };
}
export function undo(s: Garden): Garden {
  if (s.phase === 'window') return s;
  return {
    ...s,
    nodes: s.nodes.length > 1 ? s.nodes.slice(0, -1) : s.nodes,
    phase: 'grow',
    note: s.nodes.length > 1 ? 'undo' : 'seed',
  };
}
export function bloom(s: Garden, flower: Flower): Garden {
  return s.phase === 'bud' ? { ...s, flower, note: 'flower' } : s;
}
export function keep(s: Garden): Garden {
  if (s.phase !== 'bud') return s;
  const plants = [
    ...s.plants,
    { page: s.page, nodes: s.nodes, flower: s.flower },
  ];
  if (s.page === 0) return { ...start(1), plants };
  return { ...s, phase: 'window', plants, selected: 1, note: 'window' };
}
