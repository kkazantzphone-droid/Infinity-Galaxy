export type Friend = 'squirrel' | 'kingfisher' | 'badger';
export type Direction = 'left' | 'right' | 'up' | 'down';
export type Point = { x: number; y: number };
export type Crop = { left: number; top: number; width: number; height: number };
type Animal = { name: Friend; face: Crop; clue: Crop };

// Percentages of the uncropped 3:2 clearing painting.
export const animals: readonly [Animal, Animal, Animal] = [
  {
    name: 'squirrel',
    face: { left: 23, top: 9, width: 8, height: 15.5 },
    clue: { left: 12.5, top: 3.5, width: 22, height: 27.5 },
  },
  {
    name: 'kingfisher',
    face: { left: 71.5, top: 10.8, width: 11.5, height: 8.2 },
    clue: { left: 68, top: 8.3, width: 21, height: 26.25 },
  },
  {
    name: 'badger',
    face: { left: 67.2, top: 50.7, width: 15.3, height: 21.3 },
    clue: { left: 62.5, top: 49, width: 25, height: 31.25 },
  },
];

export interface Snapshot {
  friend: Friend;
  crop: Crop;
}
export interface CameraState {
  aim: Point;
  subject: 0 | 1 | 2;
  phase: 'aim' | 'miss' | 'photo' | 'portrait';
  photos: readonly Snapshot[];
  moved: boolean;
}
export const opening: CameraState = {
  aim: { x: 50, y: 76 },
  subject: 0,
  phase: 'aim',
  photos: [],
  moved: false,
};
const frame = { width: 32, height: 40 };
const nudge = 8;
export function sight(aim: Point): Crop {
  return {
    left: aim.x - frame.width / 2,
    top: aim.y - frame.height / 2,
    ...frame,
  };
}
function position(x: number, y: number): Point {
  return {
    x: Math.max(frame.width / 2, Math.min(100 - frame.width / 2, x)),
    y: Math.max(frame.height / 2, Math.min(100 - frame.height / 2, y)),
  };
}
function includesFace(crop: Crop, face: Crop) {
  const width =
    Math.min(crop.left + crop.width, face.left + face.width) -
    Math.max(crop.left, face.left);
  const height =
    Math.min(crop.top + crop.height, face.top + face.height) -
    Math.max(crop.top, face.top);
  return (
    Math.max(0, width) * Math.max(0, height) >= face.width * face.height * 0.55
  );
}
export function friendInFrame(aim: Point) {
  const crop = sight(aim);
  return animals.find((animal) => includesFace(crop, animal.face))?.name;
}
const deltas: Record<Direction, Point> = {
  left: { x: -nudge, y: 0 },
  right: { x: nudge, y: 0 },
  up: { x: 0, y: -nudge },
  down: { x: 0, y: nudge },
};
export type CameraAction =
  | { type: 'point'; point: Point }
  | { type: 'nudge'; direction: Direction }
  | { type: 'shutter' }
  | { type: 'develop' }
  | { type: 'replay' };
export function takePicture(
  state: CameraState,
  action: CameraAction,
): CameraState {
  if (action.type === 'replay')
    return state.phase === 'portrait' ? opening : state;
  if (action.type === 'develop') {
    if (state.phase !== 'photo') return state;
    if (state.subject === 2) return { ...state, phase: 'portrait' };
    return {
      ...state,
      subject: state.subject === 0 ? 1 : 2,
      phase: 'aim',
      moved: false,
    };
  }
  if (state.phase !== 'aim' && state.phase !== 'miss') return state;
  if (action.type === 'shutter') {
    const animal = animals[state.subject];
    const crop = sight(state.aim);
    if (!includesFace(crop, animal.face)) return { ...state, phase: 'miss' };
    return {
      ...state,
      phase: 'photo',
      photos: [...state.photos, { friend: animal.name, crop }],
    };
  }
  const aim =
    action.type === 'point'
      ? position(action.point.x, action.point.y)
      : position(
          state.aim.x + deltas[action.direction].x,
          state.aim.y + deltas[action.direction].y,
        );
  return { ...state, aim, moved: true, phase: 'aim' };
}
