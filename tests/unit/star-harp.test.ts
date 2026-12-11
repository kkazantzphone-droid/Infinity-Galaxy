import { describe, expect, it } from 'vitest';
import {
  opening,
  pitch,
  playHarp,
  strings,
  tones,
  wave,
  type Tone,
} from '../../src/ui/infinity-galaxy/star-harp/strings';
function tune() {
  let state = opening;
  for (const tone of ['star', 'moon', 'leaf'] as const) {
    state = playHarp(state, {
      type: 'turn',
      tone,
      tension: strings[tone].goal,
    });
    expect(state.tuned[tone]).toBe(false);
    state = playHarp(state, { type: 'pluck', tone });
  }
  return state;
}
describe('Linn’s three-string harp', () => {
  it('uses the same frequency for the peg, twelve-millisecond trace and captured sound', () => {
    for (const tone of tones) {
      expect(pitch(tone, strings[tone].goal)).toBe(strings[tone].hz);
      expect(pitch(tone, 3)).toBeGreaterThan(pitch(tone, 2));
      expect(wave(pitch(tone, 2))).not.toBe(wave(pitch(tone, 3)));
      const points = wave(strings[tone].hz).slice(1).split(' L');
      expect(points.length).toBe(121);
      expect(Number(points.at(-1)?.split(' ')[1])).toBeCloseTo(
        -10 * Math.sin(2 * Math.PI * strings[tone].hz * 0.012),
        2,
      );
    }
  });
  it('lets a child hear a miss, move an already checked peg, then tune the strings in any order', () => {
    let s = playHarp(opening, { type: 'pluck', tone: 'star' });
    expect(s.tuned.star).toBe(false);
    s = playHarp(s, { type: 'turn', tone: 'star', tension: 2 });
    s = playHarp(s, { type: 'pluck', tone: 'star' });
    expect(s.tuned.star).toBe(true);
    s = playHarp(s, { type: 'turn', tone: 'star', tension: 99 });
    expect([s.tuned.star, s.tension.star]).toEqual([false, 4]);
    expect(tune().phase).toBe('compose');
  });
  it('records repeated notes, allows one-note corrections and plays back the chosen pitches', () => {
    let s = tune();
    for (const tone of ['leaf', 'moon', 'moon', 'star'] as Tone[])
      s = playHarp(s, { type: 'pluck', tone });
    const four = s;
    expect(playHarp(s, { type: 'pluck', tone: 'leaf' })).toBe(four);
    s = playHarp(s, { type: 'undo' });
    s = playHarp(s, { type: 'pluck', tone: 'leaf' });
    s = playHarp(s, { type: 'play' });
    for (const t of ['leaf', 'moon', 'moon', 'leaf'] as const) {
      expect(s.notes[s.current]).toEqual({ tone: t, hz: strings[t].hz });
      s = playHarp(s, { type: 'next' });
    }
    expect(s.phase).toBe('concert');
    expect(playHarp(s, { type: 'replay' })).toBe(opening);
  });
});
