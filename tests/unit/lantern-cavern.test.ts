import { describe, expect, it } from 'vitest';
import {
  bearings,
  glassRadius,
  lamp,
  lightCavern,
  opening,
  phase,
  pictures,
  reflected,
  segment,
  trace,
  windows,
} from '../../src/ui/infinity-galaxy/lantern-cavern/reflection';
import type {
  Angles,
  CavernState,
  Mirror,
  Picture,
  Point,
} from '../../src/ui/infinity-galaxy/lantern-cavern/reflection';
const solutions: Readonly<Record<Picture, Angles>> = {
  moth: [10, -55],
  fern: [5, 5],
};
const unit = (p: Point, q: Point) => {
  const l = Math.hypot(q.x - p.x, q.y - p.y);
  return { x: (q.x - p.x) / l, y: (q.y - p.y) / l };
};
function aim(state: CavernState, picture: Picture) {
  const angles = solutions[picture];
  return lightCavern(
    lightCavern(state, { type: 'angle', mirror: 0, angle: angles[0] }),
    { type: 'angle', mirror: 1, angle: angles[1] },
  );
}
describe('Sola’s lantern cavern', () => {
  it('reflects through both finite mirrors to the edge of either real glass window', () => {
    for (const picture of pictures) {
      const { rays, hit } = trace(solutions[picture]);
      expect(hit).toBe(picture);
      expect(rays.map((r) => r.end)).toEqual(['mirror0', 'mirror1', picture]);
      expect(rays[0]?.from).toEqual(lamp);
      const to = rays.at(-1)?.to;
      if (!to) throw new Error('Missing endpoint');
      expect(
        Math.hypot(to.x - windows[picture].x, to.y - windows[picture].y),
      ).toBeCloseTo(glassRadius, 6);
      for (const mirror of [0, 1] as const) {
        const incoming = rays[mirror],
          out = rays[mirror + 1];
        if (!incoming || !out) throw new Error('Missing mirror ray');
        const { a, b, tangent } = segment(mirror, solutions[picture][mirror]);
        expect(incoming.to).toEqual(out.from);
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(
          Math.hypot(a.x - out.from.x, a.y - out.from.y) +
            Math.hypot(b.x - out.from.x, b.y - out.from.y),
          5,
        );
        const d = reflected(unit(incoming.from, incoming.to), tangent),
          expected = unit(out.from, out.to);
        expect(d.x).toBeCloseTo(expected.x, 6);
        expect(d.y).toBeCloseTo(expected.y, 6);
      }
    }
  });
  it('resolves every permitted pair of angles to a finite ray and never invents contacts beyond a mirror tip', () => {
    const seen = new Set<string>();
    for (const a of bearings[0])
      for (const b of bearings[1]) {
        const result = trace([a, b]);
        seen.add(result.hit);
        for (const ray of result.rays)
          expect(Number.isFinite(ray.to.x) && Number.isFinite(ray.to.y)).toBe(
            true,
          );
      }
    expect(seen).toEqual(new Set(['moth', 'fern', 'rock']));
    expect(trace(opening.angles).hit).toBe('rock');
    expect(trace([10, -25]).rays.map((r) => r.end)).toEqual([
      'mirror0',
      'rock',
    ]);
  });
  it('keeps independently chosen glasses despite missing later, then shows both only when invited', () => {
    for (const [first, second] of [
      ['moth', 'fern'],
      ['fern', 'moth'],
    ] as const) {
      let state = lightCavern(opening, { type: 'shine' });
      expect(state.notice).toBe('miss');
      expect(state.earned).toEqual({});
      state = lightCavern(aim(state, first), { type: 'glass', glass: 'aqua' });
      expect(phase(state, trace(state.angles).hit)).toBe('aligned');
      state = lightCavern(state, { type: 'shine' });
      for (const mirror of [0, 1] as Mirror[])
        state = lightCavern(state, {
          type: 'angle',
          mirror,
          angle: opening.angles[mirror],
        });
      state = lightCavern(state, { type: 'shine' });
      expect(state.earned[first]).toBe('aqua');
      state = lightCavern(aim(state, first), {
        type: 'glass',
        glass: 'violet',
      });
      state = lightCavern(state, { type: 'shine' });
      expect(state.earned[first]).toBe('aqua');
      state = lightCavern(aim(state, second), { type: 'shine' });
      expect(state.earned[second]).toBe('violet');
      expect(phase(state, trace(state.angles).hit)).toBe('ready');
      const gallery = lightCavern(state, { type: 'gallery' });
      expect(gallery.gallery).toBe(true);
      expect(gallery.earned).toBe(state.earned);
      expect(lightCavern(gallery, { type: 'replay' })).toBe(opening);
    }
  });
});
