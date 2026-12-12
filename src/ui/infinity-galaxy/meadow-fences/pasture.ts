export type Lamb = 'cream' | 'charcoal';
export type Point = { x: number; y: number };
export type Verdict =
  | 'stretch'
  | 'short'
  | 'inside'
  | 'pond'
  | 'clover'
  | 'lamb'
  | 'other'
  | 'overlap'
  | 'ready';
export const pegs: Point[] = [94, 205, 320].flatMap((y) =>
  [66, 180, 300, 420, 536].map((x) => ({ x, y })),
);
export const flock = {
  cream: {
    hoof: { x: 145, y: 155 },
    clover: { x: 164, y: 235 },
    anchors: [0, 10],
  },
  charcoal: {
    hoof: { x: 457, y: 225 },
    clover: { x: 440, y: 145 },
    anchors: [4, 14],
  },
};
export const duck = { x: 300, y: 215, rx: 29, ry: 20 };
function cross(a: Point, b: Point, c: Point) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
export function hull(points: readonly Point[]): Point[] {
  const sorted = [
    ...new Map(points.map((p) => [p.x + ',' + p.y, p])).values(),
  ].sort((a, b) => a.x - b.x || a.y - b.y);
  if (sorted.length < 3) return sorted;
  function half(list: Point[]) {
    const outer: Point[] = [];
    for (const p of list) {
      while (outer.length >= 2) {
        const previous = outer.at(-2),
          last = outer.at(-1);
        if (!previous || !last || cross(previous, last, p) > 0) break;
        outer.pop();
      }
      outer.push(p);
    }
    return outer.slice(0, -1);
  }
  return half(sorted).concat(half(sorted.reverse()));
}
export const fence = (pins: readonly number[]) =>
  hull(pins.flatMap((i) => pegs[i] ?? []));
function gapToSegment(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
    ),
  );
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
export function nearRibbon(p: Point, loop: readonly Point[]) {
  return loop.some(
    (a, i) => gapToSegment(p, a, loop[(i + 1) % loop.length] ?? a) <= 21,
  );
}
function inside(p: Point, loop: readonly Point[], margin = 0) {
  return (
    loop.length >= 3 &&
    loop.every((a, i) => {
      const b = loop[(i + 1) % loop.length] ?? a;
      return cross(a, b, p) >= margin * Math.hypot(b.x - a.x, b.y - a.y) - 1e-8;
    })
  );
}
function touchesPond(loop: readonly Point[]) {
  if (inside(duck, loop)) return true;
  const unit = loop.map((p) => ({
    x: (p.x - duck.x) / duck.rx,
    y: (p.y - duck.y) / duck.ry,
  }));
  return unit.some(
    (p, i) =>
      gapToSegment({ x: 0, y: 0 }, p, unit[(i + 1) % unit.length] ?? p) <= 1,
  );
}
// Two convex pens overlap only if their projections overlap on every edge normal.
function overlap(a: readonly Point[], b: readonly Point[]) {
  if (a.length < 3 || b.length < 3) return false;
  function separated(edges: readonly Point[]) {
    return edges.some((p, i) => {
      const q = edges[(i + 1) % edges.length] ?? p;
      const project = (v: Point) => v.x * (q.y - p.y) - v.y * (q.x - p.x);
      const left = a.map(project),
        right = b.map(project);
      return (
        Math.max(...left) <= Math.min(...right) ||
        Math.max(...right) <= Math.min(...left)
      );
    });
  }
  return !separated(a) && !separated(b);
}
export function check(
  lamb: Lamb,
  pins: readonly number[],
  previous: readonly Point[] = [],
): Verdict {
  const loop = fence(pins);
  if (loop.length < 3) return 'short';
  if (touchesPond(loop)) return 'pond';
  if (!inside(flock[lamb].hoof, loop, 7)) return 'lamb';
  if (!inside(flock[lamb].clover, loop, 7)) return 'clover';
  const other = lamb === 'cream' ? 'charcoal' : 'cream';
  if (inside(flock[other].hoof, loop)) return 'other';
  if (overlap(loop, previous)) return 'overlap';
  return 'ready';
}
export function addPeg(
  pins: readonly number[],
  id: number,
): { pins: number[]; result: Verdict } {
  const post = pegs[id];
  if (!post || pins.includes(id)) return { pins: [...pins], result: 'inside' };
  const next = [...pins, id];
  const loop = fence(next);
  return {
    pins: next,
    result: !loop.includes(post) ? 'inside' : 'stretch',
  };
}
type GrazingRoute = [Point, Point, Point];
export function grazingRoute(lamb: Lamb, loop: readonly Point[]): GrazingRoute {
  const center = loop.reduce(
    (a, p) => ({ x: a.x + p.x / loop.length, y: a.y + p.y / loop.length }),
    { x: 0, y: 0 },
  );
  return [flock[lamb].hoof, center, flock[lamb].clover];
}
export function walk(route: GrazingRoute, t: number): Point {
  const portion = Math.max(0, Math.min(1, t)) * 2,
    index = portion < 1 ? 0 : 1;
  const a = route[index],
    b = index === 0 ? route[1] : route[2],
    u = portion - index;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}
export const coordinates = (points: readonly Point[]) =>
  points.map((p) => p.x + ',' + p.y).join(' ');
