import {
  limits,
  opening,
  reel,
  route,
  tail,
  type Line,
  type Neighbour,
  type Outcome,
  type Point,
} from './cord';
type Phase = 'rig' | 'sending' | 'heard' | 'village';
export type Workshop = {
  who: Neighbour;
  line: Line;
  phase: Phase;
  result: Outcome | '';
  progress: number;
  saved: Partial<Record<Neighbour, Line>>;
  playing: Neighbour | null;
  touched: boolean;
};
export const initial = (): Workshop => ({
  who: 'robin',
  line: opening('robin'),
  phase: 'rig',
  result: '',
  progress: 0,
  saved: {},
  playing: null,
  touched: false,
});
type Input =
  | { type: 'place'; p: Point }
  | { type: 'length'; value: number }
  | { type: 'turn'; turns: number }
  | { type: 'beats'; value: number }
  | { type: 'step'; by: number }
  | { type: 'play'; who: Neighbour }
  | { type: 'send' | 'next' | 'show' | 'replay' };
export function workshop(s: Workshop, a: Input): Workshop {
  if (a.type === 'replay') return initial();
  if (a.type === 'play' && s.phase === 'village' && s.saved[a.who])
    return { ...s, playing: a.who, progress: 0 };
  if (a.type === 'next' && s.phase === 'heard' && !s.saved.mouse)
    return {
      ...s,
      who: 'mouse',
      line: opening('mouse'),
      phase: 'rig',
      result: '',
      progress: 0,
      touched: false,
    };
  if (
    a.type === 'show' &&
    s.phase === 'heard' &&
    s.saved.robin &&
    s.saved.mouse
  )
    return { ...s, phase: 'village', playing: null, progress: 0 };
  if (a.type === 'step') {
    const who = s.phase === 'village' ? s.playing : s.who;
    if (!who || (s.phase !== 'sending' && s.phase !== 'village')) return s;
    const line = s.phase === 'village' ? s.saved[who] : s.line;
    if (!line) return s;
    const cord = route(line, who),
      finish = tail(line, cord),
      progress = Math.min(finish, s.progress + a.by);
    if (progress < finish) return { ...s, progress };
    if (s.phase === 'village') return { ...s, playing: null, progress: finish };
    return {
      ...s,
      progress,
      result: cord.outcome,
      phase: cord.outcome === 'heard' ? 'heard' : 'rig',
      saved: cord.outcome === 'heard' ? { ...s.saved, [who]: line } : s.saved,
    };
  }
  if (s.phase !== 'rig') return s;
  if (a.type === 'send')
    return { ...s, phase: 'sending', progress: 0, result: '', touched: true };
  let line: Line;
  switch (a.type) {
    case 'place':
      line = { ...s.line, end: limits(a.p) };
      break;
    case 'length':
      line = { ...s.line, length: Math.max(322, Math.min(462, a.value)) };
      break;
    case 'turn':
      line = reel(s.line, a.turns);
      break;
    case 'beats':
      line = {
        ...s.line,
        beats: Math.max(1, Math.min(3, Math.round(a.value))),
      };
      break;
    default:
      return s;
  }
  return { ...s, line, result: '', touched: true };
}
