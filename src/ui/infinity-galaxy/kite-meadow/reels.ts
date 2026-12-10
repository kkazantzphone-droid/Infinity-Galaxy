export type Kite = 0 | 1 | 2 | 3;
export type Pair = 0 | 1 | 2;
export type ReelOrder = readonly [Kite, Kite, Kite, Kite];

export const sky: ReelOrder = [0, 1, 2, 3];
export const neighbors = [0, 1, 2] as const;
export const rightNeighbor = [1, 2, 3] as const;
export interface MeadowState {
  readonly reels: ReelOrder;
  readonly previous: MeadowState | null;
  readonly flying: boolean;
}
export const opening: MeadowState = {
  reels: [2, 0, 3, 1],
  previous: null,
  flying: false,
};

// Two strings cross exactly when their ends appear in opposite orders on
// the upper and lower rails.
export function crossings(reels: ReelOrder) {
  let total = 0;
  for (const [left, kite] of reels.entries()) {
    for (const other of reels.slice(left + 1)) {
      if (kite > other) total++;
    }
  }
  return total;
}

export function suggestedPair(reels: ReelOrder): Pair | undefined {
  return neighbors.find((slot) => reels[slot] > reels[rightNeighbor[slot]]);
}

type Action =
  | { readonly type: 'swap'; readonly pair: Pair }
  | { readonly type: 'undo' | 'rise' | 'replay' };
export function windLines(state: MeadowState, action: Action): MeadowState {
  switch (action.type) {
    case 'undo':
      return state.previous ?? state;
    case 'replay':
      return state.flying ? opening : state;
    case 'rise':
      return !state.flying && crossings(state.reels) === 0
        ? { ...state, flying: true }
        : state;
    case 'swap': {
      if (state.flying || crossings(state.reels) === 0) return state;
      const { pair } = action;
      const right = rightNeighbor[pair];
      const reels: [Kite, Kite, Kite, Kite] = [...state.reels];
      [reels[pair], reels[right]] = [reels[right], reels[pair]];
      return { reels, previous: state, flying: false };
    }
  }
}
