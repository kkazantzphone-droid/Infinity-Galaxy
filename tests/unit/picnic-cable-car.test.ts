import { describe, expect, it } from 'vitest';
import {
  car,
  cross,
  finished,
  guests,
  lastArrivals,
  pick,
  possible,
  risk,
  seats,
  start,
  suggest,
  visit,
  waiting,
  type Crossing,
  type Passenger,
} from '../../src/ui/infinity-galaxy/picnic-cable-car/journeys';
describe('a supervised cable car between two picnic gardens', () => {
  it('shows the specific friends who need a companion and preserves the original garden', () => {
    const s = start();
    expect(risk(0, s, ['puppy'])).toEqual(['rabbit', 'carrots']);
    expect(cross(0, s, ['puppy'])).toBeNull();
    expect(visit(0, s)).toBe('0000');
    expect(cross(0, s, ['rabbit', 'carrots'])).toBeNull();
    expect(cross(1, s, ['kitten', 'kitten'])).toBeNull();
    expect(cross(0, s, ['bone'])).toBeNull();
    expect(pick(0, s, ['puppy'], 'carrots')).toEqual(['puppy']);
    expect(pick(0, s, ['puppy'], 'puppy')).toEqual([]);
  });
  for (const stage of [0, 1] as const) {
    it(
      'offers a recoverable, safe onward crossing from every reachable state ' +
        stage,
      () => {
        const seen = new Set<string>(),
          queue = [start()];
        for (let i = 0; i < queue.length; i++) {
          const stop = queue[i];
          if (!stop) continue;
          const key = visit(stage, stop);
          if (seen.has(key)) continue;
          seen.add(key);
          for (const party of possible(stage, stop)) {
            const ride = cross(stage, stop, party);
            if (!ride) continue;
            expect(party.length).toBeLessThanOrEqual(seats(stage));
            expect(
              waiting(stage, ride.end, stop.bank).every(
                (g) => !party.includes(g),
              ),
            ).toBe(true);
            queue.push(ride.end);
          }
          let trace = stop;
          for (let n = 0; n < 12 && !finished(stage, trace); n++) {
            const advice = suggest(stage, trace);
            if (!advice) throw new Error('Unrecoverable garden ' + key);
            const next = cross(stage, trace, advice);
            if (!next) throw new Error('Unsafe hint');
            trace = next.end;
          }
          expect(finished(stage, trace)).toBe(true);
        }
        expect(seen.size).toBeGreaterThan(7);
      },
    );
  }
  it('keeps who travelled, in which direction, and the final arrival order', () => {
    const history: Crossing[] = [];
    let s = start();
    for (const party of [
      ['rabbit'],
      [],
      ['carrots'],
      ['rabbit'],
      ['puppy'],
      [],
      ['rabbit'],
    ] as Passenger[][]) {
      const next = cross(0, s, party);
      if (!next) throw new Error('Cannot take this trip');
      history.push(next);
      s = next.end;
    }
    expect(lastArrivals(0, history)).toEqual(['carrots', 'puppy', 'rabbit']);
    expect(history[3]?.from).toBe(1);
    expect(history[3]?.guests).toEqual(['rabbit']);
    expect(finished(0, s)).toBe(true);
    expect(guests[1]).toHaveLength(4);
  });
  it('rolls down the actual middle of the sagging cable in either direction', () => {
    for (const t of [0, 0.12, 0.43, 0.5, 0.75, 1]) {
      expect(car(0, t).x).toBeCloseTo(car(1, 1 - t).x);
      expect(car(0, t).y).toBeCloseTo(car(1, 1 - t).y);
    }
    expect(car(0, 0.5).y).toBeGreaterThan(car(0, 0).y + 15);
  });
});
