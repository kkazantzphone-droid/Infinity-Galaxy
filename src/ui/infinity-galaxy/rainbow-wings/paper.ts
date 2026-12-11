export type Sheet = 'round' | 'tail';
export type Ink = 'berry' | 'leaf';
export type Point = { x: number; y: number };
export type Spot = Point & { ink: Ink };
export const waterLine = 241,
  paperHeight = 160;
export const inks = {
  berry: [
    { id: 'rose', ratio: 0.26, colour: '#d36285' },
    { id: 'violet', ratio: 0.8, colour: '#7763ba' },
  ],
  leaf: [
    { id: 'teal', ratio: 0.4, colour: '#3c9b9d' },
    { id: 'yellow', ratio: 0.91, colour: '#efbd49' },
  ],
} as const;
export type Band = {
  index: number;
  ink: Ink;
  id: string;
  colour: string;
  ratio: number;
  x: number;
  y: number;
  travel: number;
};
export const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
export const within = (p: Point) => ({
  x: clamp(p.x, -42, 42),
  y: clamp(p.y, 14, 124),
});
export const frontAt = (depth: number, time: number) =>
  Math.min(154, depth + 10 * Math.sqrt(Math.max(0, time)));
export function separate(spots: Spot[], depth: number, time: number): Band[] {
  const front = frontAt(depth, time);
  return spots.flatMap((p, index) =>
    p.y <= depth
      ? []
      : inks[p.ink].map((pigment) => {
          const travel = pigment.ratio * Math.max(0, front - p.y);
          return {
            index,
            ink: p.ink,
            id: pigment.id,
            colour: pigment.colour,
            ratio: pigment.ratio,
            x: p.x,
            y: p.y + travel,
            travel,
          };
        }),
  );
}
export type Print = {
  depth: number;
  time: number;
  front: number;
  spots: Spot[];
  bands: Band[];
};
export function lifted(spots: Spot[], depth: number, time: number): Print {
  return {
    depth,
    time,
    front: frontAt(depth, time),
    spots,
    bands: separate(spots, depth, time),
  };
}
export function ready(p: Print) {
  return p.spots.some((spot, index) => {
    const pair = p.bands.filter((b) => b.index === index);
    const low = pair[0],
      high = pair[1];
    return spot.y > p.depth && low && high && high.y - low.y >= 9;
  });
}
export type State = {
  sheet: Sheet;
  phase: 'mark' | 'dip' | 'wick' | 'paused' | 'washed' | 'kept' | 'garden';
  ink: Ink;
  cursor: Point;
  drafts: Record<Sheet, Spot[]>;
  depth: number;
  time: number;
  needDot: boolean;
  earned: Partial<Record<Sheet, Print>>;
};
const first = { x: 0, y: 30 };
export const opening: State = {
  sheet: 'round',
  phase: 'mark',
  ink: 'berry',
  cursor: first,
  drafts: { round: [], tail: [] },
  depth: 0,
  time: 0,
  needDot: false,
  earned: {},
};
type Action =
  | { type: 'sheet'; sheet: Sheet }
  | { type: 'ink'; ink: Ink }
  | { type: 'cursor' | 'mark'; p: Point }
  | { type: 'depth' | 'soak'; depth: number }
  | { type: 'step'; by: number }
  | {
      type:
        | 'undo'
        | 'dip'
        | 'lift'
        | 'resume'
        | 'again'
        | 'next'
        | 'show'
        | 'replay';
    };
export function play(s: State, action: Action): State {
  const spots = s.drafts[s.sheet];
  switch (action.type) {
    case 'sheet':
      return s.phase === 'mark' && !s.earned[action.sheet]
        ? { ...s, sheet: action.sheet, needDot: false, cursor: first }
        : s;
    case 'ink':
      return s.phase === 'mark' ? { ...s, ink: action.ink } : s;
    case 'cursor':
      return s.phase === 'mark' ? { ...s, cursor: within(action.p) } : s;
    case 'mark': {
      if (s.phase !== 'mark') return s;
      const p = within(action.p),
        spot = { ...p, ink: s.ink };
      const near = spots.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) < 8);
      if (near === -1 && spots.length >= 3) return s;
      const next =
        near === -1
          ? [...spots, spot]
          : spots.map((q, i) => (i === near ? spot : q));
      return {
        ...s,
        needDot: false,
        drafts: { ...s.drafts, [s.sheet]: next },
        cursor: { x: p.x >= 24 ? -24 : p.x + 18, y: p.y },
      };
    }
    case 'undo':
      return s.phase === 'mark'
        ? { ...s, drafts: { ...s.drafts, [s.sheet]: spots.slice(0, -1) } }
        : s;
    case 'dip':
      return s.phase === 'mark'
        ? spots.length
          ? { ...s, phase: 'dip', depth: 0, time: 0 }
          : { ...s, needDot: true }
        : s;
    case 'depth':
      return s.phase === 'dip'
        ? { ...s, depth: clamp(action.depth, 0, 52) }
        : s;
    case 'soak': {
      if (s.phase !== 'dip') return s;
      const depth = clamp(action.depth > 0 ? action.depth : 8, 1, 52);
      return {
        ...s,
        depth,
        time: 0,
        phase: spots.every((p) => p.y <= depth) ? 'washed' : 'wick',
      };
    }
    case 'step':
      return s.phase === 'wick'
        ? { ...s, time: clamp(s.time + action.by, 0, 240) }
        : s;
    case 'lift': {
      if (s.phase !== 'wick') return s;
      const p = lifted(spots, s.depth, s.time);
      return ready(p)
        ? { ...s, phase: 'kept', earned: { ...s.earned, [s.sheet]: p } }
        : { ...s, phase: 'paused' };
    }
    case 'resume':
      return s.phase === 'paused' ? { ...s, phase: 'wick' } : s;
    case 'again':
      return s.phase === 'washed'
        ? {
            ...s,
            phase: 'mark',
            cursor: first,
            drafts: { ...s.drafts, [s.sheet]: [] },
            time: 0,
            depth: 0,
            needDot: false,
          }
        : s;
    case 'next': {
      const sheet = s.sheet === 'round' ? 'tail' : 'round';
      return s.phase === 'kept' && !s.earned[sheet]
        ? {
            ...s,
            phase: 'mark',
            sheet,
            cursor: first,
            depth: 0,
            time: 0,
            needDot: false,
          }
        : s;
    }
    case 'show':
      return s.phase === 'kept' && s.earned.round && s.earned.tail
        ? { ...s, phase: 'garden' }
        : s;
    case 'replay':
      return s.phase === 'garden' ? opening : s;
  }
}
