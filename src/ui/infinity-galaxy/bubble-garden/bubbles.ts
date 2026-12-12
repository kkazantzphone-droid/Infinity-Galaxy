export type Seat = 'small' | 'large';
export type Seed = 'sun' | 'drop' | 'leaf';
export type Tool = 'hand' | 'feather';
export type Phase =
  'garden' | 'glide' | 'bounce' | 'seed' | 'ready' | 'rising' | 'canopy';
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Bubble extends Point {
  readonly id: number;
  readonly volume: number;
  readonly seat: Seat | null;
  readonly seed: Seed | null;
}
export const seeds = ['sun', 'drop', 'leaf'] as const;
export const cradles: Record<Seat, Point> = {
  small: { x: 150, y: 320 },
  large: { x: 465, y: 320 },
};
export const radius = (v: number) => 16 * Math.cbrt(v);
const limit = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export function atCradle(s: Seat, v: number): Point {
  return { x: cradles[s].x, y: cradles[s].y - 0.72 * radius(v) };
}
export function fits(s: Seat, v: number) {
  return s === 'small' ? v >= 3 && v <= 4 : v >= 6 && v <= 7;
}
const loose = (id: number, volume: number, x: number, y: number): Bubble => ({
  id,
  volume,
  x,
  y,
  seat: null,
  seed: null,
});
type Note =
  | 'start'
  | 'split'
  | 'joined'
  | 'choose'
  | 'tooSmall'
  | 'missed'
  | 'wrong'
  | 'occupied'
  | 'planted'
  | 'move';
type Flight = {
  kind: 'join' | 'cradle';
  id: number;
  from: Point;
  to: Point;
  back: Point;
  seat?: Seat;
  other?: number;
};
export interface Garden {
  readonly bubbles: readonly Bubble[];
  readonly selected: number;
  readonly nextId: number;
  readonly phase: Phase;
  readonly tool: Tool;
  readonly note: Note;
  readonly flight: Flight | null;
  readonly planting: Seat | null;
  readonly order: readonly Seat[];
  readonly rise: number;
}
export const fresh: Garden = {
  bubbles: [
    loose(0, 8, 298, 144),
    loose(1, 1, 170, 220),
    loose(2, 1, 428, 210),
  ],
  selected: 0,
  nextId: 3,
  tool: 'feather',
  phase: 'garden',
  note: 'start',
  flight: null,
  planting: null,
  order: [],
  rise: 0,
};
export const selected = (g: Garden) =>
  g.bubbles.find((b) => b.id === g.selected);
