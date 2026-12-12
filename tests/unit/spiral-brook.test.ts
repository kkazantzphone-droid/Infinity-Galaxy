import { describe, it, expect } from 'vitest';
import {
  capacity,
  valley,
  turn,
  incline,
  ready,
  wetEnds,
  heightAt,
  reaches,
  fresh,
} from '../../src/ui/infinity-galaxy/spiral-brook/water';
describe('a hand-operated spiral tube', () => {
  it('traps a longer water pocket on a shallow slope and none on a vertical slope', () => {
    expect(capacity(18)).toBeGreaterThan(capacity(43));
    expect(capacity(69)).toBe(0);
    expect(valley(69)).toBeNull();
  });
  it('leaves both exposed water surfaces at the same gravitational height', () => {
    for (const angle of [18, 31, 43])
      for (const fraction of [0.2, 0.54, 0.94, 1]) {
        const s = { ...fresh(), angle, phase: 1.75 };
        const ends = wetEnds(s, { id: 0, volume: capacity(angle) * fraction });
        if (!ends) throw Error('Missing low point');
        expect(ends[1] - ends[0]).toBeCloseTo(capacity(angle) * fraction, 8);
        expect(heightAt(ends[0], s.phase, angle)).toBeCloseTo(
          heightAt(ends[1], s.phase, angle),
          8,
        );
      }
  });
  it('moves a captured pocket one whole pitch in a turn, and can return it to the stream', () => {
    const a = turn(fresh(), 0.25, 'wren'),
      b = turn(a, 1, 'wren');
    expect(b.pockets[0]?.id).toBe(a.pockets[0]?.id);
    const x = wetEnds(a, a.pockets[0] ?? { id: 0, volume: 0 }),
      y = wetEnds(b, b.pockets[0] ?? { id: 0, volume: 0 });
    expect((y?.[0] ?? 0) - (x?.[0] ?? 0)).toBeCloseTo(1);
    const c = turn(b, -1.25, 'wren');
    expect(c.stream).toBeCloseTo(8);
    expect(c.pockets).toHaveLength(0);
  });
  it('releases high-tilt pockets back into the stream and must clear the receiving rim', () => {
    const a = turn(fresh(), 1.7, 'hedgehog'),
      b = incline(a, 69, 'hedgehog');
    expect(b.stream).toBeCloseTo(8);
    expect(b.pockets).toEqual([]);
    expect(reaches(18, 'wren')).toBe(true);
    expect(reaches(18, 'hedgehog')).toBe(false);
    expect(reaches(31, 'hedgehog')).toBe(true);
  });
  it('conserves water on forward and backward strokes, missed outlets and overflow', () => {
    for (const bath of ['wren', 'hedgehog'] as const) {
      let s = fresh();
      for (const a of [18, 31, 43, 69, 31]) {
        s = incline(s, a, bath);
        for (const n of [1.1, -0.35, 1.9, 1.8, 1.5, -1.2]) {
          s = turn(s, n, bath);
          expect(
            s.stream + s.bowl + s.pockets.reduce((v, p) => v + p.volume, 0),
          ).toBeCloseTo(8);
        }
      }
      expect(ready(s)).toBe(true);
      expect(s.bowl).toBeLessThanOrEqual(2.4);
    }
  });
});
