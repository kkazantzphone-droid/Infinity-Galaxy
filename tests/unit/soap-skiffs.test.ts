import { describe, it, expect } from 'vitest';
import {
  berthed,
  blot,
  dab,
  fresh,
  launch,
  notch,
  onCork,
  pollen,
  pull,
  radius,
  soap,
  spread,
  type Place,
} from '../../src/ui/infinity-galaxy/soap-skiffs/water';
describe('a surface-tension boat with an actual cork outline', () => {
  for (const stage of [0, 1] as const) {
    it(
      'treats the three open notches as water even on a turned hull ' + stage,
      () => {
        for (const a of [-2, -0.4, 0, 1.3, 3.8]) {
          const pose = { ...fresh(stage), a };
          expect(onCork(stage, pose, pose)).toBe(true);
          for (const corner of [0, 1, 2] as const)
            expect(onCork(stage, pose, notch(stage, pose, corner))).toBe(false);
        }
      },
    );
    it(
      'balances in clean water and twists in opposite directions from the two corners ' +
        stage,
      () => {
        const boat = fresh(stage),
          t = launch(stage);
        expect(pull(stage, boat, [])).toEqual({ x: 0, y: 0, moment: 0 });
        const shots = ([0, 1, 2] as const).map((n) =>
          dab(stage, t, notch(stage, boat, n)),
        );
        const [upper, middle, lower] = shots as [
          (typeof shots)[number],
          (typeof shots)[number],
          (typeof shots)[number],
        ];
        expect(upper.first.moment).toBeGreaterThan(35);
        expect(lower.first.moment).toBeLessThan(-35);
        expect(middle.trip.boat.x).toBeGreaterThan(upper.trip.boat.x + 12);
        expect(upper.trip.boat.a).toBeGreaterThan(0.1);
        expect(lower.trip.boat.a).toBeLessThan(-0.1);
        expect(middle.frames[0]).toEqual(boat);
        expect(middle.frames).toHaveLength(25);
        expect(t.patches).toEqual([]);
      },
    );
    it(
      'admits two physically different approaches to the same landing ' + stage,
      () => {
        const routes: Place[][] = stage
          ? [
              [2, 2, 2, 1],
              [2, 2, 1, 2],
            ]
          : [
              [1, 1, 1],
              [1, 0, 1],
            ];
        const arrivals = routes.map((route) => {
          let t = launch(stage);
          for (const n of route)
            t = dab(stage, t, notch(stage, t.boat, n)).trip;
          expect(berthed(stage, t.boat)).toBe(true);
          return t.boat;
        });
        expect(arrivals[0]).not.toEqual(arrivals[1]);
      },
    );
  }
  it('spreads the film, pushes local pollen and leaves a weaker second dab that blotting restores', () => {
    const t = launch(0),
      at = { x: 63, y: 62 },
      seed = { x: 69, y: 63 },
      one = dab(0, t, at),
      two = dab(0, one.trip, at);
    expect(one.added).toBe(1);
    expect(two.added).toBeLessThan(0.45);
    expect(Math.abs(two.trip.boat.x - t.boat.x)).toBeLessThan(1);
    expect(pollen(seed, one.trip.patches).x).toBeGreaterThan(seed.x);
    expect(pollen({ x: 440, y: 275 }, one.trip.patches)).toEqual({
      x: 440,
      y: 275,
    });
    const [patch] = one.trip.patches;
    if (!patch) throw new Error('The first dab must leave a soap patch');
    expect(radius(patch)).toBeGreaterThan(9);
    expect(soap(at, spread([patch], 2))).toBeLessThan(soap(at, [patch]));
    expect(spread([patch], 13)).toEqual([]);
    const clean = blot(two.trip, at);
    expect(clean.boat).toEqual(two.trip.boat);
    expect(clean.patches).toEqual([]);
    expect(dab(0, clean, at).added).toBe(1);
  });
});
