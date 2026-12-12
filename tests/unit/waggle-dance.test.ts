import { describe, expect, it } from 'vitest';
import {
  dance,
  destination,
  fitRun,
  flowers,
  kinds,
  launch,
  lengthen,
  mapScale,
  opening,
  patch,
  turn,
} from '../../src/ui/infinity-galaxy/waggle-dance/dances';
import type {
  Flower,
  Hive,
  Point,
} from '../../src/ui/infinity-galaxy/waggle-dance/dances';
const beforeArrival = (s: Hive, run: Point) =>
  dance(dance(s, { type: 'pose', run }), { type: 'send' });
const arrive = (s: Hive) => dance(dance(s, { type: 'next' }), { type: 'next' });
function capture(s: Hive, flower: Flower, offset: Point = { x: 0, y: 0 }) {
  const target = flowers[flower],
    v = {
      x: (target.x + offset.x - launch.x) / mapScale,
      y: (target.y + offset.y - launch.y) / mapScale,
    };
  return arrive(dance(arrive(beforeArrival(s, v)), { type: 'collect' }));
}
describe('Rumi’s waggle dance', () => {
  it('lets a freehand run reach every poppy head and leaves the grass above the central bloom empty', () => {
    for (const [x, y] of [
      [448, 303],
      [480, 270],
      [536, 294],
    ] as const) {
      const end = destination(
        fitRun((x - launch.x) / mapScale, (y - launch.y) / mapScale),
      );
      expect(patch(end)).toBe('poppy');
    }
    expect(patch({ x: 488, y: 233 })).toBe(null);
  });
  it('sends the true vector on the scaled, sun-aligned meadow in every direction', () => {
    for (const [x, y] of [
      [15, 57],
      [-42, -45],
      [80, -1],
      [-110, 64],
    ] as const) {
      const v = fitRun(x, y),
        end = destination(v);
      expect(end.x - launch.x).toBeCloseTo(v.x * mapScale);
      expect(end.y - launch.y).toBeCloseTo(v.y * mapScale);
      expect(end.x).toBeGreaterThan(24);
      expect(end.y).toBeLessThan(376);
    }
    expect(
      patch(
        destination(
          turn(lengthen(lengthen(lengthen(opening.run, 1), 1), 1), -1),
        ),
      ),
    ).toBe('cornflower');
    let east = turn(turn(opening.run, 1), 1);
    for (let n = 0; n < 4; n++) east = lengthen(east, 1);
    expect(patch(destination(east))).toBe('poppy');
  });
  it('lets short and wrong-heading runs end in grass with photos and traces intact for revision', () => {
    for (const run of [
      { x: -21, y: -21 },
      { x: -82, y: 0 },
    ]) {
      const missed = arrive(beforeArrival(opening, run));
      expect(missed.phase).toBe('grass');
      expect(missed.records).toHaveLength(0);
      expect(missed.trip?.end).toEqual(destination(missed.run));
      expect(dance(missed, { type: 'again' }).phase).toBe('dance');
    }
  });
  it.each(kinds)(
    'retains the child’s exact successful recordings and does not collect %s twice',
    (first) => {
      const other = first === 'cornflower' ? 'poppy' : 'cornflower',
        firstHive = capture(opening, first, { x: 7, y: -4 });
      const prior = firstHive.records[0];
      if (!prior) throw Error('missing pollen');
      const repeat = arrive(beforeArrival(firstHive, prior.vector));
      expect(repeat.phase).toBe('known');
      expect(repeat.records).toBe(firstHive.records);
      const ready = capture(dance(repeat, { type: 'again' }), other, {
        x: -5,
        y: 8,
      });
      expect(ready.phase).toBe('ready');
      expect(ready.records.map((r) => r.flower)).toEqual([first, other]);
      expect(ready.records[0]).toBe(prior);
      const opened = dance(ready, { type: 'open' });
      for (const index of [1, 0]) {
        const reel = dance(opened, { type: 'reel', index });
        expect(reel.records[index]).toBe(ready.records[index]);
        expect(arrive(reel).phase).toBe('hive');
      }
    },
  );
});
