export type Flower = 'cornflower' | 'poppy';
export interface Point {
  readonly x: number;
  readonly y: number;
}
export const combOrigin: Point = { x: 120, y: 103 };
export const launch: Point = { x: 300, y: 265 };
export const mapScale = 2.3;
export const flowers: Record<Flower, Point> = {
  cornflower: { x: 201, y: 151 },
  poppy: { x: 488, y: 264 },
};
export const kinds = ['cornflower', 'poppy'] as const;
// Individual painted flower heads, measured in the meadow's 600-by-400 view.
const heads: Record<
  Flower,
  readonly (readonly [number, number, number, number])[]
> = {
  cornflower: [
    [139, 132, 17, 14],
    [172, 115, 22, 17],
    [156, 153, 23, 17],
    [186, 140, 27, 21],
    [218, 123, 22, 17],
    [213, 159, 23, 17],
    [237, 150, 12, 10],
  ],
  poppy: [
    [448, 303, 27, 19],
    [480, 270, 32, 21],
    [536, 294, 31, 23],
  ],
};
export function fitRun(x: number, y: number): Point {
  const norm = Math.hypot(x, y),
    dx = norm ? x / norm : 0,
    dy = norm ? y / norm : -1;
  const horizontal =
    dx > 0 ? (575 - launch.x) / dx : dx < 0 ? (26 - launch.x) / dx : Infinity;
  const vertical =
    dy > 0 ? (375 - launch.y) / dy : dy < 0 ? (28 - launch.y) / dy : Infinity;
  const len = Math.max(
    12,
    Math.min(
      105,
      norm,
      horizontal / mapScale,
      vertical / mapScale,
      dy < 0 ? -94 / dy : Infinity,
    ),
  );
  return {
    x: Math.round(len * dx * 1000) / 1000,
    y: Math.round(len * dy * 1000) / 1000,
  };
}
export function turn(run: Point, direction: number): Point {
  const a = (direction * Math.PI) / 4;
  return fitRun(
    run.x * Math.cos(a) - run.y * Math.sin(a),
    run.x * Math.sin(a) + run.y * Math.cos(a),
  );
}
export function lengthen(run: Point, steps: number): Point {
  const before = Math.hypot(run.x, run.y),
    after = Math.max(12, before + steps * 14);
  return fitRun((run.x * after) / before, (run.y * after) / before);
}
export const destination = (v: Point): Point => ({
  x: launch.x + mapScale * v.x,
  y: launch.y + mapScale * v.y,
});
export function patch(p: Point): Flower | null {
  return (
    kinds.find((k) =>
      heads[k].some(
        ([x, y, rx, ry]) => ((p.x - x) / rx) ** 2 + ((p.y - y) / ry) ** 2 <= 1,
      ),
    ) ?? null
  );
}
export interface Trip {
  readonly vector: Point;
  readonly end: Point;
  readonly flower: Flower | null;
}
export interface RecordOfDance extends Trip {
  readonly flower: Flower;
}
export type Phase =
  | 'dance'
  | 'flying'
  | 'grass'
  | 'flower'
  | 'known'
  | 'returning'
  | 'ready'
  | 'hive'
  | 'replaying';
export interface Hive {
  readonly phase: Phase;
  readonly run: Point;
  readonly trip: Trip | null;
  readonly records: readonly RecordOfDance[];
  readonly step: number;
  readonly reel: number;
}
export const opening: Hive = {
  phase: 'dance',
  run: { x: 0, y: -26 },
  trip: null,
  records: [],
  step: 0,
  reel: 0,
};
type Action =
  | { type: 'pose'; run: Point }
  | { type: 'reel'; index: number }
  | { type: 'send' | 'next' | 'collect' | 'again' | 'open' | 'replay' };
export function dance(s: Hive, a: Action): Hive {
  switch (a.type) {
    case 'pose':
      return s.phase === 'dance' ? { ...s, run: fitRun(a.run.x, a.run.y) } : s;
    case 'send': {
      if (s.phase !== 'dance') return s;
      const end = destination(s.run);
      return {
        ...s,
        phase: 'flying',
        step: 0,
        trip: { vector: s.run, end, flower: patch(end) },
      };
    }
    case 'next': {
      if (
        s.phase !== 'flying' &&
        s.phase !== 'returning' &&
        s.phase !== 'replaying'
      )
        return s;
      if (s.step === 0) return { ...s, step: 1 };
      if (s.phase === 'replaying') return { ...s, phase: 'hive', step: 2 };
      const t = s.trip;
      if (!t) return s;
      if (s.phase === 'flying')
        return {
          ...s,
          phase: !t.flower
            ? 'grass'
            : s.records.some((r) => r.flower === t.flower)
              ? 'known'
              : 'flower',
          step: 2,
        };
      if (!t.flower) return s;
      const records = [...s.records, { ...t, flower: t.flower }];
      return {
        ...s,
        records,
        step: 0,
        phase: records.length === 2 ? 'ready' : 'dance',
      };
    }
    case 'collect':
      return s.phase === 'flower' ? { ...s, phase: 'returning', step: 0 } : s;
    case 'again':
      return s.phase === 'grass' || s.phase === 'known'
        ? { ...s, phase: 'dance', step: 0 }
        : s;
    case 'open':
      return s.phase === 'ready'
        ? { ...s, phase: 'hive', reel: 0, step: 2 }
        : s;
    case 'reel':
      return (s.phase === 'hive' || s.phase === 'replaying') &&
        s.records[a.index]
        ? { ...s, phase: 'replaying', reel: a.index, step: 0 }
        : s;
    case 'replay':
      return s.phase === 'hive' ? opening : s;
  }
}
