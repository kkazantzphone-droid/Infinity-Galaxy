import { describe, expect, it } from 'vitest';
import {
  bands,
  levels,
  opening,
  orders,
  silhouette,
  targets,
  turnWheel,
  withinOrder,
} from '../../src/ui/infinity-galaxy/pottery-wheel/clay';
import type {
  Order,
  Profile,
  WheelState,
} from '../../src/ui/infinity-galaxy/pottery-wheel/clay';

function shape(state: WheelState, order: Order, clay: Profile) {
  let next = turnWheel(state, { type: 'order', order });
  for (const band of bands)
    next = turnWheel(next, { type: 'shape', band, width: clay[band] });
  return next;
}
describe('Mira’s Pottery Wheel', () => {
  it('moves the actual upper, middle and lower edges independently', () => {
    for (const order of orders) {
      for (const band of bands) {
        const start = turnWheel(opening, { type: 'order', order });
        const next = turnWheel(start, { type: 'shape', band, width: 107 });
        expect(next.pots[order].clay).toEqual({
          ...start.pots[order].clay,
          [band]: 107,
        });
        expect(silhouette(order, next.pots[order].clay)).toContain(
          `107 ${levels[order][band]}`,
        );
        expect(turnWheel(next, { type: 'undo' }).pots[order].clay).toEqual(
          start.pots[order].clay,
        );
      }
    }
  });
  it('retains the independent unfinished pots and lets a child reshape an accepted order', () => {
    let s = turnWheel(opening, { type: 'order', order: 'jar' });
    s = turnWheel(s, { type: 'shape', band: 'foot', width: 1000 });
    expect(s.pots.jar.clay.foot).toBe(124);
    s = turnWheel(s, { type: 'check' });
    expect(s.feedback).toBe('retry');
    expect(turnWheel(s, { type: 'fire' })).toBe(s);
    s = shape(s, 'bowl', targets.bowl);
    s = turnWheel(s, { type: 'check' });
    expect(s.phase).toBe('review');
    s = turnWheel(s, { type: 'shape', band: 'rim', width: 94 });
    expect(s.phase).toBe('shape');
    s = turnWheel(s, { type: 'order', order: 'jar' });
    expect(s.pots.jar.clay.foot).toBe(124);
    expect(s.pots.bowl.clay.rim).toBe(94);
  });
  it('fires a range of genuinely different accepted silhouettes in either order and keeps both at market', () => {
    for (const [first, second] of [
      ['bowl', 'jar'],
      ['jar', 'bowl'],
    ] as const) {
      let state = opening;
      for (const order of [first, second]) {
        const clay = {
          rim: targets[order].rim + 8,
          belly: targets[order].belly - 9,
          foot: targets[order].foot + 7,
        };
        expect(bands.every((b) => withinOrder(order, clay, b))).toBe(true);
        state = turnWheel(shape(state, order, clay), { type: 'check' });
        expect(state.feedback).toBe('match');
        state = turnWheel(state, { type: 'fire' });
        expect(state.pots[order].clay).toEqual(clay);
        expect(state.pots[order].fired).toBe(true);
        expect(turnWheel(state, { type: 'order', order })).toBe(state);
      }
      expect(state.phase).toBe('ready');
      const market = turnWheel(state, { type: 'market' });
      expect(market.phase).toBe('market');
      expect(market.pots).toEqual(state.pots);
      expect(turnWheel(market, { type: 'replay' })).toBe(opening);
    }
  });
});
