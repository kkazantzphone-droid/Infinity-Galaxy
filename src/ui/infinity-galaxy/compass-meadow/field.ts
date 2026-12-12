export type Point = { x: number; y: number };
export type Pose = Point & { angle: number };
export const beds = ['daisy', 'poppy'] as const;
export type Bed = (typeof beds)[number];
export const pivots: readonly [Point, Point] = [
  { x: 253, y: 145 },
  { x: 459, y: 145 },
];
export const flowers: Record<Bed, readonly [Point, Point]> = {
  daisy: [
    { x: 232, y: 203 },
    { x: 400, y: 125 },
  ],
  poppy: [
    { x: 230, y: 87 },
    { x: 512, y: 176 },
  ],
};
export const home: Pose = { x: 350, y: 285, angle: 0 };
export const poleSpan = 34,
  height = 28,
  tolerance = 18;
export const wrap = (angle: number) => ((angle % 360) + 360) % 360;
export const turnBetween = (a: number, b: number) => wrap(b - a + 180) - 180;
export function place(p: Pose): Pose {
  return {
    x: Math.min(470, Math.max(230, p.x)),
    y: Math.min(309, Math.max(237, p.y)),
    angle: wrap(p.angle),
  };
}
export function pole(p: Pose, sign: 1 | -1): Point {
  const a = (p.angle * Math.PI) / 180;
  return {
    x: p.x + sign * poleSpan * Math.cos(a),
    y: p.y + sign * poleSpan * Math.sin(a),
  };
}
// Project the fields of the opposite poles onto the beetle's compass plane.
// The magnet runs on the lower tray, a fixed distance below both pivots.
export function field(pivot: Point, north: Point, south: Point): Point {
  const result = { x: 0, y: 0 };
  for (const [p, sign] of [
    [north, 1],
    [south, -1],
  ] as const) {
    const dx = pivot.x - p.x,
      dy = pivot.y - p.y,
      weight = sign / (dx * dx + dy * dy + height * height) ** 1.5;
    result.x += dx * weight;
    result.y += dy * weight;
  }
  return result;
}
export function heading(vector: Point, fallback = 0) {
  return Math.hypot(vector.x, vector.y) < 1e-12
    ? fallback
    : (Math.atan2(vector.y, vector.x) * 180) / Math.PI;
}
export function readings(p: Pose, bed: Bed) {
  const red = pole(p, 1),
    blue = pole(p, -1);
  return pivots.map((pivot, i) => {
    const target = flowers[bed][i] ?? flowers[bed][0],
      angle = heading(field(pivot, red, blue)),
      wanted = heading({ x: target.x - pivot.x, y: target.y - pivot.y });
    const error = turnBetween(angle, wanted);
    return {
      pivot,
      target,
      angle,
      error,
      aligned: Math.abs(error) <= tolerance,
    };
  });
}
// Only look for a recovery suggestion when asked. Compare positions a child
// can actually reach with the pictured buttons; continuous poses stay valid.
export function suggestion(p: Pose, bed: Bed) {
  let best: Pose | null = null,
    cost = Infinity;
  for (let x = 230; x <= 470; x += 24)
    for (let y = 237; y <= 309; y += 24)
      for (let angle = 0; angle < 360; angle += 30) {
        const candidate = { x, y, angle },
          travel =
            Math.hypot(x - p.x, y - p.y) +
            Math.abs(turnBetween(p.angle, angle)) * 0.55;
        if (
          travel >= cost ||
          !readings(candidate, bed).every((r) => Math.abs(r.error) <= 10)
        )
          continue;
        cost = travel;
        best = candidate;
      }
  return best;
}
export type Meadow = {
  phase: 'field' | 'ready' | 'garden';
  bed: Bed;
  poses: Record<Bed, Pose>;
  saved: Partial<Record<Bed, Pose>>;
  order: Bed[];
  hint: Pose | null;
  result: 'start' | 'adjust' | 'miss' | 'one' | 'next' | 'ready' | 'garden';
};
export const opening: Meadow = {
  phase: 'field',
  bed: 'daisy',
  poses: { daisy: home, poppy: home },
  saved: {},
  order: [],
  hint: null,
  result: 'start',
};
export type Action =
  | { type: 'pose'; pose: Pose }
  | { type: 'bed'; id: Bed }
  | { type: 'check' | 'show' | 'replay' };
export function garden(s: Meadow, a: Action): Meadow {
  if (a.type === 'replay') return opening;
  if (a.type === 'show')
    return s.phase === 'ready'
      ? { ...s, phase: 'garden', result: 'garden' }
      : s;
  if (s.phase !== 'field') return s;
  if (a.type === 'bed')
    return s.saved[a.id] ? s : { ...s, bed: a.id, result: 'start', hint: null };
  const p = s.poses[s.bed];
  if (a.type === 'pose')
    return {
      ...s,
      poses: { ...s.poses, [s.bed]: place(a.pose) },
      result: 'adjust',
    };
  const count = readings(p, s.bed).filter((r) => r.aligned).length;
  if (count < 2)
    return { ...s, result: count ? 'one' : 'miss', hint: suggestion(p, s.bed) };
  const saved = { ...s.saved, [s.bed]: p },
    order = [...s.order, s.bed],
    other = s.bed === 'daisy' ? 'poppy' : 'daisy';
  return saved[other]
    ? { ...s, saved, order, hint: null, phase: 'ready', result: 'ready' }
    : { ...s, saved, order, hint: null, bed: other, result: 'next' };
}
