import { describe, expect, it } from 'vitest';
import {
  exchange,
  hide,
  lift,
  lookBack,
  nextGuest,
  pointOf,
  pull,
  retrace,
  slots,
  slotX,
  start,
  tableau,
  toyTrail,
  type Pair,
  type Picnic,
  type Cup,
} from '../../src/ui/infinity-galaxy/peekaboo-picnic/picnic';
const pairs = [0, 1] as const;
function shuffled(s: Picnic, slot: Cup, a: Pair, b: Pair) {
  let p = hide(s, slot);
  p = pull(p, a, 1);
  return pull(p, b, 1);
}
describe('Posy’s moving picnic cups', () => {
  it('the two cups traverse opposite arcs without changing places until the ribbon is fully pulled', () => {
    const s = hide(start(), 0);
    const mid = pull(s, 0, 0.5),
      visible = tableau(mid);
    const back = pointOf(0, visible.pair, visible.t),
      front = pointOf(1, visible.pair, visible.t);
    expect(back.x).toBeCloseTo(front.x, 11);
    expect(front.y - back.y).toBe(114);
    expect(pointOf(2, visible.pair, visible.t)).toEqual({
      x: slotX(2),
      y: 221,
    });
    expect(mid.order).toEqual(s.order);
    expect(pull(mid, 1, 0.6)).toBe(mid);
    expect(pull(mid, 0, 0)).toEqual(s);
    const complete = pull(mid, 0, 1);
    expect(complete.order).toEqual([1, 0, 2]);
    expect(complete.carrier).toBe(0);
  });
  it('each starting seat and each pair of exchanges has exactly one correct cup, and wrong guesses leave the toy available', () => {
    for (const round of pairs)
      for (const slot of slots)
        for (const a of pairs)
          for (const b of pairs) {
            const s = shuffled(start(round), slot, a, b);
            expect(s.phase).toBe('guess');
            expect(s.order).toEqual(
              exchange(exchange(start(round).order, a), b),
            );
            let before = s;
            const home = s.order.indexOf(s.carrier as Cup) as Cup;
            for (const n of slots)
              if (n !== home) {
                before = lift(before, n);
                expect(before.phase).toBe('guess');
                expect(before.shown).toBe(s.order[n]);
              }
            expect(lift(before, home).phase).toBe('found');
          }
  });
  it('a slow second look replays the original arrangement and both exchange middles without moving the real guest', () => {
    const s = shuffled(start(1), 1, 0, 1),
      history = lookBack(s);
    expect(tableau(history).order).toEqual([2, 0, 1]);
    expect(tableau(retrace(history, 0.25))).toEqual({
      order: [2, 0, 1],
      pair: 0,
      t: 0.5,
    });
    expect(tableau(retrace(history, 0.75))).toEqual({
      order: [0, 2, 1],
      pair: 1,
      t: 0.5,
    });
    const end = retrace(history, 1);
    expect(end.phase).toBe('guess');
    expect(end.order).toBe(s.order);
    expect(end.carrier).toBe(s.carrier);
  });
  it('the two tea trays keep the actual toy, cover and travelled lane, including a toy that stayed still', () => {
    const one = shuffled(start(), 0, 0, 1);
    const two = shuffled(nextGuest(lift(one, 2)), 0, 1, 1);
    const tea = nextGuest(lift(two, 0));
    expect(tea.phase).toBe('tea');
    expect(tea.guests.map((v) => v.cup)).toEqual([0, 2]);
    const [first, second] = tea.guests;
    if (!first || !second) throw Error('Missing tea guests');
    const moving = toyTrail(first),
      stationary = toyTrail(second);
    expect(moving[0]?.x).toBe(slotX(0));
    expect(moving.at(-1)?.x).toBe(slotX(2));
    expect(moving[8]?.y).toBe(164);
    expect(stationary.every((p) => p.x === slotX(0) && p.y === 221)).toBe(true);
    expect(nextGuest(tea)).toBe(tea);
  });
});
