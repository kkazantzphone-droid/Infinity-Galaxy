export type Shelf = 'sun' | 'moon';
export const width = 16,
  gate = 548,
  shelfY = 278;
const motifs = [
  'daisy',
  'star',
  'leaf',
  'daisy',
  'leaf',
  'star',
  'daisy',
  'leaf',
] as const;
export const motif = (index: number) => motifs[index] ?? 'leaf';
export const seeds: Record<
  Shelf,
  { positions: number[]; heights: number[]; loose: number[] }
> = {
  sun: {
    positions: [76, 133, 190, 228, 320, 378, 435, 492],
    heights: [48, 51, 50, 54, 46, 52, 47, 51],
    loose: [3],
  },
  moon: {
    positions: [76, 133, 170, 255, 310, 350, 440, 494],
    heights: [48, 53, 52, 51, 49, 56, 52, 53],
    loose: [2, 5],
  },
};
const restAngle = Math.PI / 2 - 0.025;
export const screenX = (shelf: Shelf, u: number) =>
  shelf === 'sun' ? u : 620 - u;
export function slide(
  shelf: Shelf,
  places: number[],
  index: number,
  value: number,
): number[] {
  if (!seeds[shelf].loose.includes(index)) return places;
  const previous = places[index - 1],
    next = places[index + 1];
  if (previous === undefined || next === undefined || !Number.isFinite(value))
    return places;
  const u = Math.min(next - 25, Math.max(previous + 25, value));
  if (u === places[index]) return places;
  return places.map((old, i) => (i === index ? u : old));
}
export type Frame = { angles: number[]; reached: number; flag: boolean };
export type Tumble = {
  places: number[];
  frames: Frame[];
  hits: number[];
  reached: number;
  flag: boolean;
};
export function tumble(shelf: Shelf, places: number[]): Tumble {
  const { heights } = seeds[shelf];
  const angles = places.map(() => 0),
    speeds = places.map(() => 0),
    hits = places.map(() => -1);
  hits[0] = 0;
  speeds[0] = 0.067;
  let reached = 1,
    flag = false;
  const frames: Frame[] = [{ angles: [...angles], reached, flag }];
  for (let tick = 1; tick <= 235; tick++) {
    // The leading bottom corner is the hinge. Its upper corner touches the
    // next toy's near face as soon as its horizontal reach spans the gap.
    const active = reached;
    for (let i = 0; i < active; i++) {
      const a = angles[i] ?? 0,
        h = heights[i] ?? 0,
        u = places[i] ?? 0;
      if (a >= restAngle || h <= 0) continue;
      speeds[i] = (speeds[i] ?? 0) + 0.0045 * (50 / h) * Math.sin(a);
      angles[i] = Math.min(restAngle, a + (speeds[i] ?? 0));
      const reach = u + width / 2 + h * Math.sin(angles[i] ?? 0);
      if (i + 1 === places.length) {
        if (reach >= gate) flag = true;
        continue;
      }
      const next = places[i + 1];
      if (next === undefined || i + 1 !== reached || reach < next - width / 2)
        continue;
      hits[i + 1] = tick;
      speeds[i + 1] = Math.max(0.052, Math.min(0.102, (speeds[i] ?? 0) * 0.91));
      reached++;
    }
    frames.push({ angles: [...angles], reached, flag });
    if (angles.slice(0, reached).every((a) => a >= restAngle)) break;
  }
  return { places: [...places], frames, hits, reached, flag };
}
export function bridge(shelf: Shelf, places: number[], i: number) {
  const before = places[i - 1] ?? 0,
    after = places[i + 1] ?? gate;
  const heights = seeds[shelf].heights;
  const lo = after - width - (heights[i] ?? 0) + 1;
  const hi = before + width + (heights[i - 1] ?? 0) - 1;
  return (lo + hi) / 2;
}
export function gapTile(shelf: Shelf, result: Tumble) {
  const loose = seeds[shelf].loose;
  if (loose.includes(result.reached - 1)) return result.reached - 1;
  if (loose.includes(result.reached)) return result.reached;
  return loose[0] ?? 0;
}
export type State = {
  phase: 'arrange' | 'falling' | 'rest' | 'village';
  shelf: Shelf;
  selected: number;
  places: Record<Shelf, number[]>;
  run: Tumble | null;
  frame: number;
  earned: Partial<Record<Shelf, Tumble>>;
  cue: boolean;
};
export const opening: State = {
  phase: 'arrange',
  shelf: 'sun',
  selected: 3,
  places: { sun: seeds.sun.positions, moon: seeds.moon.positions },
  run: null,
  frame: 0,
  earned: {},
  cue: false,
};
type Action =
  | { type: 'shelf'; shelf: Shelf }
  | { type: 'pick'; index: number }
  | { type: 'move'; index: number; u: number }
  | { type: 'step'; by: number }
  | { type: 'tip' | 'stand' | 'next' | 'show' | 'hint' | 'replay' };