export function inside(p: Point, b: Bubble, margin = 0) {
  return Math.hypot(p.x - b.x, p.y - b.y) <= radius(b.volume) + margin;
}
function bounded(p: Point, v: number): Point {
  const r = radius(v);
  return { x: limit(p.x, 75 + r, 575 - r), y: limit(p.y, 55 + r, 347 - r) };
}
function replace(g: Garden, b: Bubble) {
  return g.bubbles.map((p) => (p.id === b.id ? b : p));
}
function looseBubbles(g: Garden) {
  return g.bubbles.filter((b) => !b.seat);
}
export function select(g: Garden, id?: number): Garden {
  if (g.phase !== 'garden') return g;
  const all = looseBubbles(g),
    current = all.findIndex((b) => b.id === g.selected),
    choice =
      id === undefined
        ? all[(current + 1) % all.length]
        : all.find((b) => b.id === id);
  return choice ? { ...g, selected: choice.id } : g;
}
function intersections(a: Point, b: Point, o: Point, r: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    px = a.x - o.x,
    py = a.y - o.y,
    aa = dx * dx + dy * dy;
  if (!aa) return [];
  const bb = 2 * (px * dx + py * dy),
    cc = px * px + py * py - r * r,
    d = bb * bb - 4 * aa * cc;
  if (d < 0) return [];
  return [
    (-bb - Math.sqrt(d)) / (2 * aa),
    (-bb + Math.sqrt(d)) / (2 * aa),
  ].filter((t) => t >= 0 && t <= 1);
}
const between = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
export function crosses(stroke: readonly Point[], b: Bubble) {
  let prev = stroke[0];
  if (!prev) return false;
  const r = radius(b.volume),
    edge: Point[] = [];
  let near = false;
  for (const p of stroke.slice(1)) {
    const dx = p.x - prev.x,
      dy = p.y - prev.y,
      l = dx * dx + dy * dy;
    if (l) {
      const nearest = between(
        prev,
        p,
        limit(((b.x - prev.x) * dx + (b.y - prev.y) * dy) / l, 0, 1),
      );
      if (Math.hypot(nearest.x - b.x, nearest.y - b.y) <= r * 0.58) near = true;
    }
    for (const t of intersections(prev, p, b, r))
      edge.push(between(prev, p, t));
    prev = p;
  }
  return (
    near &&
    edge.some((p, i) =>
      edge
        .slice(i + 1)
        .some((q) => Math.hypot(q.x - p.x, q.y - p.y) > r * 1.48),
    )
  );
}
function halves(g: Garden, b: Bubble) {
  const v = Math.floor(b.volume / 2),
    w = b.volume - v,
    rv = radius(v),
    rw = radius(w),
    dist = rv + rw + 9,
    others = g.bubbles.filter((q) => q.id !== b.id);
  // Try the horizontal separation first, then turn the split to avoid a neighbour or the garden edge.
  for (const offset of [0, 36, 72, 108])
    for (const a of [
      0,
      Math.PI / 2,
      Math.PI / 4,
      -Math.PI / 4,
      Math.PI,
      -Math.PI / 2,
    ]) {
      const cx = b.x + offset * Math.sin(a),
        cy = b.y - offset * Math.cos(a);
      const p = bounded(
          {
            x: cx - ((dist * w) / b.volume) * Math.cos(a),
            y: cy - ((dist * w) / b.volume) * Math.sin(a),
          },
          v,
        ),
        q = bounded(
          {
            x: cx + ((dist * v) / b.volume) * Math.cos(a),
            y: cy + ((dist * v) / b.volume) * Math.sin(a),
          },
          w,
        );
      if (
        Math.hypot(p.x - q.x, p.y - q.y) < rv + rw + 3 ||
        others.some((o) => inside(p, o, rv + 3) || inside(q, o, rw + 3))
      )
        continue;
      return [loose(b.id, v, p.x, p.y), loose(g.nextId, w, q.x, q.y)];
    }
  return null;
}
export function cut(g: Garden, stroke: readonly Point[]): Garden {
  if (g.phase !== 'garden') return g;
  const bubble = looseBubbles(g).find((b) => crosses(stroke, b));
  if (!bubble || bubble.volume < 2)
    return { ...g, note: bubble ? 'tooSmall' : 'missed' };
  const parts = halves(g, bubble);
  return parts
    ? {
        ...g,
        bubbles: g.bubbles.flatMap((b) => (b.id === bubble.id ? parts : [b])),
        selected: bubble.id,
        nextId: g.nextId + 1,
        tool: 'hand',
        note: 'split',
      }
    : { ...g, note: 'move' };
}
function contact(g: Garden, b: Bubble, to: Point) {
  let hit: { other: Bubble; p: Point; t: number } | null = null;
  for (const o of looseBubbles(g)) {
    if (o.id === b.id) continue;
    const r = radius(b.volume) + radius(o.volume) - 0.4;
    const t =
      Math.hypot(b.x - o.x, b.y - o.y) <= r ? 0 : intersections(b, to, o, r)[0];
    if (t !== undefined && (!hit || t < hit.t))
      hit = { other: o, p: between(b, to, t), t };
  }
  return hit;
}
function join(g: Garden, b: Bubble, o: Bubble, at: Point): Garden {
  const volume = b.volume + o.volume,
    p = bounded(
      {
        x: (at.x * b.volume + o.x * o.volume) / volume,
        y: (at.y * b.volume + o.y * o.volume) / volume,
      },
      volume,
    );
  return {
    ...g,
    phase: 'garden',
    flight: null,
    selected: b.id,
    tool: 'hand',
    note: 'joined',
    bubbles: g.bubbles
      .filter((q) => q.id !== o.id)
      .map((q) => (q.id === b.id ? { ...b, ...p, volume } : q)),
  };
}
export function move(g: Garden, id: number, p: Point): Garden {
  const b = g.bubbles.find((q) => q.id === id);
  if (!b || b.seat || g.phase !== 'garden') return g;
  const to = bounded(p, b.volume),
    hit = contact(g, b, to);
  return hit
    ? join(g, b, hit.other, hit.p)
    : {
        ...g,
        selected: b.id,
        bubbles: replace(g, { ...b, ...to }),
        note: 'move',
      };
}
export function joinNearest(g: Garden): Garden {
  const b = selected(g);
  if (!b || b.seat || g.phase !== 'garden') return g;
  const nearest = looseBubbles(g)
    .filter((o) => o.id !== b.id)
    .sort(
      (a, c) =>
        Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y),
    )[0];
  if (!nearest) return g;
  const hit = contact(g, b, nearest);
  return hit
    ? {
        ...g,
        tool: 'hand',
        phase: 'glide',
        flight: {
          kind: 'join',
          id: b.id,
          other: hit.other.id,
          from: b,
          to: hit.p,
          back: b,
        },
      }
    : g;
}
export function lower(g: Garden, seat: Seat, origin?: Point): Garden {
  const b = selected(g);
  if (!b || b.seat || g.phase !== 'garden') return g;
  if (g.bubbles.some((o) => o.seat === seat)) return { ...g, note: 'occupied' };
  return {
    ...g,
    phase: 'glide',
    flight: {
      kind: 'cradle',
      id: b.id,
      from: b,
      to: atCradle(seat, b.volume),
      back: origin ?? b,
      seat,
    },
  };
}
export function settle(g: Garden): Garden {
  const f = g.flight,
    b = selected(g);
  if (!f || !b) return g;
  if (g.phase === 'bounce')
    return {
      ...g,
      phase: 'garden',
      flight: null,
      bubbles: replace(g, { ...b, ...bounded(f.back, b.volume) }),
      note: 'wrong',
    };
  if (g.phase !== 'glide') return g;
  if (f.kind === 'join') {
    const o = g.bubbles.find((q) => q.id === f.other);
    return o ? join(g, b, o, f.to) : g;
  }
  if (!f.seat) return g;
  if (!fits(f.seat, b.volume)) return { ...g, phase: 'bounce', note: 'wrong' };
  return {
    ...g,
    phase: 'seed',
    planting: f.seat,
    flight: null,
    bubbles: replace(g, { ...b, ...f.to, seat: f.seat }),
    note: 'choose',
  };
}
export function plant(g: Garden, seed: Seed): Garden {
  const b = selected(g);
  if (
    !b ||
    g.phase !== 'seed' ||
    !g.planting ||
    g.bubbles.some((o) => o.seed === seed)
  )
    return g;
  const order = [...g.order, g.planting],
    bubbles = replace(g, { ...b, seed }),
    next = bubbles.find((o) => !o.seat);
  return {
    ...g,
    bubbles,
    selected: next?.id ?? b.id,
    order,
    planting: null,
    tool: 'hand',
    phase: order.length === 2 ? 'ready' : 'garden',
    note: 'planted',
  };
}
export function beginRise(g: Garden): Garden {
  return g.phase === 'ready' ? { ...g, phase: 'rising', rise: 0 } : g;
}
export function riseStep(g: Garden): Garden {
  if (g.phase !== 'rising') return g;
  const rise = g.rise + 1;
  return { ...g, rise, phase: rise === 4 ? 'canopy' : 'rising' };
}
