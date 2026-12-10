export const acts = {
  rabbit: { start: 2, target: 1, next: 'leaf' },
  leaf: { start: 2, target: 3, next: 'bird' },
  bird: { start: 3, target: 2, next: 'curtain' },
} as const;

export type Puppet = keyof typeof acts;
export type Scene = Puppet | 'curtain' | 'applause';
export type Distance = 1 | 2 | 3;
export type TheatreAction = 'nearer' | 'farther' | 'match' | 'pull';

export interface TheatreState {
  readonly scene: Scene;
  readonly distance: Distance;
  readonly retry: boolean;
}

export const opening: TheatreState = {
  scene: 'rabbit',
  distance: acts.rabbit.start,
  retry: false,
};

export function nextCue(state: TheatreState): TheatreAction | null {
  if (state.scene === 'applause') return null;
  if (state.scene === 'curtain') return 'pull';
  const { target } = acts[state.scene];
  if (state.distance === target) return 'match';
  return state.distance > target ? 'nearer' : 'farther';
}

export function stageAction(
  state: TheatreState,
  action: TheatreAction,
): TheatreState {
  if (state.scene === 'applause') return state;
  if (state.scene === 'curtain')
    return action === 'pull' ? { ...state, scene: 'applause' } : state;
  const { target, next } = acts[state.scene];
  switch (action) {
    case 'nearer':
      if (state.distance === 1) return state;
      return { ...state, distance: state.distance === 3 ? 2 : 1, retry: false };
    case 'farther':
      if (state.distance === 3) return state;
      return { ...state, distance: state.distance === 1 ? 2 : 3, retry: false };
    case 'match':
      if (target !== state.distance) return { ...state, retry: true };
      return {
        scene: next,
        distance: next === 'curtain' ? state.distance : acts[next].start,
        retry: false,
      };
    case 'pull':
      return state;
  }
}
