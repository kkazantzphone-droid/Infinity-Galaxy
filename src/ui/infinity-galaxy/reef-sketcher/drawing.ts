export type Axis = 'x' | 'y';
export type Arch = 'fan' | 'pearl';
export type Point = Readonly<{ x: number; y: number }>;
export const slate = { left: 53, right: 408, top: 69, bottom: 260 };
export const start: Point = { x: 99, y: 209 };
export const arches: Record<Arch, Point> = {
  fan: { x: 207, y: 113 },
  pearl: { x: 339, y: 203 },
};
export const openingRadius = 21;
export const stepSize = 24;
export const travelPerDegree = 0.72;

type Stroke = {
  id: number;
  points: readonly Point[];
  visited: readonly Arch[];
};
export type Sketch = { strokes: readonly Stroke[]; bumped: Axis | null };
export const blank: Sketch = { strokes: [], bumped: null };
export const nib = (s: Sketch): Point =>
  s.strokes.at(-1)?.points.at(-1) ?? start;
export const receipts = (s: Sketch): readonly Arch[] =>
  s.strokes.at(-1)?.visited ?? [];
export const drawing = (s: Sketch): readonly Point[] => [
  start,
  ...s.strokes.flatMap((stroke) => stroke.points),
];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function reaches(a: Point, b: Point, c: Point) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    lengthSquared = dx * dx + dy * dy;
  if (!lengthSquared) return distance(a, c) <= openingRadius;
  const t = Math.max(
    0,
    Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / lengthSquared),
  );
  return distance({ x: a.x + t * dx, y: a.y + t * dy }, c) <= openingRadius;
}

export function advance(
  s: Sketch,
  axis: Axis,
  delta: number,
  id: number,
): Sketch {
  if (!Number.isFinite(delta) || delta === 0) return s;
  const a = nib(s),
    low = axis === 'x' ? slate.left : slate.top,
    high = axis === 'x' ? slate.right : slate.bottom;
  const wanted = Math.round((a[axis] + delta) * 100) / 100;
  const value = Math.max(low, Math.min(high, wanted)),
    bumped = wanted === value ? null : axis;
  if (value === a[axis]) return bumped === s.bumped ? s : { ...s, bumped };
  const b = { ...a, [axis]: value },
    last = s.strokes.at(-1),
    continuing = last?.id === id;
  const pts = continuing ? [...last.points] : [];
  const before =
    pts.at(-2) ?? (continuing ? (s.strokes.at(-2)?.points.at(-1) ?? start) : a);
  const cross = axis === 'x' ? 'y' : 'x';
  if (
    pts.length &&
    before[cross] === a[cross] &&
    (a[axis] - before[axis]) * (b[axis] - a[axis]) > 0
  )
    pts.pop();
  pts.push(b);
  const visited = [...receipts(s)];
  const newly = (Object.keys(arches) as Arch[]).filter(
    (key) => !visited.includes(key) && reaches(a, b, arches[key]),
  );
  newly.sort((i, j) => distance(a, arches[i]) - distance(a, arches[j]));
  const stroke = { id, points: pts, visited: [...visited, ...newly] };
  return {
    strokes: [...(continuing ? s.strokes.slice(0, -1) : s.strokes), stroke],
    bumped,
  };
}

export function unwind(s: Sketch): Sketch {
  return { strokes: s.strokes.slice(0, -1), bumped: null };
}

export function routeLengths(points: readonly Point[]) {
  const lengths = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    if (a && b) total += distance(a, b);
    lengths.push(total);
  }
  return lengths;
}
export function swim(
  points: readonly Point[],
  lengths: readonly number[],
  at: number,
) {
  const last = lengths.at(-1) ?? 0,
    position = Math.min(last, Math.max(0, at));
  const index = lengths.findIndex((length, i) => i > 0 && length >= position);
  if (index < 1) return { ...(points[0] ?? start), facing: 1 };
  const a = points[index - 1] ?? start,
    b = points[index] ?? a,
    previous = lengths[index - 1] ?? 0;
  const t = (position - previous) / (distance(a, b) || 1);
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    facing: b.x < a.x ? -1 : 1,
  };
}
