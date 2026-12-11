export type Chime = 'triangle' | 'bell' | 'tube';
export type Piece = Chime | 'float';
export type DeckPiece = { piece: Piece; x: number; level: number };
type Phase =
  | 'aim'
  | 'lowering'
  | 'lifting'
  | 'carry'
  | 'placing'
  | 'returning'
  | 'ready'
  | 'sunrise';
type Result =
  'start' | 'caught' | 'empty' | 'float' | 'dropped' | 'occupied' | 'hung';
export const hooks = [70, 81, 92] as const;
export const hookY = 55;
export const raisedY = 29;
const reach = 4.5;
type Rack = readonly [Chime | null, Chime | null, Chime | null];
export interface CraneState {
  x: number;
  contactY: number;
  phase: Phase;
  result: Result;
  load: Chime | null;
  deck: readonly DeckPiece[];
  rack: Rack;
}
export const opening: CraneState = {
  x: 24,
  contactY: raisedY,
  phase: 'aim',
  result: 'start',
  load: null,
  deck: [
    { piece: 'triangle', x: 24, level: 0 },
    { piece: 'float', x: 36, level: 0 },
    { piece: 'bell', x: 48, level: 0 },
    { piece: 'tube', x: 60, level: 0 },
  ],
  rack: [null, null, null],
};
export const deckY = (level: number) => 73 - 9 * level;
export const canTravel = (p: Phase) => p === 'aim' || p === 'carry';
export const isHoisting = (p: Phase) =>
  p === 'lowering' || p === 'lifting' || p === 'placing' || p === 'returning';
export function deckTop(
  deck: readonly DeckPiece[],
  x: number,
): DeckPiece | undefined {
  let best: DeckPiece | undefined;
  for (const item of deck) {
    const distance = Math.abs(x - item.x);
    if (distance > reach) continue;
    if (
      !best ||
      distance < Math.abs(x - best.x) ||
      (item.x === best.x && item.level > best.level)
    )
      best = item;
  }
  return best;
}
export function hookAt(x: number) {
  return hooks.findIndex((peg) => Math.abs(x - peg) <= reach);
}
export function craneCue(state: CraneState) {
  if (state.phase === 'aim' && state.result === 'start') return 'magnet';
  if (state.phase !== 'carry') return;
  const aligned = hookAt(state.x);
  if (aligned >= 0 && !state.rack[aligned]) return 'magnet';
  let nearest: number | undefined;
  let distance = Infinity;
  hooks.forEach((x, index) => {
    const gap = Math.abs(x - state.x);
    if (!state.rack[index] && gap < distance) {
      nearest = index;
      distance = gap;
    }
  });
  return nearest;
}
function nudge(state: CraneState, step: number) {
  const landmarks = state.load ? hooks : state.deck.map((item) => item.x);
  let next = state.x + step;
  for (const x of landmarks) {
    if (step > 0 ? x > state.x && x < next : x < state.x && x > next) next = x;
  }
  return next;
}
export type CraneAction =
  | { type: 'point'; x: number }
  | { type: 'left' | 'right' | 'magnet' | 'advance' | 'breeze' | 'replay' };
export function workCrane(state: CraneState, action: CraneAction): CraneState {
  switch (action.type) {
    case 'replay':
      return state.phase === 'sunrise' ? opening : state;
    case 'breeze':
      return state.phase === 'ready' ? { ...state, phase: 'sunrise' } : state;
    case 'left':
    case 'right':
    case 'point': {
      if (!canTravel(state.phase)) return state;
      const position =
        action.type === 'point'
          ? action.x
          : nudge(state, action.type === 'left' ? -6 : 6);
      if (!Number.isFinite(position)) return state;
      const x = Math.max(20, Math.min(94, Math.round(position * 10) / 10));
      return x === state.x ? state : { ...state, x };
    }
    case 'magnet': {
      if (!canTravel(state.phase)) return state;
      const top = deckTop(state.deck, state.x);
      if (!state.load)
        return {
          ...state,
          x: top?.x ?? state.x,
          contactY: top ? deckY(top.level) : 84,
          phase: 'lowering',
        };
      const peg = hookAt(state.x);
      const hookX = hooks[peg];
      if (hookX !== undefined && !state.rack[peg])
        return { ...state, x: hookX, contactY: hookY, phase: 'placing' };
      // Releasing on the workbench places the chime on top of anything already there.
      return {
        ...state,
        x: top?.x ?? state.x,
        contactY: deckY(top ? top.level + 1 : 0),
        phase: 'placing',
      };
    }
    case 'advance': {
      if (state.phase === 'lowering') {
        const top = deckTop(state.deck, state.x);
        if (!top || top.piece === 'float')
          return {
            ...state,
            phase: 'lifting',
            result: top ? 'float' : 'empty',
          };
        return {
          ...state,
          load: top.piece,
          deck: state.deck.filter((item) => item !== top),
          phase: 'lifting',
          result: 'caught',
        };
      }
      if (state.phase === 'lifting')
        return { ...state, phase: state.load ? 'carry' : 'aim' };
      if (state.phase === 'placing' && state.load) {
        const peg = hookAt(state.x);
        if (peg >= 0 && !state.rack[peg] && state.x === hooks[peg]) {
          const rack: [Chime | null, Chime | null, Chime | null] = [
            ...state.rack,
          ];
          rack[peg] = state.load;
          return {
            ...state,
            rack,
            load: null,
            phase: 'returning',
            result: 'hung',
          };
        }
        const top = deckTop(state.deck, state.x);
        const piece = {
          piece: state.load,
          x: state.x,
          level: top ? top.level + 1 : 0,
        };
        return {
          ...state,
          deck: [...state.deck, piece],
          load: null,
          phase: 'returning',
          result: peg >= 0 && state.rack[peg] ? 'occupied' : 'dropped',
        };
      }
      if (state.phase === 'returning')
        return { ...state, phase: state.rack.every(Boolean) ? 'ready' : 'aim' };
      return state;
    }
  }
}
