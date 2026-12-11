import { describe, expect, it } from 'vitest';
import {
  angleStep,
  crank,
  distance,
  docks,
  driver,
  driven,
  handleAt,
  knobRadius,
  landing,
  opening,
  orbit,
  output,
  pairs,
  radius,
  seatAt,
  wheels,
  type Action,
  type Pair,
  type Ride,
  type Rider,
} from '../../src/ui/infinity-galaxy/clockwork-carousel/gears';
const play = (s: Ride, ...actions: Action[]) => actions.reduce(crank, s);
function deliver(s: Ride, id: Rider, pair: Pair) {
  return play(
    s,
    { type: 'rider', id },
    { type: 'pair', id: pair },
    { type: 'turn', id, input: 180 },
    { type: 'board' },
  );
}
describe('Zuri’s meshing gear pairs', () => {
  it('shares a tooth pitch and exact tangent contact through the full outward and reverse travel', () => {
    for (const pair of pairs) {
      const [a, b] = wheels[pair];
      expect(radius(a) + radius(b)).toBe(distance(driver, driven));
      expect((2 * Math.PI * radius(a)) / a).toBeCloseTo(
        (2 * Math.PI * radius(b)) / b,
        10,
      );
      for (let input = -360; input <= 720; input += 6) {
        const out = output(pair, input);
        expect(radius(a) * input + radius(b) * out).toBeCloseTo(0, 8);
        expect(distance(seatAt(pair, input), driven)).toBeCloseTo(orbit, 8);
        expect(distance(handleAt(input), driver)).toBeCloseTo(knobRadius, 8);
      }
    }
    expect(angleStep(170, -176)).toBe(14);
    expect(angleStep(-176, 170)).toBe(-14);
  });
  it('lands the two useful ratios on the actual docks and keeps the short movement in empty water', () => {
    for (const id of ['reef', 'shell'] as const) {
      const r = { pair: id, input: 180, guest: null };
      const where = landing(r);
      expect(where).toBe(id === 'reef' ? 'rabbit' : 'duck');
      if (!where) throw new Error('Missing dock');
      expect(distance(seatAt(id, 180), docks[where])).toBeCloseTo(0, 8);
      expect(landing({ ...r, input: 90 })).toBeNull();
    }
    const wet = play(
      opening,
      { type: 'pair', id: 'slow' },
      { type: 'turn', id: 'seahorse', input: 180 },
    );
    expect(wet.result).toBe('water');
    expect(crank(wet, { type: 'board' })).toBe(wet);
    expect(crank(wet, { type: 'pair', id: 'reef' })).toBe(wet);
    expect(
      play(
        wet,
        { type: 'turn', id: 'seahorse', input: 0 },
        { type: 'pair', id: 'reef' },
      ).rigs.seahorse.pair,
    ).toBe('reef');
  });
  it('keeps friends on their chosen mount in either order and turns each pair freely on opening night', () => {
    for (const first of ['seahorse', 'dolphin'] as const)
      for (const firstPair of ['reef', 'shell'] as const) {
        const second = first === 'seahorse' ? 'dolphin' : 'seahorse',
          otherPair = firstPair === 'reef' ? 'shell' : 'reef';
        const one = deliver(opening, first, firstPair);
        expect(one.rider).toBe(second);
        const empty = deliver(one, second, firstPair);
        expect(empty.result).toBe('empty');
        expect(empty.order).toEqual([first]);
        const ready = deliver(
          crank(empty, { type: 'turn', id: second, input: 0 }),
          second,
          otherPair,
        );
        expect(ready.order).toEqual([first, second]);
        expect(ready.phase).toBe('ready');
        const night = crank(ready, { type: 'open' });
        expect(night.rigs[first]).toEqual({ ...one.rigs[first], input: 0 });
        expect(night.rigs[second].guest).not.toBe(night.rigs[first].guest);
        const turned = crank(night, { type: 'turn', id: first, input: 540 });
        expect(turned.rigs[first].input).toBe(540);
        expect(turned.rigs[second]).toBe(night.rigs[second]);
        expect(crank(turned, { type: 'pair', id: 'slow' })).toBe(turned);
        expect(crank(turned, { type: 'replay' })).toBe(opening);
      }
  });
});
