import { describe, expect, it } from 'vitest';
import {
  clampWater,
  frequency,
  pitchHeight,
  playNote,
  reachesWindow,
} from '../../src/ui/infinity-galaxy/two-voice-bottles/pitches';
describe('Saffron’s two-voice bottle', () => {
  it('raises the whistle and lowers the glass chime as the same bottle fills', () => {
    for (let water = 100; water < 800; water += 5) {
      expect(frequency('whistle', water + 5)).toBeGreaterThan(
        frequency('whistle', water),
      );
      expect(frequency('chime', water + 5)).toBeLessThan(
        frequency('chime', water),
      );
    }
    expect(frequency('whistle', 775) / frequency('whistle', 100)).toBeCloseTo(
      2,
    );
  });
  it('uses the played frequency for the visible perch and snapshots the water for replay', () => {
    const whistle = playNote('whistle', 665),
      tap = playNote('chime', 705);
    for (const n of [whistle, tap]) {
      const first = frequency(n.voice, 100),
        last = frequency(n.voice, 800);
      expect(
        Math.min(first, last) *
          Math.exp(pitchHeight(n) * Math.abs(Math.log(last / first))),
      ).toBeCloseTo(n.hz);
      expect(reachesWindow(n, 0)).toBe(true);
      expect(reachesWindow(n, 1)).toBe(false);
    }
    expect(whistle.water).toBe(665);
    expect(tap.water).toBe(705);
  });
  it('accepts many personal duet pitches at each pond and bounds the water', () => {
    expect([clampWater(-1), clampWater(452), clampWater(999)]).toEqual([
      100, 450, 800,
    ]);
    for (const voice of ['whistle', 'chime'] as const) {
      for (const water of [100, 150, 180, 210])
        expect(reachesWindow(playNote(voice, water), 1)).toBe(true);
      for (const water of [705, 735, 765, 795])
        expect(reachesWindow(playNote(voice, water), 0)).toBe(true);
    }
  });
});
