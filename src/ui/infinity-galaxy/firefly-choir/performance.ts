export const bells = ['star', 'moon', 'leaf'] as const;
export type Bell = (typeof bells)[number];
export const tunes: readonly (readonly Bell[])[] = [
  ['star'],
  ['moon', 'star'],
  ['leaf', 'star', 'moon'],
];

type Performance = {
  round: number;
  matched: number;
  preview: number | null;
  retry: boolean;
};
type Action = { type: 'ring'; bell: Bell } | { type: 'show' | 'advance' };
export const first: Performance = {
  round: 0,
  matched: 0,
  preview: 0,
  retry: false,
};

export function perform(state: Performance, action: Action): Performance {
  const tune = tunes[state.round];
  if (!tune) return state;
  switch (action.type) {
    case 'show':
      return { ...state, preview: 0, retry: false };
    case 'advance':
      if (state.preview === null) return state;
      return {
        ...state,
        preview: state.preview + 1 < tune.length ? state.preview + 1 : null,
      };
    case 'ring': {
      if (tune[state.matched] !== action.bell)
        return { ...state, preview: null, retry: true };
      if (state.matched + 1 === tune.length)
        return {
          ...first,
          round: state.round + 1,
          preview: state.round + 1 < tunes.length ? 0 : null,
        };
      return {
        ...state,
        matched: state.matched + 1,
        preview: null,
        retry: false,
      };
    }
  }
}