export function play(s: State, action: Action): State {
  switch (action.type) {
    case 'shelf':
      return s.phase === 'arrange' && !s.earned[action.shelf]
        ? {
            ...s,
            shelf: action.shelf,
            selected: seeds[action.shelf].loose[0] ?? 0,
            cue: false,
          }
        : s;
    case 'pick':
      return s.phase === 'arrange' &&
        seeds[s.shelf].loose.includes(action.index)
        ? { ...s, selected: action.index }
        : s;
    case 'move':
      return s.phase === 'arrange'
        ? {
            ...s,
            selected: action.index,
            places: {
              ...s.places,
              [s.shelf]: slide(
                s.shelf,
                s.places[s.shelf],
                action.index,
                action.u,
              ),
            },
          }
        : s;
    case 'hint': {
      if (s.phase !== 'arrange') return s;
      const run = tumble(s.shelf, s.places[s.shelf]);
      if (run.flag) return { ...s, cue: true };
      const index = gapTile(s.shelf, run);
      return {
        ...s,
        cue: true,
        selected: index,
        places: {
          ...s.places,
          [s.shelf]: slide(
            s.shelf,
            s.places[s.shelf],
            index,
            bridge(s.shelf, s.places[s.shelf], index),
          ),
        },
      };
    }
    case 'tip':
      return s.phase === 'arrange'
        ? {
            ...s,
            phase: 'falling',
            run: tumble(s.shelf, s.places[s.shelf]),
            frame: 0,
            cue: false,
          }
        : s;
    case 'step': {
      if (s.phase !== 'falling' || !s.run || action.by <= 0) return s;
      const frame = Math.min(s.frame + action.by, s.run.frames.length - 1);
      if (frame < s.run.frames.length - 1) return { ...s, frame };
      return {
        ...s,
        phase: 'rest',
        frame,
        earned: s.run.flag ? { ...s.earned, [s.shelf]: s.run } : s.earned,
      };
    }
    case 'stand':
      return s.phase === 'rest' && s.run
        ? {
            ...s,
            phase: 'arrange',
            selected: gapTile(s.shelf, s.run),
            cue: !s.run.flag,
            run: null,
            frame: 0,
          }
        : s;
    case 'next': {
      if (s.phase !== 'rest' || !s.run?.flag) return s;
      const shelf = s.shelf === 'sun' ? 'moon' : 'sun';
      return {
        ...s,
        phase: 'arrange',
        shelf,
        selected: seeds[shelf].loose[0] ?? 0,
        cue: false,
        run: null,
        frame: 0,
      };
    }
    case 'show':
      return s.phase === 'rest' && s.earned.sun && s.earned.moon
        ? { ...s, phase: 'village' }
        : s;
    case 'replay':
      return s.phase === 'village' ? opening : s;
  }
}
