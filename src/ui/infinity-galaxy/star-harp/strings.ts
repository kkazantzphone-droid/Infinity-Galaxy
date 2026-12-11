export const tones = ['moon', 'leaf', 'star'] as const;
export type Tone = (typeof tones)[number];
export const strings = {
  moon: { x: 272, y: 90, goal: 1, hz: 196, ink: '#ffe6a4' },
  leaf: { x: 350, y: 130, goal: 3, hz: 246.94, ink: '#a8f4cf' },
  star: { x: 428, y: 170, goal: 2, hz: 329.63, ink: '#ffbba8' },
};
export const bridge = 283;
export type Note = { tone: Tone; hz: number };
export type Harp = {
  phase: 'tune' | 'compose' | 'concert';
  selected: Tone;
  tension: Record<Tone, number>;
  tuned: Record<Tone, boolean>;
  sounded: Note | null;
  notes: readonly Note[];
  current: number;
  take: number;
  touched: boolean;
};
export const opening: Harp = {
  phase: 'tune',
  selected: 'moon',
  tension: { moon: 3, leaf: 1, star: 4 },
  tuned: { moon: false, leaf: false, star: false },
  sounded: null,
  notes: [],
  current: 0,
  take: 0,
  touched: false,
};
export function pitch(tone: Tone, tension: number) {
  return strings[tone].hz * 2 ** ((tension - strings[tone].goal) / 4);
}
export function wave(hz: number) {
  const points = Array.from({ length: 121 }, (_, i) => {
    const y = -10 * Math.sin((2 * Math.PI * hz * 0.012 * i) / 120);
    return (i * 1.6).toFixed(2) + ' ' + y.toFixed(3);
  });
  return 'M' + points.join(' L');
}
export type Action =
  | { type: 'turn'; tone: Tone; tension: number }
  | { type: 'select' | 'pluck'; tone: Tone }
  | { type: 'undo' | 'play' | 'next' | 'again' | 'replay' };
export function playHarp(s: Harp, a: Action): Harp {
  switch (a.type) {
    case 'replay':
      return opening;
    case 'select':
      return s.phase === 'concert' ? s : { ...s, selected: a.tone };
    case 'turn': {
      if (s.phase !== 'tune') return s;
      const tension = Math.max(0, Math.min(4, Math.round(a.tension)));
      if (tension === s.tension[a.tone]) return s;
      return {
        ...s,
        selected: a.tone,
        tension: { ...s.tension, [a.tone]: tension },
        tuned: { ...s.tuned, [a.tone]: false },
        sounded: null,
        touched: true,
      };
    }
    case 'pluck': {
      if (
        s.phase === 'concert' ||
        (s.phase === 'compose' && s.notes.length === 4)
      )
        return s;
      const note = { tone: a.tone, hz: pitch(a.tone, s.tension[a.tone]) };
      if (s.phase === 'compose')
        return {
          ...s,
          notes: [...s.notes, note],
          selected: a.tone,
          sounded: note,
          take: s.take + 1,
        };
      const tuned = {
        ...s.tuned,
        [a.tone]: s.tension[a.tone] === strings[a.tone].goal,
      };
      return {
        ...s,
        selected: a.tone,
        tuned,
        sounded: note,
        take: s.take + 1,
        touched: true,
        phase: tones.every((tone) => tuned[tone]) ? 'compose' : 'tune',
      };
    }
    case 'undo':
      return s.phase === 'compose' && s.notes.length
        ? { ...s, notes: s.notes.slice(0, -1), sounded: null }
        : s;
    case 'play':
      return s.phase === 'compose' && s.notes.length === 4
        ? { ...s, phase: 'concert', current: 0, take: s.take + 1 }
        : s;
    case 'again':
      return s.phase === 'concert' ? { ...s, current: 0, take: s.take + 1 } : s;
    case 'next':
      return s.phase === 'concert'
        ? { ...s, current: (s.current + 1) % s.notes.length, take: s.take + 1 }
        : s;
  }
}
