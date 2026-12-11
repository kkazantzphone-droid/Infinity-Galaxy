export const tracks = ['low', 'mid', 'high'] as const;
export type Track = (typeof tracks)[number];
export type Dancer = 'bird' | 'rabbit';
export type Score = number[];
export const bit: Record<Track, number> = { low: 1, mid: 2, high: 4 };
export const xTrack: Record<Track, number> = { low: 226, mid: 301, high: 376 };
export const tones: Record<Track, number> = {
  low: 261.63,
  mid: 329.63,
  high: 392,
};
export const degrees = (rad: number) => (rad * 180) / Math.PI;
export const modulo = (value: number, n: number) => ((value % n) + n) % n;
export const wrapTurn = (degrees: number) => modulo(degrees + 180, 360) - 180;
export const emptyScore = (): Score => [0, 0, 0, 0, 0, 0];
export const at = (s: Score, slot: number) => s[modulo(slot, 6)] ?? 0;
export function socket(track: Track, slot: number, angle: number) {
  const theta = ((90 + angle - (slot + 1) * 60) * Math.PI) / 180,
    front = Math.cos(theta);
  return {
    x: xTrack[track],
    y: 178 + 57 * Math.sin(theta),
    tipY: 178 + 66 * Math.sin(theta),
    front,
    visible: front >= -0.00001,
  };
}
export function fits(score: Score, dancer: Dancer) {
  const note = dancer === 'bird' ? bit.high : bit.low,
    second = dancer === 'bird' ? 2 : 1,
    rest = dancer === 'bird' ? 1 : 2;
  return score.some(
    (mask, s) =>
      !!(mask & note) &&
      !!(at(score, s + second) & note) &&
      at(score, s + rest) === 0,
  );
}
export type Beat = { slot: number; mask: number };
export function crossings(score: Score, from: number, to: number): Beat[] {
  const out: Beat[] = [];
  if (!Number.isFinite(from) || !Number.isFinite(to)) return out;
  // A pin at the starting line has already played; a pin at the end of the turn plays now.
  const forward = to > from;
  const first = forward ? Math.floor(from / 60) + 1 : Math.ceil(from / 60) - 1,
    last = forward ? Math.floor(to / 60) : Math.ceil(to / 60);
  for (let k = first; forward ? k <= last : k >= last; k += forward ? 1 : -1) {
    const slot = modulo(k - 1, 6);
    out.push({ slot, mask: at(score, slot) });
  }
  return out;
}
export function toothBend(score: Score, track: Track, angle: number) {
  let bend = 0;
  for (let s = 0; s < 6; s++)
    if (at(score, s) & bit[track]) {
      const delta = wrapTurn(angle - (s + 1) * 60);
      // Before release, the protruding pin pushes the metal tip to its own projected height.
      if (delta >= -28 && delta <= 0)
        bend = Math.max(bend, socket(track, s, angle).tipY - 237);
    }
  return bend;
}
export type Result =
  | 'start'
  | 'placed'
  | 'removed'
  | 'miss'
  | 'quiet'
  | 'played'
  | 'need'
  | 'try'
  | 'kept'
  | 'ready'
  | 'show';
export type State = {
  phase: 'work' | 'show';
  active: Dancer;
  scores: Record<Dancer, Score>;
  kept: Dancer[];
  angle: number;
  seen: number;
  beat: Beat | null;
  result: Result;
};
export const opening = (): State => ({
  phase: 'work',
  active: 'bird',
  scores: { bird: emptyScore(), rabbit: emptyScore() },
  kept: [],
  angle: 0,
  seen: 0,
  beat: null,
  result: 'start',
});
export type Action =
  | { type: 'choose'; who: Dancer }
  | { type: 'peg'; track: Track; slot: number }
  | { type: 'turn'; to: number }
  | { type: 'miss' | 'keep' | 'show' | 'reset' };
export function music(s: State, a: Action): State {
  switch (a.type) {
    case 'reset':
      return opening();
    case 'choose':
      return s.active === a.who
        ? s
        : {
            ...s,
            active: a.who,
            angle: 0,
            seen: 0,
            beat: null,
            result: s.phase === 'show' ? 'show' : 'start',
          };
    case 'miss':
      return s.phase === 'work' ? { ...s, result: 'miss' } : s;
    case 'peg': {
      if (
        s.phase !== 'work' ||
        !Number.isInteger(a.slot) ||
        a.slot < 0 ||
        a.slot > 5
      )
        return s;
      const score = s.scores[s.active].slice(),
        mask = at(score, a.slot) ^ bit[a.track];
      score[a.slot] = mask;
      return {
        ...s,
        scores: { ...s.scores, [s.active]: score },
        kept: s.kept.filter((w) => w !== s.active),
        seen: 0,
        beat: null,
        result: mask & bit[a.track] ? 'placed' : 'removed',
      };
    }
    case 'turn': {
      if (!Number.isFinite(a.to)) return s;
      const beats = crossings(s.scores[s.active], s.angle, a.to),
        beat = beats.at(-1);
      return {
        ...s,
        angle: a.to,
        beat: beat ?? s.beat,
        seen: beats.reduce((seen, b) => seen | (1 << b.slot), s.seen),
        result: beat ? (beat.mask ? 'played' : 'quiet') : s.result,
      };
    }
    case 'keep': {
      if (s.phase !== 'work' || s.kept.includes(s.active)) return s;
      if (!fits(s.scores[s.active], s.active)) return { ...s, result: 'need' };
      if (s.seen !== 63) return { ...s, result: 'try' };
      const kept = [...s.kept, s.active];
      return {
        ...s,
        kept,
        active:
          kept.length === 1
            ? s.active === 'bird'
              ? 'rabbit'
              : 'bird'
            : s.active,
        angle: 0,
        seen: 0,
        beat: null,
        result: kept.length === 2 ? 'ready' : 'kept',
      };
    }
    case 'show':
      return s.kept.length === 2
        ? {
            ...s,
            phase: 'show',
            active: s.kept[0] ?? 'bird',
            angle: 0,
            seen: 0,
            beat: null,
            result: 'show',
          }
        : s;
  }
}
