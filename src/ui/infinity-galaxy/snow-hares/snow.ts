export type Spot = { x: number; y: number };
export type Garden = 0 | 1;
export type Ears = 'twigs' | 'leaves';
export type Direction = 'left' | 'right' | 'up' | 'down';
export type Patch = Spot & {
  id: number;
  volume: number;
  fleck: 'seed' | 'petal' | null;
};
export type Mark = Spot & { r: number };
export type Hare = {
  garden: Garden;
  ears: Ears;
  snow: number;
  trail: Mark[];
  harvest: number[];
  turn: number;
};
export type Snow = {
  garden: Garden;
  phase: 'roll' | 'ears' | 'party';
  p: Spot;
  snow: number;
  harvest: number[];
  turn: number;
  trail: Mark[];
  ears: Ears;
  hares: Hare[];
  chosen: Garden;
  note:
    'start' | 'fresh' | 'bare' | 'small' | 'scarf' | 'ears' | 'next' | 'party';
};
export const joins = [
  { x: 118, y: 263 },
  { x: 502, y: 253 },
] as const;
export const seedRadius = 19;
export const radius = (snow: number) => Math.cbrt(seedRadius ** 3 + snow);
export const footprint = (ballRadius: number) => ballRadius * 0.68 + 4;
export const collar = (g: Garden) => (g === 0 ? 30 : 34);
const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export function plot(garden: Garden): Patch[] {
  const arr: Patch[] = [];
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 18; col++) {
      const id = row * 18 + col,
        x = 42 + col * 30 + ((row * 11 + col * 5 + garden * 4) % 11) - 5,
        y = 103 + row * 30 + ((col * 3 + row * 7 + garden * 8) % 13) - 6;
      if (dist({ x, y }, joins[garden]) < 65) continue;
      const volume = 1200 + ((row * 5 + col * 7 + garden) % 6) * 330;
      arr.push({
        id,
        x,
        y,
        volume,
        fleck: id % 13 === 1 ? 'petal' : id % 9 === 3 ? 'seed' : null,
      });
    }
  return arr;
}
const plots = [plot(0), plot(1)] as const;
export const powder = (garden: Garden) => plots[garden];
export function start(garden: Garden = 0): Snow {
  const p = garden === 0 ? { x: 145, y: 238 } : { x: 475, y: 232 };
  return {
    garden,
    phase: 'roll',
    p,
    snow: 0,
    harvest: [],
    turn: 0,
    trail: [{ ...p, r: seedRadius }],
    ears: 'twigs',
    hares: [],
    chosen: 0,
    note: garden === 0 ? 'start' : 'next',
  };
}
function contact(a: Spot, b: Spot, site: Patch, r: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    px = a.x - site.x,
    py = a.y - site.y;
  const c = px * px + py * py - r * r;
  if (c <= 1e-7) return 0;
  const aa = dx * dx + dy * dy;
  if (aa === 0) return Infinity;
  const bb = px * dx + py * dy;
  if (bb >= 0) return Infinity;
  const disc = bb * bb - aa * c;
  if (disc < 0) return Infinity;
  const t = (-bb - Math.sqrt(disc)) / aa;
  return t >= 0 && t <= 1 ? t : Infinity;
}
function addMark(trail: Mark[], p: Spot, r: number) {
  const a = trail.at(-1),
    b = trail.at(-2);
  if (a && dist(a, p) < 0.01 && Math.abs(a.r - r) < 0.01) return;
  if (a && b && b.r === a.r && a.r === r) {
    const u = { x: a.x - b.x, y: a.y - b.y },
      v = { x: p.x - a.x, y: p.y - a.y };
    if (Math.abs(u.x * v.y - u.y * v.x) < 0.001 && u.x * v.x + u.y * v.y >= 0)
      trail.pop();
  }
  if (trail.length >= 420)
    trail.splice(1, 418, ...trail.slice(1, 419).filter((_, i) => i % 2 === 0));
  trail.push({ ...p, r });
}
export function roll(s: Snow, to: Spot): Snow {
  if (s.phase !== 'roll' || !Number.isFinite(to.x) || !Number.isFinite(to.y))
    return s;
  const target = { x: clamp(to.x, 29, 571), y: clamp(to.y, 87, 340) };
  if (dist(s.p, target) < 0.001) return s;
  // Each disk of powder joins the rolling surface at its first geometric contact.
  // Re-evaluate the remaining path after a pickup because the ball is now wider.
  const taken = new Set(s.harvest),
    particles = powder(s.garden),
    trail = s.trail.slice();
  let snow = s.snow,
    p = s.p,
    turn = s.turn;
  function travel(b: Spot) {
    const r = radius(snow);
    turn += (b.x - p.x - 0.55 * (b.y - p.y)) / r;
    p = b;
    addMark(trail, p, r);
  }
  for (;;) {
    let earliest = Infinity,
      hit: Patch | undefined;
    for (const site of particles) {
      if (taken.has(site.id)) continue;
      const t = contact(p, target, site, footprint(radius(snow)));
      if (t < earliest) {
        earliest = t;
        hit = site;
      }
    }
    if (!hit) break;
    travel({
      x: p.x + (target.x - p.x) * earliest,
      y: p.y + (target.y - p.y) * earliest,
    });
    taken.add(hit.id);
    snow += hit.volume;
    addMark(trail, p, radius(snow));
  }
  travel(target);
  return {
    ...s,
    p: target,
    snow,
    turn,
    harvest: [...taken],
    trail,
    note: snow > s.snow ? 'fresh' : 'bare',
  };
}
export function nudge(s: Snow, d: Direction) {
  const delta = {
    left: [-39, 0],
    right: [39, 0],
    up: [0, -39],
    down: [0, 39],
  } as const;
  return roll(s, { x: s.p.x + delta[d][0], y: s.p.y + delta[d][1] });
}
export function scarf(s: Snow): Snow {
  if (s.phase !== 'roll') return s;
  const at = roll(s, joins[s.garden]);
  if (radius(at.snow) < collar(at.garden)) return { ...at, note: 'small' };
  return { ...at, phase: 'ears', note: 'scarf' };
}
export function style(s: Snow, ears: Ears): Snow {
  return s.phase === 'ears' ? { ...s, ears, note: 'ears' } : s;
}
export function keep(s: Snow): Snow {
  if (s.phase !== 'ears') return s;
  const hare: Hare = {
    garden: s.garden,
    snow: s.snow,
    harvest: s.harvest,
    trail: s.trail,
    ears: s.ears,
    turn: s.turn,
  };
  const hares = [...s.hares, hare];
  return s.garden === 0
    ? { ...start(1), hares }
    : { ...s, hares, phase: 'party', chosen: 1, note: 'party' };
}
