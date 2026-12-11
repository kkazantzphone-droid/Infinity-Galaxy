import { describe, expect, it } from 'vitest';
import {
  bridge,
  gapTile,
  gate,
  opening,
  play,
  screenX,
  seeds,
  slide,
  tumble,
  width,
  type Shelf,
} from '../../src/ui/infinity-galaxy/tumbling-tiles/fall';
function at<T>(values: readonly T[], i: number): T {
  const v = values.at(i);
  if (v === undefined) throw new Error('Missing fall sample');
  return v;
}
function solved(shelf: Shelf) {
  return shelf === 'sun'
    ? slide(shelf, seeds.sun.positions, 3, 252)
    : slide(shelf, slide(shelf, seeds.moon.positions, 2, 194), 5, 374);
}
describe('Poppy’s falling wooden toys', () => {
  it('halts at the first open gap and leaves every unsupported tile standing', () => {
    for (const shelf of ['sun', 'moon'] as const) {
      const r = tumble(shelf, seeds[shelf].positions);
      expect(r.flag).toBe(false);
      expect(r.reached).toBe(shelf === 'sun' ? 4 : 3);
      expect(
        at(r.frames, -1)
          .angles.slice(r.reached)
          .every((x) => x === 0),
      ).toBe(true);
      expect(r.hits.slice(r.reached).every((x) => x === -1)).toBe(true);
    }
  });
  it('starts each tile on the first frame where its neighbour physically reaches it', () => {
    for (const shelf of ['sun', 'moon'] as const) {
      const p = solved(shelf),
        run = tumble(shelf, p);
      expect(run.flag).toBe(true);
      expect(run.reached).toBe(p.length);
      expect(run.frames.length).toBeLessThan(235);
      for (let i = 1; i < p.length; i++) {
        const t = at(run.hits, i),
          h = at(seeds[shelf].heights, i - 1);
        const reach = (tick: number) =>
          at(p, i - 1) +
          width / 2 +
          h * Math.sin(at(at(run.frames, tick).angles, i - 1));
        expect(t).toBeGreaterThan(at(run.hits, i - 1));
        expect(reach(t - 1)).toBeLessThan(at(p, i) - width / 2);
        expect(reach(t)).toBeGreaterThanOrEqual(at(p, i) - width / 2);
      }
      const touch = run.frames.findIndex((f) => f.flag),
        last = p.length - 1;
      expect(
        at(p, last) +
          width / 2 +
          at(seeds[shelf].heights, last) *
            Math.sin(at(at(run.frames, touch).angles, last)),
      ).toBeGreaterThanOrEqual(gate);
    }
  });
  it('preserves continuous positions, changes real impact times and mirrors only the workshop view', () => {
    const a = solved('sun'),
      b = slide('sun', a, 3, 254.37);
    expect(at(b, 3)).toBe(254.37);
    expect(seeds.sun.positions[3]).toBe(228);
    expect(tumble('sun', b).flag).toBe(true);
    expect(tumble('sun', a).hits).not.toEqual(tumble('sun', b).hits);
    expect(slide('sun', a, 2, 99)).toBe(a);
    expect(at(slide('sun', a, 3, 4000), 3)).toBe(295);
    expect(screenX('moon', 195)).toBe(425);
  });
  it('can repair either shelf in either order and holds each personal arrangement through the final village', () => {
    for (const first of ['sun', 'moon'] as const) {
      let s = play(opening, { type: 'shelf', shelf: first });
      for (let row = 0; row < 2; row++) {
        const shelf = s.shelf;
        const miss = tumble(shelf, s.places[shelf]);
        expect(
          bridge(shelf, s.places[shelf], gapTile(shelf, miss)),
        ).toBeGreaterThan(0);
        s = play(s, { type: 'tip' });
        s = play(s, { type: 'step', by: 900 });
        s = play(s, { type: 'stand' });
        for (let i = 0; i < seeds[shelf].loose.length; i++)
          s = play(s, { type: 'hint' });
        s = play(s, { type: 'tip' });
        s = play(s, { type: 'step', by: 12 });
        expect(s.phase).toBe('falling');
        s = play(s, { type: 'step', by: 900 });
        expect(s.earned[shelf]?.flag).toBe(true);
        s = play(s, { type: row === 0 ? 'next' : 'show' });
      }
      expect(s.phase).toBe('village');
      expect(s.earned.sun?.places).toEqual(s.places.sun);
      expect(s.earned.moon?.places).toEqual(s.places.moon);
      expect(play(s, { type: 'replay' })).toBe(opening);
    }
  });
});
