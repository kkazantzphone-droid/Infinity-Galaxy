export type Point = { x: number; y: number };
export type Friend = 'dormouse' | 'robin';
export const friends = ['dormouse', 'robin'] as const;
export const clamp = (x: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, x));
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
const point = (x: number, y: number): Point => ({ x, y });
export const home = point(309, 285);
export const homes: Record<Friend, Point> = {
  dormouse: point(90, 95),
  robin: point(539, 95),
};
const paths: Record<Friend, Point[]> = {
  dormouse: [
    home,
    point(263, 253),
    point(221, 216),
    point(180, 175),
    point(136, 132),
    homes.dormouse,
  ],
  robin: [
    home,
    point(359, 253),
    point(407, 214),
    point(453, 171),
    point(499, 130),
    homes.robin,
  ],
};
const crest = [
  homes.dormouse,
  point(150, 83),
  point(214, 88),
  point(277, 85),
  point(341, 91),
  point(405, 85),
  point(472, 89),
  homes.robin,
];
export const stations = [
  ...paths.dormouse,
  ...paths.robin.slice(1),
  ...crest.slice(1, -1),
];
export const powder = [
  { x: 244, y: 239, rx: 52, ry: 27 },
  { x: 430, y: 189, rx: 49, ry: 34 },
  { x: 303, y: 86, rx: 74, ry: 24 },
];
export const trees = [
  point(168, 187),
  point(192, 163),
  point(375, 70),
  point(375, 102),
];
const stride = 70;
export type Print = {
  at: Point;
  heading: number;
  spread: number;
  depth: number;
  foot: number;
  sunk: boolean;
};
export type Trail = {
  phase: 'walk' | 'fireside';
  at: Point;
  spread: number;
  tracks: Print[];
  delivered: Friend[];
  note:
    | 'start'
    | 'loose'
    | 'wide'
    | 'stepped'
    | 'sunk'
    | 'trunks'
    | 'friend'
    | 'both'
    | 'fireside'
    | 'together';
  marked: number;
};
export function start(): Trail {
  return {
    phase: 'walk',
    at: { ...home },
    spread: 0,
    tracks: [],
    delivered: [],
    note: 'start',
    marked: -1,
  };
}
export function width(spread: number) {
  return 7 + 18 * spread;
}
function snow(at: Point) {
  const drift = Math.max(
    ...powder.map((d) =>
      Math.exp(-(((at.x - d.x) / d.rx) ** 2 + ((at.y - d.y) / d.ry) ** 2)),
    ),
  );
  const swept = Math.exp(-(((at.x - 368) / 54) ** 2 + ((at.y - 86) / 21) ** 2));
  return clamp(0.1 + 0.89 * drift * (1 - 0.94 * swept), 0, 1);
}
export function printDepth(at: Point, spread: number, tracks: Print[]) {
  // Compacted earlier footprints support the foot. A wider shoe distributes the same load over more floating web.
  const compressed = tracks.reduce(
    (best, p) =>
      Math.max(
        best,
        (p.sunk ? 0.12 : 0.23) * Math.exp(-((distance(at, p.at) / 18) ** 2)),
      ),
    0,
  );
  const support = 1.36 - 0.88 * snow(at) + compressed;
  const area = 0.8 + 1.45 * spread;
  return clamp(32 * (1 / (area * support) - 0.68), 1.2, 32);
}
function toSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = clamp(
    ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
    0,
    1,
  );
  return distance(p, point(a.x + t * dx, a.y + t * dy));
}
export function strideEnd(a: Point, destination: Point) {
  const b = point(clamp(destination.x, 40, 579), clamp(destination.y, 58, 292)),
    gap = distance(a, b);
  if (gap <= stride) return b;
  return point(
    a.x + ((b.x - a.x) * stride) / gap,
    a.y + ((b.y - a.y) * stride) / gap,
  );
}
export function step(s: Trail, target: Point): Trail {
  if (s.phase !== 'walk') return s;
  const at = strideEnd(s.at, target),
    dx = at.x - s.at.x,
    dy = at.y - s.at.y;
  if (distance(s.at, at) < 5) return s;
  if (trees.some((t) => toSegment(t, s.at, at) < 10 + width(s.spread) / 2))
    return { ...s, note: 'trunks' };
  const depth = printDepth(at, s.spread, s.tracks),
    sunk = depth > 16;
  const foot = s.tracks.filter((p) => !p.sunk).length % 2 === 0 ? -1 : 1;
  const track = {
    at,
    heading: (Math.atan2(dy, dx) * 180) / Math.PI,
    spread: s.spread,
    depth,
    foot,
    sunk,
  };
  const tracks = [...s.tracks, track];
  if (sunk) return { ...s, tracks, note: 'sunk' };
  const found = friends.find(
    (f) => !s.delivered.includes(f) && distance(homes[f], at) < 23,
  );
  const delivered = found ? [...s.delivered, found] : s.delivered;
  return {
    ...s,
    at,
    tracks,
    delivered,
    note: found ? (delivered.length === 2 ? 'both' : 'friend') : 'stepped',
  };
}
export function lace(s: Trail, n: number): Trail {
  if (s.phase !== 'walk') return s;
  const spread = clamp(n, 0, 1);
  return {
    ...s,
    spread,
    note: spread > s.spread ? 'wide' : spread < s.spread ? 'loose' : s.note,
  };
}
// The picture buttons show a nearby stepping stone on a walk to either friend.
// They take exactly the same footprint and contact tests as a freely placed step.
export function nextStep(s: Trail, friend: Friend): Point {
  const route = paths[friend],
    other = friend === 'robin' ? 'dormouse' : 'robin';
  const viaTop = friend === 'robin' ? crest : [...crest].reverse();
  if (
    s.at.y < 117 ||
    (s.delivered.includes(other) && distance(s.at, homes[other]) < 70)
  ) {
    if (distance(s.at, homes[friend]) < 25) return homes[friend];
    const i = nearest(s.at, viaTop);
    return viaTop[Math.min(i + 1, viaTop.length - 1)] ?? homes[friend];
  }
  const i = nearest(s.at, route);
  const near = route[i] ?? home;
  return distance(near, s.at) > 42
    ? near
    : (route[Math.min(i + 1, route.length - 1)] ?? homes[friend]);
}
function nearest(at: Point, points: Point[]) {
  let best = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i],
      previous = points[best];
    if (p && previous && distance(p, at) < distance(previous, at)) best = i;
  }
  return best;
}
export function finish(s: Trail): Trail {
  return s.delivered.length === 2
    ? { ...s, phase: 'fireside', marked: -1, note: 'fireside' }
    : { ...s, note: 'together' };
}
export function follow(s: Trail, direction: number): Trail {
  if (s.phase !== 'fireside' || !s.tracks.length) return s;
  return { ...s, marked: clamp(s.marked + direction, -1, s.tracks.length - 1) };
}
