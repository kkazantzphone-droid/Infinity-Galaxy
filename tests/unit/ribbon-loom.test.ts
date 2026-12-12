import { describe, expect, it } from 'vitest';
import {
  front,
  opening,
  shuttleX,
  trackProgress,
  warp,
  weave,
} from '../../src/ui/infinity-galaxy/ribbon-loom/weaving';
import type {
  LoomState,
  Pedal,
  Ribbon,
} from '../../src/ui/infinity-galaxy/ribbon-loom/weaving';
function pass(state: LoomState, pedal: Pedal, ribbon: Ribbon) {
  let next = weave(state, { type: 'ribbon', ribbon });
  next = weave(next, { type: 'pedal', pedal });
  return weave(weave(next, { type: 'pass' }), { type: 'settle' });
}
function beat(state: LoomState) {
  return weave(weave(state, { type: 'beat' }), { type: 'settle' });
}
describe('Ribbon loom', () => {
  it('moves continuously in both directions and separates opposite sets of warp threads', () => {
    for (const side of ['left', 'right'] as const)
      for (const p of [0, 0.28, 0.7, 1])
        expect(trackProgress(side, shuttleX(side, p))).toBeCloseTo(p, 6);
    for (const i of warp.keys())
      expect(front('sun', i)).toBe(!front('moon', i));
    expect(warp.filter((_, i) => front('sun', i))).toHaveLength(5);
    expect(weave(opening, { type: 'pass' })).toBe(opening);
    const lifted = weave(opening, { type: 'pedal', pedal: 'moon' });
    const part = weave(lifted, { type: 'slide', progress: 0.6 });
    expect(part.progress).toBe(0.6);
    expect(part.rows).toHaveLength(0);
    expect(weave(part, { type: 'beat' })).toBe(part);
  });
  it('leaves a repeated shed loose until unpicked without removing the earlier ribbon', () => {
    const first = beat(pass(opening, 'moon', 'chevron'));
    expect(first.rows).toEqual([
      { pedal: 'moon', ribbon: 'chevron', from: 'left' },
    ]);
    expect(first.side).toBe('right');
    const loose = pass(first, 'moon', 'leaf');
    expect(loose.phase).toBe('loose');
    expect(weave(loose, { type: 'beat' })).toBe(loose);
    const retry = weave(weave(loose, { type: 'unpick' }), { type: 'settle' });
    expect(retry.phase).toBe('pedal');
    expect(retry.progress).toBe(0);
    expect(retry.side).toBe('right');
    expect(retry.rows).toEqual(first.rows);
    expect(beat(pass(retry, 'sun', 'leaf')).rows[1]).toEqual({
      pedal: 'sun',
      ribbon: 'leaf',
      from: 'right',
    });
  });
  it('keeps the actual four choices from either starting pedal and waits for Raise', () => {
    for (const start of ['sun', 'moon'] as const) {
      let state = opening;
      const choices = ['sun', 'leaf', 'leaf', 'chevron'] as const;
      for (const [i, ribbon] of choices.entries()) {
        const pedal = i % 2 === 0 ? start : start === 'sun' ? 'moon' : 'sun';
        const crossed = pass(state, pedal, ribbon);
        expect(crossed.phase).toBe('crossed');
        expect(crossed.rows.length).toBe(i);
        state = beat(crossed);
      }
      expect(state.phase).toBe('ready');
      expect(state.rows.map((r) => r.ribbon)).toEqual(choices);
      expect(weave(state, { type: 'pass' })).toBe(state);
      const finished = weave(state, { type: 'raise' });
      expect(finished.phase).toBe('festival');
      expect(finished.rows).toBe(state.rows);
      expect(weave(finished, { type: 'replay' })).toBe(opening);
    }
  });
});
