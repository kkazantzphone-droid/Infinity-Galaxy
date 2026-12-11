export type Side = 'left' | 'right';
export type Route = 'clinic' | 'library';
export interface Point {
  readonly x: number;
  readonly y: number;
}
export interface Stretch {
  readonly from: Point;
  readonly to: Point;
  readonly door: Side | null;
}
export interface Cut {
  readonly road: Stretch;
  readonly side: Side;
}
export const start: Point = { x: 342, y: 345 };
export const fork: Point = { x: 345, y: 198 };
const middle: Point = { x: 352, y: 267 };
const common: readonly Stretch[] = [
  { from: start, to: middle, door: null },
  { from: middle, to: fork, door: 'right' },
];
const clinicBend = { x: 248, y: 156 },
  libraryBend = { x: 433, y: 152 };
const branches: Record<Route, readonly Stretch[]> = {
  clinic: [
    { from: fork, to: clinicBend, door: null },
    { from: clinicBend, to: { x: 131, y: 107 }, door: 'left' },
  ],
  library: [
    { from: fork, to: libraryBend, door: null },
    { from: libraryBend, to: { x: 523, y: 100 }, door: 'right' },
  ],
};
export const roadTo = (route: Route) => [...common, ...branches[route]];
export function along(road: Stretch, fraction: number): Point {
  return {
    x: road.from.x + (road.to.x - road.from.x) * fraction,
    y: road.from.y + (road.to.y - road.from.y) * fraction,
  };
}
export function normal(road: Stretch): Point {
  const dx = road.to.x - road.from.x,
    dy = road.to.y - road.from.y,
    length = Math.hypot(dx, dy);
  return { x: dy / length, y: -dx / length };
}
export function bank(road: Stretch, side: Side): Point {
  const p = along(road, 0.55),
    n = normal(road),
    d = side === 'left' ? 32 : -32;
  return { x: p.x + d * n.x, y: p.y + d * n.y };
}
export function snowFront(cut: Cut, fraction: number): Point {
  const f = Math.max(0, Math.min(1, fraction)),
    center = along(cut.road, Math.min(0.55, f)),
    end = bank(cut.road, cut.side),
    mid = along(cut.road, 0.55);
  const cross = Math.max(0, (f - 0.22) / 0.78);
  return {
    x: center.x + (end.x - mid.x) * cross * cross,
    y: center.y + (end.y - mid.y) * cross * cross,
  };
}
export type Phase =
  'plough' | 'moving' | 'choose' | 'blocked' | 'ready' | 'delivery' | 'arrived';
export interface SnowState {
  readonly phase: Phase;
  readonly side: Side;
  readonly route: Route | null;
  readonly cuts: readonly Cut[];
  readonly moving: { readonly reverse: boolean; readonly cut: Cut } | null;
  readonly stop: number;
}
export const opening: SnowState = {
  phase: 'plough',
  side: 'left',
  route: null,
  cuts: [],
  moving: null,
  stop: 0,
};
export function nextRoad(state: SnowState): Stretch | undefined {
  return state.cuts.length < 2
    ? common[state.cuts.length]
    : state.route
      ? branches[state.route][state.cuts.length - 2]
      : undefined;
}
type Action =
  | { type: 'tip'; side: Side }
  | { type: 'choose'; route: Route }
  | { type: 'push' | 'reverse' | 'settle' | 'send' | 'next' | 'replay' };
export function plough(state: SnowState, action: Action): SnowState {
  switch (action.type) {
    case 'tip':
      return state.phase === 'plough' ? { ...state, side: action.side } : state;
    case 'choose':
      return state.phase === 'choose'
        ? { ...state, route: action.route, phase: 'plough' }
        : state;
    case 'push': {
      const road = nextRoad(state);
      return state.phase === 'plough' && road
        ? {
            ...state,
            phase: 'moving',
            moving: { reverse: false, cut: { road, side: state.side } },
          }
        : state;
    }
    case 'reverse': {
      const cut = state.cuts.at(-1);
      return cut &&
        ['plough', 'choose', 'blocked', 'ready'].includes(state.phase)
        ? { ...state, phase: 'moving', moving: { reverse: true, cut } }
        : state;
    }
    case 'settle': {
      const m = state.moving;
      if (!m) return state;
      const cuts = m.reverse ? state.cuts.slice(0, -1) : [...state.cuts, m.cut],
        count = cuts.length;
      const blocked = !m.reverse && m.cut.road.door === m.cut.side;
      return {
        ...state,
        cuts,
        moving: null,
        route: count <= 2 ? null : state.route,
        phase: blocked
          ? 'blocked'
          : count === 2
            ? 'choose'
            : count === 4
              ? 'ready'
              : 'plough',
      };
    }
    case 'send':
      return state.phase === 'ready'
        ? { ...state, phase: 'delivery', stop: 0 }
        : state;
    case 'next': {
      if (state.phase !== 'delivery') return state;
      const stop = state.stop + 1;
      return {
        ...state,
        stop,
        phase: stop >= state.cuts.length ? 'arrived' : 'delivery',
      };
    }
    case 'replay':
      return state.phase === 'arrived' ? opening : state;
  }
}
