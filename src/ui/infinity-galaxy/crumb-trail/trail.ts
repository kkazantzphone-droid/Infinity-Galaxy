export type Point = { x: number; y: number };
export const nodes = {
  home: { x: 115, y: 210 },
  gate: { x: 179, y: 210 },
  north: { x: 259, y: 131 },
  south: { x: 259, y: 288 },
  stone: { x: 319, y: 79 },
  leaf: { x: 321, y: 338 },
  meeting: { x: 372, y: 210 },
  berry: { x: 480, y: 136 },
  oat: { x: 485, y: 277 },
} as const;
type Node = keyof typeof nodes;
export const ends = {
  home: ['home', 'gate'],
  north: ['gate', 'north'],
  south: ['gate', 'south'],
  'north-stone': ['north', 'stone'],
  'north-meeting': ['north', 'meeting'],
  'south-leaf': ['south', 'leaf'],
  'south-meeting': ['south', 'meeting'],
  berry: ['meeting', 'berry'],
  oat: ['meeting', 'oat'],
} as const satisfies Record<string, readonly [Node, Node]>;
export type Edge = keyof typeof ends;
export const edges = Object.keys(ends) as Edge[];
export const editable: Edge[] = edges.filter((e) => e !== 'home');
export type Crumb = 'berry' | 'oat';
export type Tool = 'mint' | 'dew';
export const centres = [0.1, 0.3, 0.5, 0.7, 0.9];
export type Scent = Record<Edge, number[]>;
export const length = (e: Edge) => {
  const [u, v] = ends[e];
  return Math.hypot(nodes[v].x - nodes[u].x, nodes[v].y - nodes[u].y);
};
export function at(e: Edge, t: number): Point {
  const [u, v] = ends[e];
  return {
    x: nodes[u].x + (nodes[v].x - nodes[u].x) * t,
    y: nodes[u].y + (nodes[v].y - nodes[u].y) * t,
  };
}
export function nearest(p: Point) {
  let found: { edge: Edge; t: number; distance: number } | null = null;
  for (const edge of editable) {
    const a = at(edge, 0),
      b = at(edge, 1),
      t = Math.max(
        0,
        Math.min(
          1,
          ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) /
            length(edge) ** 2,
        ),
      ),
      c = at(edge, t),
      distance = Math.hypot(p.x - c.x, p.y - c.y);
    if (!found || distance < found.distance) found = { edge, t, distance };
  }
  return found;
}
export function blank(): Scent {
  const map = {} as Scent;
  for (const e of edges) {
    const initial =
      e === 'south'
        ? 0.18
        : e === 'north-stone' || e === 'south-leaf'
          ? 0.24
          : 0.04;
    map[e] = centres.map(() => initial);
  }
  return map;
}
function deposit(map: Scent, e: Edge, t: number, change: number): Scent {
  return {
    ...map,
    [e]: map[e].map((s, i) =>
      Math.min(
        2,
        Math.max(
          0,
          s + change * Math.max(0, 1 - Math.abs(t - (centres[i] ?? 0)) / 0.24),
        ),
      ),
    ),
  };
}
export function paint(map: Scent, a: Point, b: Point, tool: Tool): Scent {
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  if (!dist) return map;
  const steps = Math.ceil(dist / 3),
    ds = dist / steps;
  let next = map;
  for (let i = 0; i < steps; i++) {
    const u = (i + 0.5) / steps,
      hit = nearest({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
    if (hit && hit.distance < 16)
      next = deposit(
        next,
        hit.edge,
        hit.t,
        ds * (tool === 'mint' ? 0.052 : -0.15) * (1 - (hit.distance / 16) ** 2),
      );
  }
  return next;
}
export const stroke = (map: Scent, e: Edge, tool: Tool) =>
  paint(map, at(e, 0.025), at(e, 0.975), tool);
export const sense = (m: Scent, e: Edge) =>
  (m[e][0] ?? 0) * 0.8 + (m[e][1] ?? 0) * 0.2;
const options: Partial<Record<Node, Edge[]>> = {
  gate: ['south', 'north'],
  north: ['north-stone', 'north-meeting'],
  south: ['south-leaf', 'south-meeting'],
  meeting: ['berry', 'oat'],
};
export type Choice = {
  at: Node;
  edge: Edge;
  alternatives: { edge: Edge; strength: number }[];
};
function decide(map: Scent, j: Node): Choice | null {
  const opts = options[j];
  if (!opts) return null;
  const alternatives = opts.map((edge) => ({
    edge,
    strength: sense(map, edge),
  }));
  const picked = alternatives.reduce((a, b) =>
    a.strength >= b.strength ? a : b,
  );
  return { at: j, edge: picked.edge, alternatives };
}
export type Journey = {
  route: Edge[];
  choices: Choice[];
  index: number;
  t: number;
  back: boolean;
  cargo: Crumb | null;
  end: Node | null;
  replay: Crumb | null;
};
export type Visit = { food: Crumb; route: Edge[]; choices: Choice[] };
export type Garden = {
  scent: Scent;
  trip: Journey | null;
  visits: Visit[];
  last: Journey | null;
  picnic: boolean;
};
export const opening = (): Garden => ({
  scent: blank(),
  trip: null,
  visits: [],
  last: null,
  picnic: false,
});
export function start(s: Garden, replay: Crumb | null = null): Garden {
  if (s.trip) return s;
  const record = replay ? s.visits.find((v) => v.food === replay) : null;
  if ((replay && !record) || (s.picnic && !record)) return s;
  return {
    ...s,
    trip: {
      route: record ? [...record.route] : ['home'],
      choices: record ? [...record.choices] : [],
      index: 0,
      t: 0,
      back: false,
      cargo: null,
      end: null,
      replay,
    },
  };
}
const fade = (map: Scent, d: number) =>
  Object.fromEntries(
    edges.map((e) => [e, map[e].map((v) => v * Math.exp(-d * 0.00021))]),
  ) as Scent;
export function advance(s: Garden, distance: number): Garden {
  if (!s.trip || distance <= 0 || !Number.isFinite(distance)) return s;
  let m = s.scent,
    remaining = distance,
    trip = { ...s.trip };
  while (remaining > 1e-8) {
    const edge = trip.route[trip.index];
    if (!edge) return s;
    const l = length(edge),
      available = (trip.back ? trip.t : 1 - trip.t) * l,
      ds = Math.min(remaining, 3, available),
      nextT = Math.max(0, Math.min(1, trip.t + (trip.back ? -ds : ds) / l));
    if (!trip.replay) {
      m = fade(m, ds);
      if (trip.back && trip.cargo)
        m = deposit(m, edge, (nextT + trip.t) / 2, ds * 0.02);
    }
    remaining -= ds;
    trip.t = nextT;
    if (available - ds > 1e-7) continue;
    if (trip.back) {
      if (trip.index > 0) {
        trip.index--;
        trip.t = 1;
        continue;
      }
      const visits =
        trip.cargo &&
        !trip.replay &&
        !s.visits.some((v) => v.food === trip.cargo)
          ? [
              ...s.visits,
              { food: trip.cargo, route: trip.route, choices: trip.choices },
            ]
          : s.visits;
      return { ...s, scent: m, trip: null, visits, last: trip };
    }
    if (trip.replay && trip.index < trip.route.length - 1) {
      trip.index++;
      trip.t = 0;
      continue;
    }
    const n = ends[edge][1],
      choice = trip.replay ? null : decide(m, n);
    if (choice) {
      trip = {
        ...trip,
        route: [...trip.route, choice.edge],
        choices: [...trip.choices, choice],
        index: trip.index + 1,
        t: 0,
      };
      continue;
    }
    trip.back = true;
    trip.end = n;
    trip.cargo =
      trip.replay ??
      ((n === 'berry' || n === 'oat') && !s.visits.some((v) => v.food === n)
        ? n
        : null);
  }
  return { ...s, scent: m, trip };
}
export function position(t: Journey) {
  const e = t.route[t.index] ?? 'home',
    a = at(e, 0),
    b = at(e, 1);
  return {
    ...at(e, t.t),
    angle:
      (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + (t.back ? 180 : 0),
  };
}
export function path(route: Edge[]) {
  return [nodes.home, ...route.map((e) => nodes[ends[e][1]])]
    .map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y)
    .join(' ');
}
export function feast(s: Garden) {
  return s.visits.length === 2 && !s.trip
    ? { ...s, picnic: true, last: null }
    : s;
}
