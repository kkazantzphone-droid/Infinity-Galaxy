export interface Point {
  readonly x: number;
  readonly y: number;
}

export const launch: Point = { x: 322, y: 344 };
export const farY = 85;
export const minAim = 135;
export const maxAim = 525;
export const aimStep = 12;
export const pins: readonly Point[] = [
  { x: 236, y: 140 },
  { x: 290, y: 179 },
  { x: 290, y: 105 },
  { x: 353, y: 159 },
  { x: 418, y: 123 },
];

export function clampAim(value: number) {
  return Math.min(maxAim, Math.max(minAim, value));
}

export function aimThrough(point: Point) {
  // Near the launch spot a short horizontal drag should still be controllable.
  const rise = Math.max(92, launch.y - point.y);
  return clampAim(launch.x + ((point.x - launch.x) * (launch.y - farY)) / rise);
}

export function ballAt(aim: number, progress: number): Point {
  const t = Math.max(0, Math.min(1, progress));
  return {
    x: launch.x + (aim - launch.x) * t,
    y: launch.y + (farY - launch.y) * t,
  };
}

export interface Contact {
  readonly pin: number;
  readonly at: number;
  readonly side: number;
}

export function contactsFor(aim: number, fallen: readonly number[]): Contact[] {
  const dx = aim - launch.x;
  const dy = farY - launch.y;
  const lengthSquared = dx * dx + dy * dy;
  const hits: Contact[] = [];
  for (const [pin, base] of pins.entries()) {
    if (fallen.includes(pin)) continue;
    const t =
      ((base.x - launch.x) * dx + (base.y - launch.y) * dy) / lengthSquared;
    if (t <= 0 || t >= 1) continue;
    const closest = ballAt(aim, t);
    const distanceSquared =
      (base.x - closest.x) ** 2 + (base.y - closest.y) ** 2;
    // Both the nut and the foot of the cone have width, in lane coordinates.
    const contactRadius = 17 + (base.y - farY) * 0.023;
    if (distanceSquared > contactRadius ** 2) continue;
    hits.push({
      pin,
      at: t - Math.sqrt((contactRadius ** 2 - distanceSquared) / lengthSquared),
      side: base.x < closest.x ? -1 : 1,
    });
  }
  return hits.sort((a, b) => a.at - b.at);
}

export interface AlleyState {
  readonly phase: 'aim' | 'rolling' | 'result' | 'ready' | 'festival';
  readonly aim: number;
  readonly fallen: readonly Contact[];
  readonly hits: readonly Contact[];
  readonly rolled: boolean;
}
export const opening: AlleyState = {
  phase: 'aim',
  aim: 352,
  fallen: [],
  hits: [],
  rolled: false,
};
type Action =
  | { type: 'aim'; x: number }
  | { type: 'roll' }
  | { type: 'settle' }
  | { type: 'bell' }
  | { type: 'replay' };

export function playAlley(state: AlleyState, action: Action): AlleyState {
  switch (action.type) {
    case 'aim': {
      if (state.phase !== 'aim' && state.phase !== 'result') return state;
      const aim = clampAim(action.x);
      return state.phase === 'aim' && aim === state.aim
        ? state
        : { ...state, aim, phase: 'aim', hits: [] };
    }
    case 'roll':
      return state.phase === 'aim' || state.phase === 'result'
        ? {
            ...state,
            phase: 'rolling',
            hits: contactsFor(
              state.aim,
              state.fallen.map((hit) => hit.pin),
            ),
            rolled: true,
          }
        : state;
    case 'settle': {
      if (state.phase !== 'rolling') return state;
      const fallen = [...state.fallen, ...state.hits];
      return {
        ...state,
        fallen,
        phase: fallen.length === pins.length ? 'ready' : 'result',
      };
    }
    case 'bell':
      return state.phase === 'ready' ? { ...state, phase: 'festival' } : state;
    case 'replay':
      return state.phase === 'festival' ? opening : state;
  }
}
