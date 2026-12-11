export type Treat = 'pear' | 'raspberry' | 'honey-cake';
export type Slot = 0 | 1 | 2 | 3 | 4 | 5;
export const places = [0, 1, 2, 3, 4, 5] as const;
type Deal = readonly [Treat, Treat, Treat, Treat, Treat, Treat];
const deals: readonly [Deal, Deal, Deal] = [
  ['pear', 'raspberry', 'honey-cake', 'raspberry', 'pear', 'honey-cake'],
  ['honey-cake', 'pear', 'raspberry', 'pear', 'raspberry', 'honey-cake'],
  ['raspberry', 'honey-cake', 'pear', 'pear', 'honey-cake', 'raspberry'],
];
export interface PicnicState {
  deal: 0 | 1 | 2;
  open: readonly Slot[];
  served: readonly Treat[];
  started: boolean;
  phase: 'choose' | 'one' | 'mismatch' | 'pair' | 'ready' | 'picnic';
}
export const opening: PicnicState = {
  deal: 0,
  open: [],
  served: [],
  started: false,
  phase: 'choose',
};
export type PicnicAction =
  | { type: 'open'; slot: Slot }
  | { type: 'close' }
  | { type: 'serve' }
  | { type: 'replay' };
export function basketAt(state: PicnicState, slot: Slot) {
  const treat = deals[state.deal][slot];
  if (state.served.includes(treat)) return { state: 'matched', treat } as const;
  if (state.open.includes(slot)) return { state: 'open', treat } as const;
  return { state: 'closed' } as const;
}
export function liftLid(state: PicnicState, action: PicnicAction): PicnicState {
  if (action.type === 'replay') {
    if (state.phase !== 'picnic') return state;
    return {
      ...opening,
      deal: state.deal === 0 ? 1 : state.deal === 1 ? 2 : 0,
    };
  }
  if (action.type === 'serve')
    return state.phase === 'ready' ? { ...state, phase: 'picnic' } : state;
  if (state.phase === 'ready' || state.phase === 'picnic') return state;
  if (action.type === 'close')
    return state.open.length ? { ...state, open: [], phase: 'choose' } : state;
  const { slot } = action;
  const basket = basketAt(state, slot);
  if (basket.state === 'matched') return state;
  if (basket.state === 'open') return { ...state, open: [], phase: 'choose' };
  const first = state.open[0];
  if (state.open.length !== 1 || first === undefined) {
    return { ...state, open: [slot], phase: 'one', started: true };
  }
  const treat = deals[state.deal][slot];
  if (deals[state.deal][first] !== treat)
    return { ...state, open: [first, slot], phase: 'mismatch' };
  const served = [...state.served, treat];
  return {
    ...state,
    open: [],
    served,
    phase: served.length === 3 ? 'ready' : 'pair',
  };
}

export function nextBasket(state: PicnicState, slot: Slot, step: number): Slot {
  for (let distance = 1; distance < places.length; distance++) {
    const index =
      (((slot + step * distance) % places.length) + places.length) %
      places.length;
    const other = places[index];
    if (other !== undefined && basketAt(state, other).state !== 'matched')
      return other;
  }
  return slot;
}
