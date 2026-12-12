import { describe, expect, it } from 'vitest';
import {
  along,
  bank,
  normal,
  opening,
  plough,
  roadTo,
  snowFront,
} from '../../src/ui/infinity-galaxy/snowplough/snow';
import type {
  Route,
  Side,
  SnowState,
} from '../../src/ui/infinity-galaxy/snowplough/snow';

function push(state: SnowState, side: Side) {
  return plough(
    plough(plough(state, { type: 'tip', side }), { type: 'push' }),
    { type: 'settle' },
  );
}
function reverse(state: SnowState) {
  return plough(plough(state, { type: 'reverse' }), { type: 'settle' });
}
describe('Edda’s snowplough', () => {
  it('physically separates the two blade directions on straight and slanting roads', () => {
    for (const route of ['clinic', 'library'] as const)
      for (const road of roadTo(route)) {
        const mid = along(road, 0.55),
          left = normal(road);
        for (const side of ['left', 'right'] as const) {
          const pile = bank(road, side);
          expect(
            (pile.x - mid.x) * left.x + (pile.y - mid.y) * left.y,
          ).toBeCloseTo(side === 'left' ? 32 : -32);
          expect(snowFront({ road, side }, 0)).toEqual(road.from);
          const end = snowFront({ road, side }, 1);
          expect(end.x).toBeCloseTo(pile.x);
          expect(end.y).toBeCloseTo(pile.y);
        }
      }
  });
  it('keeps an occupied doorway blocked until reversing only the last actual cut', () => {
    const first = push(opening, 'right'),
      blocked = push(first, 'right');
    expect(blocked.phase).toBe('blocked');
    expect(blocked.cuts).toHaveLength(2);
    expect(plough(blocked, { type: 'send' })).toBe(blocked);
    expect(plough(blocked, { type: 'push' })).toBe(blocked);
    const backed = reverse(blocked);
    expect(backed.cuts).toEqual(first.cuts);
    expect(backed.phase).toBe('plough');
    expect(push(backed, 'left').phase).toBe('choose');
  });
  it.each(['clinic', 'library'] as const)(
    'retraces the saved %s delivery through all four cuts, then replays',
    (route: Route) => {
      const fork = push(push(opening, 'left'), 'left'),
        chosen = plough(fork, { type: 'choose', route }),
        bend = push(chosen, 'right');
      const safe = route === 'clinic' ? 'right' : 'left',
        wrong = push(bend, safe === 'left' ? 'right' : 'left');
      expect(wrong.phase).toBe('blocked');
      const restored = reverse(wrong);
      expect(restored.cuts).toEqual(bend.cuts);
      expect(restored.route).toBe(route);
      const ready = push(restored, safe);
      expect(ready.phase).toBe('ready');
      expect(ready.cuts.map((c) => c.road)).toEqual(roadTo(route));
      let delivery = plough(ready, { type: 'send' });
      for (let i = 1; i <= 4; i++) {
        delivery = plough(delivery, { type: 'next' });
        expect(delivery.stop).toBe(i);
        expect(delivery.cuts).toBe(ready.cuts);
      }
      expect(delivery.phase).toBe('arrived');
      expect(plough(delivery, { type: 'replay' })).toEqual(opening);
    },
  );
  it('allows the other delivery after backing down from a branch to the fork', () => {
    const fork = push(push(opening, 'right'), 'left'),
      chosen = plough(fork, { type: 'choose', route: 'clinic' });
    const again = reverse(push(chosen, 'right'));
    expect(again.phase).toBe('choose');
    expect(again.route).toBe(null);
    expect(plough(again, { type: 'choose', route: 'library' }).route).toBe(
      'library',
    );
  });
});
