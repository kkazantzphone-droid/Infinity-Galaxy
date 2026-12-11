import { describe, expect, it } from 'vitest';
import {
  axis,
  aperture,
  marks,
  focalLength,
  objectX,
  opening,
  play,
  projection,
  rays,
  screen,
} from '../../src/ui/infinity-galaxy/magic-lantern/optics';
function at<T>(a: T[], i: number): T {
  const p = a.at(i);
  if (p === undefined) throw Error('Missing ray point');
  return p;
}
describe('Pru’s magic lantern', () => {
  it('finds two conjugate lens positions with reciprocal sharp picture sizes', () => {
    for (const slide of ['turtle', 'seahorse'] as const) {
      const [a, b] = marks(slide);
      const near = projection(slide, { u: a, turned: true }),
        far = projection(slide, { u: b, turned: false });
      expect(1 / a + 1 / (screen - objectX[slide] - a)).toBeCloseTo(
        1 / focalLength,
        10,
      );
      expect(near.spread).toBeCloseTo(0);
      expect(far.spread).toBeCloseTo(0);
      expect(near.scale * far.scale).toBeCloseTo(1, 10);
      expect(near.scale).toBeGreaterThan(1.7);
      expect(far.scale).toBeLessThan(0.6);
      expect(near.angle).toBe(0);
      expect(far.angle).toBe(180);
    }
  });
  it('uses the screen intersections of the two outer rays for the blur and the inverted image position', () => {
    for (const slide of ['turtle', 'seahorse'] as const)
      for (const u of [80, 100.7, 140, 165, 195, 219.3, 247])
        for (const turned of [true, false]) {
          const setup = { u, turned },
            p = projection(slide, setup);
          const [top, bottom] = rays(slide, setup);
          expect(at(top, 1).y).toBe(axis - aperture);
          expect(at(bottom, 1).y).toBe(axis + aperture);
          expect(at(top, 2).x).toBe(screen);
          expect(at(bottom, 2).x).toBe(screen);
          expect(Math.abs(at(top, 2).y - at(bottom, 2).y) / 2).toBeCloseTo(
            p.spread,
            10,
          );
          expect((at(top, 2).y + at(bottom, 2).y) / 2 - axis).toBeCloseTo(
            -(at(top, 0).y - axis) * p.scale,
            10,
          );
        }
  });
  it('keeps focus and slide orientation independent and retains the two personally focused slides in either order', () => {
    for (const first of ['turtle', 'seahorse'] as const) {
      let s = play(opening, { type: 'choose', slide: first });
      for (let i = 0; i < 2; i++) {
        const slide = s.slide;
        s = play(s, { type: 'light' });
        expect(s.result).toBe('blur');
        const u = (i === 0 ? marks(slide)[0] : marks(slide)[1]) + 0.63;
        s = play(s, { type: 'place', u });
        s = play(s, { type: 'light' });
        expect(s.result).toBe('upside-down');
        expect(s.setups[slide].u).toBe(u);
        s = play(s, { type: 'turn' });
        s = play(s, { type: 'light' });
        expect(s.phase).toBe('lit');
        expect(s.earned[slide]).toEqual({ u, turned: true });
        s = play(s, { type: i === 0 ? 'next' : 'show' });
      }
      expect(s.phase).toBe('nursery');
      expect(Object.keys(s.earned)[0]).toBe(first);
      expect(play(s, { type: 'replay' })).toBe(opening);
    }
  });
});
