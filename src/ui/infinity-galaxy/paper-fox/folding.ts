export type Corner = 'left' | 'right' | 'nose';
export type Direction = 'out' | 'in';
export type Ink = 'dots' | 'leaves';
export type Point = readonly [number, number];
interface Panel {
  tip: Point;
  base: readonly [Point, Point];
  out: Point;
  in: Point;
}
const left: Panel = {
  tip: [143, 157],
  base: [
    [283, 94],
    [291, 187],
  ],
  out: [242, 51],
  in: [333, 175],
};
function mirror([x, y]: Point): Point {
  return [682 - x, y];
}
export const panels: Record<Corner, Panel> = {
  left,
  right: {
    tip: mirror(left.tip),
    base: [mirror(left.base[0]), mirror(left.base[1])],
    out: mirror(left.out),
    in: mirror(left.in),
  },
  nose: {
    tip: [341, 330],
    base: [
      [268, 202],
      [414, 202],
    ],
    out: [341, 194],
    in: [398, 270],
  },
};
export const corners: readonly Corner[] = ['left', 'right', 'nose'];
export const directions: readonly Direction[] = ['out', 'in'];
export const blend = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
export function hinge(
  corner: Corner,
  direction: Direction,
): readonly [Point, Point] {
  const { tip, base } = panels[corner],
    goal = panels[corner][direction];
  const dx = goal[0] - tip[0],
    dy = goal[1] - tip[1],
    half = (dx * dx + dy * dy) / 2;
  const cut = (edge: Point) =>
    blend(
      tip,
      edge,
      half / ((edge[0] - tip[0]) * dx + (edge[1] - tip[1]) * dy),
    );
  return [cut(base[0]), cut(base[1])];
}
export function turnedTip(
  corner: Corner,
  direction: Direction,
  amount: number,
): Point {
  const panel = panels[corner];
  return blend(
    panel.tip,
    panel[direction],
    (1 - Math.cos(amount * Math.PI)) / 2,
  );
}
export function dragFold(corner: Corner, point: Point) {
  const panel = panels[corner],
    start = panel.tip;
  const vx = point[0] - start[0],
    vy = point[1] - start[1];
  const candidates = directions.map((dir) => {
    const goal = panel[dir],
      dx = goal[0] - start[0],
      dy = goal[1] - start[1],
      length = dx * dx + dy * dy;
    const fraction = Math.max(0, Math.min(1, (vx * dx + vy * dy) / length));
    const onLine = blend(start, goal, fraction);
    return {
      dir,
      fraction,
      distance: Math.hypot(onLine[0] - point[0], onLine[1] - point[1]),
    };
  });
  const best = candidates.sort((a, b) => a.distance - b.distance)[0];
  if (!best) throw new Error('A corner needs two creases');
  return {
    dir: best.dir,
    amount: Math.acos(1 - 2 * best.fraction) / Math.PI,
    lands: best.fraction >= 0.64 && best.distance <= 68,
  };
}
export interface FoxState {
  readonly ink: Ink;
  readonly folded: readonly Corner[];
  readonly selected: Corner | null;
  readonly pose:
    'choose' | 'selected' | 'folding' | 'wrong' | 'ready' | 'parade';
  readonly direction: Direction;
  readonly undoing: boolean;
}
export const opening: FoxState = {
  ink: 'dots',
  folded: [],
  selected: null,
  pose: 'choose',
  direction: 'out',
  undoing: false,
};
export function available(state: FoxState, corner: Corner) {
  return (
    !state.folded.includes(corner) &&
    (corner === 'nose' ? state.folded.length === 2 : true)
  );
}
type Action =
  | { type: 'select'; corner: Corner }
  | { type: 'ink'; ink: Ink }
  | { type: 'fold'; direction: Direction }
  | { type: 'undo' }
  | { type: 'settle' }
  | { type: 'raise' }
  | { type: 'replay' };
export function workFox(state: FoxState, action: Action): FoxState {
  switch (action.type) {
    case 'ink':
      return state.pose === 'choose' && state.folded.length === 0
        ? { ...state, ink: action.ink }
        : state;
    case 'select':
      return (state.pose === 'choose' || state.pose === 'selected') &&
        available(state, action.corner)
        ? {
            ...state,
            selected: action.corner,
            pose: 'selected',
            direction: 'out',
          }
        : state;
    case 'fold':
      return state.pose === 'selected' && state.selected
        ? {
            ...state,
            pose: 'folding',
            direction: action.direction,
            undoing: false,
          }
        : state;
    case 'undo':
      return state.pose === 'wrong'
        ? { ...state, pose: 'folding', undoing: true }
        : state;
    case 'settle': {
      if (state.pose !== 'folding' || !state.selected) return state;
      if (state.undoing)
        return { ...state, pose: 'selected', undoing: false, direction: 'out' };
      if (state.direction === 'in') return { ...state, pose: 'wrong' };
      const folded = [...state.folded, state.selected];
      return {
        ...state,
        folded,
        selected: null,
        pose: folded.length === 3 ? 'ready' : 'choose',
      };
    }
    case 'raise':
      return state.pose === 'ready' ? { ...state, pose: 'parade' } : state;
    case 'replay':
      return state.pose === 'parade' ? opening : state;
  }
}
