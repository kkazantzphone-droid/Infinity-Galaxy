export type Slide = 'turtle' | 'seahorse';
export type Setup = { u: number; turned: boolean };
export type Point = { x: number; y: number };
export const focalLength = 69,
  aperture = 32,
  screen = 410,
  axis = 226;
export const objectX: Record<Slide, number> = { turtle: 90, seahorse: 108 };
export const initial: Record<Slide, Setup> = {
  turtle: { u: 160, turned: false },
  seahorse: { u: 152, turned: false },
};
export const placed = (u: number) => Math.min(250, Math.max(76, u));
export function projection(slide: Slide, setup: Setup) {
  const u = setup.u,
    travel = screen - objectX[slide] - u;
  const imageDistance = (focalLength * u) / (u - focalLength);
  const scale = travel / u;
  const spread = aperture * Math.abs(1 - travel / imageDistance);
  return {
    scale,
    spread,
    imageDistance,
    sharp: spread <= 1.9,
    angle: setup.turned ? 0 : 180,
  };
}
export function rays(slide: Slide, setup: Setup): [Point[], Point[]] {
  const { scale, imageDistance } = projection(slide, setup),
    x = objectX[slide],
    lx = x + setup.u;
  const objectHeight = setup.turned ? 12 : -12,
    travel = screen - lx;
  const cross = -objectHeight * scale;
  const path = (height: number) => [
    { x, y: axis + objectHeight },
    { x: lx, y: axis + height },
    { x: screen, y: axis + cross + height * (1 - travel / imageDistance) },
  ];
  return [path(-aperture), path(aperture)];
}
export function marks(slide: Slide) {
  const length = screen - objectX[slide];
  const halfDifference =
    Math.sqrt(length * length - 4 * length * focalLength) / 2;
  return [length / 2 - halfDifference, length / 2 + halfDifference] as const;
}
export type Result = 'ready' | 'blur' | 'upside-down' | 'lit';
export type State = {
  phase: 'bench' | 'lit' | 'nursery';
  slide: Slide;
  setups: Record<Slide, Setup>;
  earned: Partial<Record<Slide, Setup>>;
  result: Result;
};
export const opening: State = {
  phase: 'bench',
  slide: 'turtle',
  setups: initial,
  earned: {},
  result: 'ready',
};
type Action =
  | { type: 'place'; u: number }
  | { type: 'choose'; slide: Slide }
  | { type: 'turn' | 'light' | 'next' | 'show' | 'replay' | 'hint' };
export function play(s: State, action: Action): State {
  const current = s.setups[s.slide];
  switch (action.type) {
    case 'choose':
      return s.phase === 'bench' && !s.earned[action.slide]
        ? { ...s, slide: action.slide, result: 'ready' }
        : s;
    case 'place':
    case 'turn':
    case 'hint': {
      if (s.phase !== 'bench') return s;
      const [near, far] = marks(s.slide);
      const target =
        Math.abs(current.u - near) < Math.abs(current.u - far) ? near : far;
      const next =
        action.type === 'place'
          ? { ...current, u: placed(action.u) }
          : action.type === 'turn'
            ? { ...current, turned: !current.turned }
            : { ...current, u: target };
      return {
        ...s,
        result: 'ready',
        setups: { ...s.setups, [s.slide]: next },
      };
    }
    case 'light': {
      if (s.phase !== 'bench') return s;
      const p = projection(s.slide, current);
      if (!p.sharp) return { ...s, result: 'blur' };
      if (p.angle !== 0) return { ...s, result: 'upside-down' };
      return {
        ...s,
        phase: 'lit',
        result: 'lit',
        earned: { ...s.earned, [s.slide]: current },
      };
    }
    case 'next': {
      const slide = s.slide === 'turtle' ? 'seahorse' : 'turtle';
      return s.phase === 'lit' && !s.earned[slide]
        ? { ...s, phase: 'bench', slide, result: 'ready' }
        : s;
    }
    case 'show':
      return s.phase === 'lit' && s.earned.turtle && s.earned.seahorse
        ? { ...s, phase: 'nursery' }
        : s;
    case 'replay':
      return s.phase === 'nursery' ? opening : s;
  }
}
