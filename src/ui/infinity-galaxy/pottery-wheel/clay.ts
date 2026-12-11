export type Order = 'bowl' | 'jar';
export type Band = 'rim' | 'belly' | 'foot';
export type Profile = Readonly<Record<Band, number>>;
export const orders: readonly Order[] = ['bowl', 'jar'];
export const bands: readonly Band[] = ['rim', 'belly', 'foot'];
export const targets: Readonly<Record<Order, Profile>> = {
  bowl: { rim: 105, belly: 88, foot: 43 },
  jar: { rim: 46, belly: 96, foot: 54 },
};
const slack: Profile = { rim: 12, belly: 12, foot: 12 };
export const widthStep = 12;
export const freshClay: Profile = { rim: 70, belly: 58, foot: 70 };
export const limitWidth = (n: number) =>
  Math.max(28, Math.min(124, Math.round(n)));
export const levels: Readonly<Record<Order, Profile>> = {
  bowl: { rim: -137, belly: -83, foot: -15 },
  jar: { rim: -191, belly: -108, foot: -15 },
};
export function withinOrder(order: Order, clay: Profile, band: Band) {
  const tolerance = order === 'jar' && band !== 'belly' ? 10 : slack[band];
  return Math.abs(clay[band] - targets[order][band]) <= tolerance;
}
export function silhouette(order: Order, clay: Profile) {
  const { rim: r, belly: b, foot: f } = clay,
    { rim: y, belly: m, foot: k } = levels[order];
  const neck = order === 'jar' ? r * 0.88 : r;
  const shoulder = order === 'jar' ? m - 40 : y + 18;
  return [
    `M${-r} ${y} Q${-r - 3} ${y + 8} ${-neck} ${y + 13}`,
    `C${-neck} ${shoulder} ${-b} ${m - 28} ${-b} ${m}`,
    `C${-b} ${m + 31} ${-f} ${k - 18} ${-f} ${k}`,
    `Q${-f - 1} -5 ${-f} -2 Q0 5 ${f} -2 Q${f + 1} -5 ${f} ${k}`,
    `C${f} ${k - 18} ${b} ${m + 31} ${b} ${m}`,
    `C${b} ${m - 28} ${neck} ${shoulder} ${neck} ${y + 13}`,
    `Q${r + 3} ${y + 8} ${r} ${y} Q0 ${y - 11} ${-r} ${y} Z`,
  ].join(' ');
}
interface Vessel {
  readonly clay: Profile;
  readonly undo: readonly Profile[];
  readonly fired: boolean;
}
export interface WheelState {
  readonly pots: Readonly<Record<Order, Vessel>>;
  readonly active: Order | null;
  readonly lastFired: Order | null;
  readonly band: Band;
  readonly phase: 'choose' | 'shape' | 'review' | 'ready' | 'market';
  readonly feedback: 'none' | 'retry' | 'match';
}
const fresh: Vessel = { clay: freshClay, undo: [], fired: false };
export const opening: WheelState = {
  pots: { bowl: fresh, jar: fresh },
  active: null,
  lastFired: null,
  band: 'rim',
  phase: 'choose',
  feedback: 'none',
};
type Action =
  | { type: 'order'; order: Order }
  | { type: 'band'; band: Band }
  | { type: 'shape'; band: Band; width: number }
  | { type: 'undo' }
  | { type: 'check' }
  | { type: 'fire' }
  | { type: 'market' }
  | { type: 'replay' };
export function turnWheel(state: WheelState, action: Action): WheelState {
  if (action.type === 'replay')
    return state.phase === 'market' ? opening : state;
  if (action.type === 'market')
    return state.phase === 'ready' ? { ...state, phase: 'market' } : state;
  if (action.type === 'order')
    return state.pots[action.order].fired
      ? state
      : {
          ...state,
          active: action.order,
          band: 'rim',
          phase: 'shape',
          feedback: 'none',
        };
  const active = state.active;
  if (!active) return state;
  const pot = state.pots[active];
  const put = (v: Vessel) => ({ ...state.pots, [active]: v });
  switch (action.type) {
    case 'band':
      return { ...state, band: action.band };
    case 'shape': {
      const width = limitWidth(action.width);
      if (width === pot.clay[action.band]) return state;
      return {
        ...state,
        pots: put({
          ...pot,
          clay: { ...pot.clay, [action.band]: width },
          undo: [...pot.undo.slice(-39), pot.clay],
        }),
        band: action.band,
        phase: 'shape',
        feedback: 'none',
      };
    }
    case 'undo': {
      const previous = pot.undo.at(-1);
      if (!previous) return state;
      return {
        ...state,
        pots: put({ ...pot, clay: previous, undo: pot.undo.slice(0, -1) }),
        phase: 'shape',
        feedback: 'none',
      };
    }
    case 'check': {
      const miss = bands.find((band) => !withinOrder(active, pot.clay, band));
      return miss
        ? { ...state, phase: 'shape', feedback: 'retry', band: miss }
        : { ...state, phase: 'review', feedback: 'match' };
    }
    case 'fire': {
      if (state.phase !== 'review') return state;
      const pots = put({ ...pot, fired: true, undo: [] });
      return {
        ...state,
        pots,
        active: null,
        lastFired: active,
        phase: orders.every((o) => pots[o].fired) ? 'ready' : 'choose',
        feedback: 'none',
      };
    }
  }
}
