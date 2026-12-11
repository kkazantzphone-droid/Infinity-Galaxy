export type Legs = 'tuck' | 'spring' | 'stretch';
export const legs = ['tuck', 'spring', 'stretch'] as const;
export interface Pose {
  readonly x: number;
  readonly y: number;
  readonly legs: Legs;
}
export interface Zone {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}
export const firstPose: Pose = { x: 46, y: 115, legs: 'tuck' };
export const stepSize = 12;
export const filmLength = 4;
export function place(pose: Pose, x: number, y: number): Pose {
  return {
    ...pose,
    x: Math.round(Math.min(278, Math.max(22, x))),
    y: Math.round(Math.min(127, Math.max(31, y))),
  };
}
export function nextZone(frames: readonly Pose[]): Zone {
  const prev = frames.at(-1) ?? firstPose;
  switch (frames.length) {
    case 0:
      return { left: 22, right: 83, top: 97, bottom: 127 };
    case 1:
      return {
        left: Math.max(74, prev.x + 22),
        right: Math.min(170, prev.x + 124),
        top: 35,
        bottom: Math.min(88, prev.y - 18),
      };
    case 2:
      return {
        left: Math.max(145, prev.x + 22),
        right: Math.min(240, prev.x + 125),
        top: 31,
        bottom: 96,
      };
    default:
      return {
        left: Math.max(218, prev.x + 16),
        right: Math.min(278, prev.x + 125),
        top: 99,
        bottom: 127,
      };
  }
}
export function adjustment(frames: readonly Pose[], pose: Pose) {
  const z = nextZone(frames);
  if (
    pose.x < z.left ||
    pose.x > z.right ||
    pose.y < z.top ||
    pose.y > z.bottom
  )
    return 'position';
  return frames.length === 1 && pose.legs === frames[0]?.legs ? 'legs' : 'none';
}
export interface FilmState {
  readonly frames: readonly Pose[];
  readonly pose: Pose;
  readonly phase: 'pose' | 'retry' | 'ready' | 'screening';
  readonly issue: 'none' | 'position' | 'legs';
  readonly index: number;
  readonly playing: boolean;
  readonly watched: boolean;
}
export const opening: FilmState = {
  frames: [],
  pose: firstPose,
  phase: 'pose',
  issue: 'none',
  index: 0,
  playing: false,
  watched: false,
};
type Action =
  | { type: 'place'; x: number; y: number }
  | { type: 'leg'; legs: Legs }
  | { type: 'record' }
  | { type: 'retake' }
  | { type: 'project' }
  | { type: 'step'; by: number }
  | { type: 'play' }
  | { type: 'tick' }
  | { type: 'replay' };
export function makeFilm(state: FilmState, action: Action): FilmState {
  const editing = state.phase === 'pose' || state.phase === 'retry';
  switch (action.type) {
    case 'place':
      return editing
        ? {
            ...state,
            pose: place(state.pose, action.x, action.y),
            phase: 'pose',
            issue: 'none',
          }
        : state;
    case 'leg':
      return editing
        ? {
            ...state,
            pose: { ...state.pose, legs: action.legs },
            phase: 'pose',
            issue: 'none',
          }
        : state;
    case 'record': {
      if (!editing) return state;
      const issue = adjustment(state.frames, state.pose);
      if (issue !== 'none') return { ...state, phase: 'retry', issue };
      const frames = [...state.frames, state.pose];
      return {
        ...state,
        frames,
        issue: 'none',
        phase: frames.length === filmLength ? 'ready' : 'pose',
      };
    }
    case 'retake': {
      const last = state.frames.at(-1);
      return last && state.phase !== 'screening'
        ? {
            ...state,
            frames: state.frames.slice(0, -1),
            pose: last,
            phase: 'pose',
            issue: 'none',
          }
        : state;
    }
    case 'project':
      return state.phase === 'ready'
        ? {
            ...state,
            phase: 'screening',
            index: 0,
            playing: false,
            watched: false,
          }
        : state;
    case 'step': {
      if (state.phase !== 'screening') return state;
      const index =
        (((state.index + action.by) % filmLength) + filmLength) % filmLength;
      return {
        ...state,
        index,
        playing: false,
        watched: state.watched || index === filmLength - 1,
      };
    }
    case 'play':
      return state.phase === 'screening'
        ? { ...state, index: 0, playing: true }
        : state;
    case 'tick': {
      if (!state.playing || state.phase !== 'screening') return state;
      const index = Math.min(filmLength - 1, state.index + 1);
      return {
        ...state,
        index,
        playing: index < filmLength - 1,
        watched: state.watched || index === filmLength - 1,
      };
    }
    case 'replay':
      return state.phase === 'screening' && state.watched ? opening : state;
  }
}
