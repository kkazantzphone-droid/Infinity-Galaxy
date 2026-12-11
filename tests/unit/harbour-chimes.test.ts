import { describe, expect, it } from 'vitest';
import {
  deckTop,
  deckY,
  hooks,
  hookY,
  opening,
  workCrane,
} from '../../src/ui/infinity-galaxy/harbour-chimes/crane';
import type { CraneState } from '../../src/ui/infinity-galaxy/harbour-chimes/crane';
const point = (state: CraneState, x: number) =>
  workCrane(state, { type: 'point', x });
const advance = (state: CraneState) => workCrane(state, { type: 'advance' });
function cycle(state: CraneState) {
  return advance(advance(workCrane(state, { type: 'magnet' })));
}
function pieces(state: CraneState) {
  return [...state.deck.map((item) => item.piece), state.load, ...state.rack]
    .filter(Boolean)
    .toSorted();
}
describe('Iris’s harbour crane', () => {
  it('lowers to the actual selected piece and carries it only after the magnet reaches it', () => {
    const down = workCrane(opening, { type: 'magnet' });
    expect(down.phase).toBe('lowering');
    expect(down.load).toBeNull();
    expect(down.contactY).toBe(deckY(0));
    expect(point(down, 92)).toBe(down);
    const lifted = advance(down);
    expect(lifted.load).toBe('triangle');
    expect(lifted.deck).toHaveLength(3);
    const travel = point(advance(lifted), 80);
    expect(travel.phase).toBe('carry');
    expect(travel.load).toBe('triangle');
    const put = workCrane(travel, { type: 'magnet' });
    expect(put.x).toBe(hooks[1]);
    expect(put.contactY).toBe(hookY);
    expect(advance(put).rack[1]).toBe('triangle');
  });
  it('fails gently on wood or bare deck and recovers a chime from a stack', () => {
    const wood = cycle(point(opening, 36));
    expect(wood.result).toBe('float');
    expect(wood.deck).toEqual(opening.deck);
    const empty = cycle(point(wood, 42));
    expect(empty.result).toBe('empty');
    const loaded = cycle(point(empty, 48));
    const stacked = cycle(point(loaded, 36));
    expect(stacked.result).toBe('dropped');
    expect(deckTop(stacked.deck, 36)).toEqual({
      piece: 'bell',
      x: 36,
      level: 1,
    });
    expect(pieces(stacked)).toEqual(pieces(opening));
    const caught = cycle(stacked);
    expect(caught.load).toBe('bell');
    expect(deckTop(caught.deck, 36)?.piece).toBe('float');
    const early = cycle(point(caught, 54));
    expect(deckTop(early.deck, 54)).toEqual({ piece: 'bell', x: 54, level: 0 });
  });
  it('leaves occupied hooks alone and preserves the child’s arrangement through the breeze', () => {
    let state = cycle(point(cycle(point(opening, 60)), 92));
    expect(state.rack[2]).toBe('tube');
    state = cycle(point(cycle(point(state, 48)), 92));
    expect(state.result).toBe('occupied');
    expect(state.rack[2]).toBe('tube');
    expect(deckTop(state.deck, 92)?.piece).toBe('bell');
    state = cycle(point(cycle(state), 70));
    expect(state.rack[0]).toBe('bell');
    expect(workCrane(state, { type: 'breeze' })).toBe(state);
    state = cycle(point(cycle(point(state, 24)), 81));
    expect(state.phase).toBe('ready');
    expect(state.rack).toEqual(['bell', 'triangle', 'tube']);
    expect(pieces(state)).toEqual(pieces(opening));
    const ending = workCrane(state, { type: 'breeze' });
    expect(ending.phase).toBe('sunrise');
    expect(ending.rack).toBe(state.rack);
    expect(workCrane(ending, { type: 'replay' })).toBe(opening);
  });
  it('lets an arrow stop on a loose chime placed between the usual keyboard steps', () => {
    const dropped = cycle(point(cycle(opening), 42.9));
    const aligned = workCrane(point(dropped, 38), { type: 'right' });
    expect(aligned.x).toBe(42.9);
    expect(cycle(aligned).load).toBe('triangle');
  });
});
