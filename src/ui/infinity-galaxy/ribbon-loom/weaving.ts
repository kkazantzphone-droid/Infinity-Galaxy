export type Pedal = 'sun' | 'moon';
export type Ribbon = 'leaf' | 'chevron' | 'sun';
export type Side = 'left' | 'right';
export type Phase =
  | 'pedal'
  | 'open'
  | 'passing'
  | 'crossed'
  | 'loose'
  | 'beating'
  | 'unpick'
  | 'ready'
  | 'festival';
export interface Row {
  readonly pedal: Pedal;
  readonly ribbon: Ribbon;
  readonly from: Side;
}
export interface LoomState {
  readonly rows: readonly Row[];
  readonly phase: Phase;
  readonly pedal: Pedal | null;
  readonly ribbon: Ribbon;
  readonly side: Side;
  readonly progress: number;
}
export const opening: LoomState = {
  rows: [],
  phase: 'pedal',
  pedal: null,
  ribbon: 'leaf',
  side: 'left',
  progress: 0,
};
export const pedals = ['sun', 'moon'] as const;
export const ribbons = ['leaf', 'chevron', 'sun'] as const;
export const warp = Array.from({ length: 10 }, (_, i) => 218 + i * 26);
export const lastRow = 4;
export const front = (pedal: Pedal, index: number) =>
  index % 2 === (pedal === 'sun' ? 0 : 1);
export const shuttleX = (side: Side, progress: number) =>
  side === 'left' ? 175 + 330 * progress : 505 - 330 * progress;
export const trackProgress = (side: Side, x: number) =>
  Math.max(0, Math.min(1, side === 'left' ? (x - 175) / 330 : (505 - x) / 330));
type Action =
  | { type: 'pedal'; pedal: Pedal }
  | { type: 'ribbon'; ribbon: Ribbon }
  | { type: 'slide'; progress: number }
  | { type: 'pass' }
  | { type: 'beat' }
  | { type: 'unpick' }
  | { type: 'settle' }
  | { type: 'raise' }
  | { type: 'replay' };
export function weave(state: LoomState, action: Action): LoomState {
  switch (action.type) {
    case 'ribbon':
      return state.phase === 'pedal' || state.phase === 'open'
        ? { ...state, ribbon: action.ribbon, progress: 0 }
        : state;
    case 'pedal':
      return state.phase === 'pedal' || state.phase === 'open'
        ? { ...state, pedal: action.pedal, phase: 'open', progress: 0 }
        : state;
    case 'slide':
      return state.phase === 'open'
        ? { ...state, progress: Math.max(0, Math.min(1, action.progress)) }
        : state;
    case 'pass':
      return state.phase === 'open' ? { ...state, phase: 'passing' } : state;
    case 'beat':
      return state.phase === 'crossed' ? { ...state, phase: 'beating' } : state;
    case 'unpick':
      return state.phase === 'loose' ? { ...state, phase: 'unpick' } : state;
    case 'settle': {
      if (state.phase === 'passing')
        return {
          ...state,
          progress: 1,
          phase: state.rows.at(-1)?.pedal === state.pedal ? 'loose' : 'crossed',
        };
      if (state.phase === 'unpick')
        return { ...state, phase: 'pedal', pedal: null, progress: 0 };
      if (state.phase !== 'beating' || !state.pedal) return state;
      const rows = [
        ...state.rows,
        { pedal: state.pedal, ribbon: state.ribbon, from: state.side },
      ];
      return {
        ...state,
        rows,
        pedal: null,
        progress: 0,
        side: state.side === 'left' ? 'right' : 'left',
        phase: rows.length === lastRow ? 'ready' : 'pedal',
      };
    }
    case 'raise':
      return state.phase === 'ready' ? { ...state, phase: 'festival' } : state;
    case 'replay':
      return state.phase === 'festival' ? opening : state;
  }
}
