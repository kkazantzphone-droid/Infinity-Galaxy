import { describe, it, expect } from 'vitest';
import {
  arc,
  centre,
  fullCircle,
  jets,
  mend,
  patched,
  point,
  radius,
  start,
  sweep,
  waterline,
  type State,
} from '../../src/ui/infinity-galaxy/bubble-patch/tube';
describe('Mira’s puncture bath', () => {
  it('exposes bubbles only at an inflated submerged leak, and moves their source with the rubber', () => {
    expect(jets('rabbit', [], 0, 80)).toEqual([]);
    expect(jets('rabbit', [], 150, 0)).toEqual([]);
    const [leak] = jets('rabbit', [], 150, 80);
    if (!leak) throw new Error('Expected the submerged puncture to bubble.');
    expect(leak.at).toBe(-60);
    expect(leak.source).toEqual(point(90, radius(80)));
    expect(leak.source.y).toBeGreaterThan(waterline);
    expect(leak.source.x).toBeCloseTo(centre.x, 7);
    expect(jets('rabbit', [{ at: 301, shape: 'leaf' }], 150, 80)).toEqual([]);
  });
  it('distinguishes a wet slip, a misplaced patch and a sealed puncture on the same tube', () => {
    let s = mend(start(), { type: 'turn', by: 150 });
    s = mend(s, { type: 'chalk' });
    s = mend(s, { type: 'lift' });
    s = mend(s, { type: 'patch' });
    expect(s.note).toBe('slipped');
    expect(s.patches).toEqual([]);
    s = mend(s, { type: 'dry' });
    s = mend(s, { type: 'patch', at: 255 });
    expect(patched(-60, s.patches)).toBe(false);
    s = mend(s, { type: 'undo' });
    s = mend(s, { type: 'patch' });
    expect(patched(-60, s.patches)).toBe(true);
    s = mend(s, { type: 'bath' });
    s = mend(s, { type: 'inspect' });
    expect(s.stage).toBe('bath');
    expect(s.note).toBe('scan');
    s = mend(s, { type: 'turn', by: 360 });
    s = mend(s, { type: 'inspect' });
    expect(s.stage).toBe('ready');
  });
  it('requires enough air and tests genuinely different parts of the circumference', () => {
    expect(sweep(0, 0, 360, 6)).toBe(0);
    const one = sweep(0, 0, 0, 78),
      part = sweep(one, 0, 30, 78);
    expect(part).not.toBe(one);
    expect(part).not.toBe(fullCircle);
    expect(sweep(part, 30, -30, 78)).toBe(part);
    expect(sweep(0, 0, -360, 78)).toBe(fullCircle);
    expect(arc(355, 4)).toBe(9);
    expect(patched(355, [{ at: 10, shape: 'flower' }])).toBe(true);
    expect(patched(355, [{ at: 10, shape: 'leaf' }])).toBe(false);
  });
  it('retains the chosen shape and angular position of all three repairs and independent travel', () => {
    let s = start();
    function fix(
      state: State,
      at: number,
      shape: 'leaf' | 'flower',
      offset: number,
    ) {
      let a = mend(state, { type: 'turn', by: 90 - at - state.rotation });
      a = mend(a, { type: 'chalk' });
      a = mend(a, { type: 'lift' });
      a = mend(a, { type: 'dry' });
      a = mend(a, { type: 'shape', shape });
      a = mend(a, { type: 'patch', at: at + offset });
      return mend(a, { type: 'bath' });
    }
    s = fix(s, -60, 'leaf', 6);
    s = mend(s, { type: 'turn', by: 360 });
    s = mend(s, { type: 'inspect' });
    s = mend(s, { type: 'next' });
    s = fix(s, 26, 'flower', -8);
    expect(mend(s, { type: 'inspect' }).stage).toBe('bath');
    s = fix(s, -50, 'leaf', 3);
    s = mend(s, { type: 'turn', by: -360 });
    s = mend(s, { type: 'inspect' });
    s = mend(s, { type: 'show' });
    expect(s.kept.rabbit?.patches).toEqual([{ at: 306, shape: 'leaf' }]);
    expect(s.kept.hedgehog?.patches).toEqual([
      { at: 18, shape: 'flower' },
      { at: 313, shape: 'leaf' },
    ]);
    s = mend(s, { type: 'ride', rider: 'rabbit' });
    s = mend(s, { type: 'travel', by: 0.4 });
    s = mend(s, { type: 'ride', rider: 'hedgehog' });
    s = mend(s, { type: 'travel', by: 1 });
    expect(s.positions).toEqual({ rabbit: 0.4, hedgehog: 1 });
    expect(s.riding).toBe(null);
    expect(mend(s, { type: 'replay' })).toEqual(start());
  });
});
