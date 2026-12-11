import { describe, expect, it } from 'vitest';
import {
  boats,
  colourOf,
  loftPhase,
  opening,
  orders,
  workSail,
} from '../../src/ui/infinity-galaxy/sail-loft/colour';
import type {
  LoftState,
  Pigment,
} from '../../src/ui/infinity-galaxy/sail-loft/colour';

function dip(state: LoftState, pigment: Pigment): LoftState {
  const lowered = workSail(state, { type: 'dye', pigment });
  const coloured = workSail(lowered, { type: 'advance' });
  return workSail(coloured, { type: 'advance' });
}

describe('Sail Loft', () => {
  it('lowers white linen before marking it at contact and raising it', () => {
    const white = workSail(opening, { type: 'boat', boat: 0 });
    const down = workSail(white, { type: 'dye', pigment: 'blue' });
    expect(loftPhase(down)).toBe('dipping');
    expect(colourOf(down.sails[0].dyes)).toBe('white');
    expect(workSail(down, { type: 'boat', boat: 1 })).toBe(down);
    expect(workSail(down, { type: 'rinse' })).toBe(down);
    const up = workSail(down, { type: 'advance' });
    expect(loftPhase(up)).toBe('lifting');
    expect(up.sails[0].dyes).toEqual(['blue']);
    const one = workSail(up, { type: 'advance' });
    expect(loftPhase(one)).toBe('one');
    expect(workSail(one, { type: 'advance' })).toBe(one);
    const twice = dip(one, 'blue');
    expect(twice.same).toBe(true);
    expect(twice.sails[0].dyes).toEqual(['blue']);
    expect(workSail(twice, { type: 'hoist' })).toBe(twice);
  });

  it.each(boats)(
    'makes the pictured sail on boat %i in either dye order',
    (boat) => {
      const [first, second] = orders[boat];
      for (const [a, b] of [
        [first, second],
        [second, first],
      ] as const) {
        const selected = workSail(opening, { type: 'boat', boat });
        const match = dip(dip(selected, a), b);
        expect(loftPhase(match)).toBe('match');
        expect(colourOf(match.sails[boat].dyes)).toBe(
          ['green', 'orange', 'purple'][boat],
        );
        expect(match.sails[boat].dyes).toEqual([a, b]);
        expect(dip(match, a)).toBe(match);
        const hoisted = workSail(match, { type: 'hoist' });
        expect(hoisted.sails[boat]).toEqual({ dyes: [a, b], hoisted: true });
        expect(workSail(hoisted, { type: 'boat', boat })).toBe(hoisted);
      }
    },
  );

  it('keeps partially dyed and hoisted sails through a mistake, rinse and a late fleet launch', () => {
    let state = dip(workSail(opening, { type: 'boat', boat: 1 }), 'red');
    state = workSail(state, { type: 'boat', boat: 2 });
    state = workSail(dip(dip(state, 'red'), 'blue'), { type: 'hoist' });
    state = workSail(state, { type: 'boat', boat: 0 });
    state = dip(dip(state, 'red'), 'yellow');
    expect(loftPhase(state)).toBe('wrong');
    expect(colourOf(state.sails[0].dyes)).toBe('orange');
    expect(workSail(state, { type: 'hoist' })).toBe(state);
    expect(workSail(state, { type: 'launch' })).toBe(state);
    state = workSail(state, { type: 'rinse' });
    expect(loftPhase(state)).toBe('white');
    expect(state.sails[2]).toEqual({ dyes: ['red', 'blue'], hoisted: true });
    state = workSail(dip(dip(state, 'yellow'), 'blue'), { type: 'hoist' });
    state = workSail(state, { type: 'boat', boat: 1 });
    expect(state.sails[1].dyes).toEqual(['red']);
    state = workSail(dip(state, 'yellow'), { type: 'hoist' });
    expect(loftPhase(state)).toBe('ready');
    expect(workSail(state, { type: 'advance' })).toBe(state);
    const fleet = workSail(state, { type: 'launch' });
    expect(loftPhase(fleet)).toBe('fleet');
    expect(fleet.sails.map((s) => colourOf(s.dyes))).toEqual([
      'green',
      'orange',
      'purple',
    ]);
    expect(workSail(fleet, { type: 'replay' })).toBe(opening);
  });
});
