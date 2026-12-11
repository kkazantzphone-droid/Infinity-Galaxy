export type Neighbour = 'robin' | 'mouse';
export type Point = { x: number; y: number };
export type Line = { end: Point; length: number; beats: number };
export type Outcome = 'slack' | 'twig' | 'heard';
export const sender = { x: 102, y: 177 };
export const neighbours = ['robin', 'mouse'] as const;
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const opening = (who: Neighbour): Line => ({
  end: { x: 460, y: who === 'robin' ? 223 : 125 },
  length: 411,
  beats: 1,
});
export const limits = (point: Point): Point => ({
  x: clamp(point.x, 374, 506),
  y: clamp(point.y, 74, 284),
});
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const twig = (who: Neighbour): readonly Point[] =>
  who === 'robin'
    ? [
        { x: 245, y: 354 },
        { x: 268, y: 249 },
        { x: 292, y: 180 },
      ]
    : [
        { x: 244, y: 9 },
        { x: 265, y: 94 },
        { x: 292, y: 183 },
      ];
function nearSegment(p: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    y = b.y - a.y,
    t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y), 0, 1);
  return distance(p, { x: a.x + x * t, y: a.y + y * t });
}
function hanging(end: Point, sag: number, t: number): Point {
  return {
    x: sender.x + (end.x - sender.x) * t,
    y: sender.y + (end.y - sender.y) * t + 4 * sag * t * (1 - t),
  };
}
function measure(end: Point, sag: number) {
  let prev = sender,
    total = 0;
  for (let i = 1; i <= 32; i++) {
    const p = hanging(end, sag, i / 32);
    total += distance(prev, p);
    prev = p;
  }
  return total;
}
// Solve for a hanging line of the child's chosen length; tension straightens it.
export function route(line: Line, who: Neighbour) {
  const span = distance(sender, line.end),
    spare = Math.max(0, line.length - span);
  let low = 0,
    high = 152;
  if (spare > 0.02)
    for (let i = 0; i < 13; i++) {
      const mid = (low + high) / 2;
      if (measure(line.end, mid) > line.length) high = mid;
      else low = mid;
    }
  const sag = spare > 0.02 ? (low + high) / 2 : 0,
    branch = twig(who);
  let travelled = 0,
    first = Infinity;
  const points = Array.from({ length: 81 }, (_, i) =>
    hanging(line.end, sag, i / 80),
  );
  const lengths = points.map((point, i) => {
    const prev = points[i - 1];
    if (prev) travelled += distance(prev, point);
    if (
      nearSegment(point, branch[0]!, branch[1]!) <= 8 ||
      nearSegment(point, branch[1]!, branch[2]!) <= 8
    )
      first = Math.min(first, travelled);
    return travelled;
  });
  const damping = clamp(1 - spare / 40, 0, 1);
  const reach = spare > 6 ? clamp(0.24 + damping * 0.46, 0.24, 0.7) : 1;
  const contact = first / travelled;
  const stop = Math.min(1, reach, contact);
  const outcome: Outcome =
    contact <= reach ? 'twig' : reach < 1 ? 'slack' : 'heard';
  return { points, lengths, travelled, sag, spare, damping, stop, outcome };
}
export type Route = ReturnType<typeof route>;
export function along(cord: Route, fraction: number): Point {
  const target = clamp(fraction, 0, 1) * cord.travelled;
  const index = cord.lengths.findIndex((n) => n >= target);
  if (index <= 0) return cord.points[index === 0 ? 0 : 80]!;
  const a = cord.points[index - 1]!,
    b = cord.points[index]!;
  const t =
    (target - cord.lengths[index - 1]!) /
    (cord.lengths[index]! - cord.lengths[index - 1]!);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
export const tail = (line: Line, cord: Route) =>
  cord.stop + (line.beats - 1) * 0.17;
export const reel = (line: Line, turns: number) => ({
  ...line,
  length: clamp(line.length + turns * 24, 322, 462),
});
