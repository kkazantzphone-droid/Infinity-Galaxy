export type WaterLevel = 0 | 1 | 2;
export type Gate = 'low' | 'high';
export type BoatPosition = 'low-reach' | 'chamber' | 'village';
export type LockAction = 'lower' | 'raise' | Gate | 'sail' | 'replay';
export type LockCue =
  | 'none'
  | 'close-gate'
  | 'match-water'
  | 'water-limit'
  | 'open-low-gate'
  | 'open-high-gate';

export interface LockState {
  readonly level: WaterLevel;
  readonly openGate: Gate | null;
  readonly boat: BoatPosition;
  readonly cue: LockCue;
}

export const opening: LockState = {
  level: 1,
  openGate: null,
  boat: 'low-reach',
  cue: 'none',
};

export function boatWaterLevel(state: LockState): WaterLevel {
  if (state.boat === 'low-reach') return 0;
  if (state.boat === 'village') return 2;
  return state.level;
}

export function workLock(state: LockState, action: LockAction): LockState {
  if (action === 'replay') return opening;
  if (state.boat === 'village') return state;

  if (action === 'low' || action === 'high') {
    if (state.openGate === action)
      return { ...state, openGate: null, cue: 'none' };
    if (state.openGate !== null) return { ...state, cue: 'close-gate' };
    const outsideLevel = action === 'low' ? 0 : 2;
    if (state.level !== outsideLevel) return { ...state, cue: 'match-water' };
    return { ...state, openGate: action, cue: 'none' };
  }

  if (action === 'sail') {
    if (state.boat === 'low-reach') {
      if (state.openGate !== 'low') return { ...state, cue: 'open-low-gate' };
      return { ...state, boat: 'chamber', cue: 'none' };
    }
    if (state.openGate !== 'high') return { ...state, cue: 'open-high-gate' };
    return { ...state, boat: 'village', cue: 'none' };
  }

  if (state.openGate !== null) return { ...state, cue: 'close-gate' };
  if (action === 'raise') {
    if (state.level === 2) return { ...state, cue: 'water-limit' };
    return { ...state, level: state.level === 0 ? 1 : 2, cue: 'none' };
  }
  if (state.level === 0) return { ...state, cue: 'water-limit' };
  return { ...state, level: state.level === 2 ? 1 : 0, cue: 'none' };
}
