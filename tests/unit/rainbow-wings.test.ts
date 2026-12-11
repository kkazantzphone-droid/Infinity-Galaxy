import { describe, expect, it } from 'vitest';
import {
  frontAt,
  inks,
  lifted,
  opening,
  play,
  ready,
  separate,
  type Spot,
} from '../../src/ui/infinity-galaxy/rainbow-wings/paper';
describe('Asha’s climbing colours', () => {
  it('lets water climb with the square root of elapsed time and stops at the paper tip', () => {
    for (const depth of [4, 8, 17, 38]) {
      expect(frontAt(depth, 0)).toBe(depth);
      expect(frontAt(depth, 64) - depth).toBe(2 * (frontAt(depth, 16) - depth));
      expect(frontAt(depth, 10000)).toBe(154);
    }
  });
  it('separates each component only after the wet front reaches its ink dot; submerged dots wash into the jar', () => {
    const marks: Spot[] = [
      { x: -18.5, y: 30, ink: 'berry' },
      { x: 23.1, y: 56.2, ink: 'leaf' },
      { x: 0, y: 14, ink: 'berry' },
    ];
    const bands = separate(marks, 16, 36);
    expect(bands).toHaveLength(4);
    expect(bands.some((b) => b.index === 2)).toBe(false);
    for (const b of bands) {
      const dot = marks[b.index];
      if (!dot) throw Error('Missing source dot');
      expect(b.x).toBe(dot.x);
      expect(b.y).toBeCloseTo(dot.y + b.ratio * (76 - dot.y), 10);
    }
    expect(separate(marks, 16, 1).every((b) => b.travel === 0)).toBe(true);
    expect(new Set(bands.map((b) => b.id)).size).toBe(4);
    expect(inks.berry[1].ratio).not.toEqual(inks.leaf[1].ratio);
    expect(ready(lifted(marks, 16, 36))).toBe(true);
  });
  it('retains the original dot coordinates and the exact height at lifting on both wings', () => {
    for (const first of ['round', 'tail'] as const) {
      let s = play(opening, { type: 'sheet', sheet: first });
      s = play(s, { type: 'dip' });
      expect(s.needDot).toBe(true);
      s = play(s, { type: 'mark', p: { x: 1, y: 28 } });
      s = play(s, { type: 'dip' });
      s = play(s, { type: 'soak', depth: 32 });
      expect(s.phase).toBe('washed');
      s = play(s, { type: 'again' });
      expect(s.drafts[first]).toEqual([]);
      for (let i = 0; i < 2; i++) {
        const sheet = s.sheet,
          p = { x: 12.25 - i * 25, y: 28 + i * 10 };
        s = play(s, { type: 'ink', ink: i === 0 ? 'berry' : 'leaf' });
        s = play(s, { type: 'mark', p });
        s = play(s, { type: 'dip' });
        s = play(s, { type: 'soak', depth: 9.6 });
        s = play(s, { type: 'step', by: 2 });
        s = play(s, { type: 'lift' });
        expect(s.phase).toBe('paused');
        s = play(s, { type: 'resume' });
        s = play(s, { type: 'step', by: 32 + 8 * i });
        s = play(s, { type: 'lift' });
        const print = s.earned[sheet];
        expect(print?.time).toBe(34 + 8 * i);
        expect(print?.front).toBe(frontAt(9.6, 34 + 8 * i));
        expect(print?.spots[0]).toMatchObject(p);
        s = play(s, { type: i === 0 ? 'next' : 'show' });
      }
      expect(s.phase).toBe('garden');
      expect(play(s, { type: 'replay' })).toBe(opening);
    }
  });
});
