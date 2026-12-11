export type Gutter = 'upper' | 'lower';
export type Tilt = 'left' | 'right';
export type Phase = 'aim' | 'flow' | 'puddle' | 'wheel' | 'pond';
export interface WaterState {
  round: 1 | 2;
  upper: Tilt;
  lower: Tilt;
  phase: Phase;
}
export type Point = { x: number; y: number };
type Action = Gutter | 'release' | 'arrive' | 'finish' | 'replay';

export const opening: WaterState = {
  round: 1,
  upper: 'left',
  lower: 'right',
  phase: 'aim',
};

export function spout(round: WaterState['round']): Point {
  return { x: round === 1 ? 422 : 220, y: 58 };
}

export function gutterSegment(gutter: Gutter, tilt: Tilt) {
  const [left, right, center] =
    gutter === 'upper'
      ? ([140, 325, 124] as const)
      : ([268, 455, 228] as const);
  const rise = tilt === 'left' ? 20 : -20;
  return {
    left: { x: left, y: center + rise },
    right: { x: right, y: center - rise },
  };
}

export function waterRoute(state: WaterState) {
  const source = spout(state.round);
  const points = [source];
  let x = source.x;
  let lastGutter: Gutter = 'upper';
  for (const gutter of ['upper', 'lower'] as const) {
    const segment = gutterSegment(gutter, state[gutter]);
    const { left, right } = segment;
    if (x < left.x || x > right.x) continue;
    const fraction = (x - left.x) / (right.x - left.x);
    points.push(
      { x, y: left.y + (right.y - left.y) * fraction },
      segment[state[gutter]],
    );
    x = segment[state[gutter]].x;
    lastGutter = gutter;
  }
  const wheel = x === 268;
  points.push({ x, y: wheel ? 282 : 342 });
  return { points, wheel, cue: wheel ? ('release' as const) : lastGutter };
}

export function guideWater(state: WaterState, action: Action): WaterState {
  const canAim = state.phase === 'aim' || state.phase === 'puddle';
  switch (action) {
    case 'upper':
    case 'lower':
      return canAim
        ? {
            ...state,
            [action]: state[action] === 'left' ? 'right' : 'left',
            phase: 'aim',
          }
        : state;
    case 'release':
      return canAim ? { ...state, phase: 'flow' } : state;
    case 'arrive':
      return state.phase === 'flow'
        ? { ...state, phase: waterRoute(state).wheel ? 'wheel' : 'puddle' }
        : state;
    case 'finish':
      if (state.phase !== 'wheel') return state;
      return state.round === 1
        ? { ...state, round: 2, phase: 'aim' }
        : { ...state, phase: 'pond' };
    case 'replay':
      return state.phase === 'pond' ? opening : state;
  }
}
