export type Pigment = 'blue' | 'yellow' | 'red';
export type Colour = Pigment | 'white' | 'green' | 'orange' | 'purple';
export type Boat = 0 | 1 | 2;
export const boats = [0, 1, 2] as const;
export const pigments = ['blue', 'yellow', 'red'] as const;
export const orders: readonly [
  readonly [Pigment, Pigment],
  readonly [Pigment, Pigment],
  readonly [Pigment, Pigment],
] = [
  ['blue', 'yellow'],
  ['yellow', 'red'],
  ['blue', 'red'],
];
export function colourOf(dyes: readonly Pigment[]): Colour {
  const [first, second] = dyes;
  if (!first) return 'white';
  if (!second || first === second) return first;
  if (!dyes.includes('red')) return 'green';
  return dyes.includes('yellow') ? 'orange' : 'purple';
}
export interface Sail {
  dyes: readonly Pigment[];
  hoisted: boolean;
}
export interface LoftState {
  sails: readonly [Sail, Sail, Sail];
  selected: Boat | null;
  motion: 'rest' | 'dipping' | 'lifting' | 'fleet';
  pending: Pigment | null;
  same: boolean;
}
export const opening: LoftState = {
  sails: [
    { dyes: [], hoisted: false },
    { dyes: [], hoisted: false },
    { dyes: [], hoisted: false },
  ],
  selected: null,
  motion: 'rest',
  pending: null,
  same: false,
};
export function loftPhase(state: LoftState) {
  if (state.motion !== 'rest') return state.motion;
  if (state.selected === null)
    return state.sails.every((s) => s.hoisted) ? 'ready' : 'choose';
  const { dyes } = state.sails[state.selected];
  if (!dyes.length) return 'white';
  if (dyes.length === 1) return 'one';
  return orders[state.selected].every((dye) => dyes.includes(dye))
    ? 'match'
    : 'wrong';
}
type Action =
  | { type: 'boat'; boat: Boat }
  | { type: 'dye'; pigment: Pigment }
  | { type: 'advance' | 'rinse' | 'hoist' | 'launch' | 'replay' };
function replaceSail(state: LoftState, boat: Boat, sail: Sail) {
  const sails: [Sail, Sail, Sail] = [...state.sails];
  sails[boat] = sail;
  return sails;
}
export function workSail(state: LoftState, action: Action): LoftState {
  if (action.type === 'replay')
    return state.motion === 'fleet' ? opening : state;
  const selected = state.selected;
  if (action.type === 'advance') {
    if (state.motion === 'lifting')
      return { ...state, motion: 'rest', pending: null };
    if (state.motion !== 'dipping' || !state.pending || selected === null)
      return state;
    const sail = state.sails[selected];
    return {
      ...state,
      sails: replaceSail(state, selected, {
        ...sail,
        dyes: [...sail.dyes, state.pending],
      }),
      motion: 'lifting',
    };
  }
  if (state.motion !== 'rest') return state;
  if (action.type === 'launch')
    return loftPhase(state) === 'ready' ? { ...state, motion: 'fleet' } : state;
  if (action.type === 'boat')
    return state.sails[action.boat].hoisted
      ? state
      : { ...state, selected: action.boat, same: false };
  if (selected === null) return state;
  const sail = state.sails[selected];
  switch (action.type) {
    case 'dye':
      if (sail.dyes.length >= 2) return state;
      if (sail.dyes.includes(action.pigment)) return { ...state, same: true };
      return {
        ...state,
        pending: action.pigment,
        motion: 'dipping',
        same: false,
      };
    case 'rinse':
      return sail.dyes.length
        ? {
            ...state,
            sails: replaceSail(state, selected, { dyes: [], hoisted: false }),
            same: false,
          }
        : state;
    case 'hoist':
      return loftPhase(state) === 'match'
        ? {
            ...state,
            sails: replaceSail(state, selected, { ...sail, hoisted: true }),
            selected: null,
            same: false,
          }
        : state;
  }
}
