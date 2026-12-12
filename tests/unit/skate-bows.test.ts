import { describe, expect, it } from 'vitest';
import {
  grip,
  laces,
  opening,
  other,
  strand,
  target,
  tie,
  usable,
  type Bow,
  type Lace,
} from '../../src/ui/infinity-galaxy/skate-bows/laces';
function land(s: Bow, id: Lace) {
  return tie(s, { type: 'place', id, point: target(s, id) });
}
describe('Tess’s two-loop bow', () => {
  it('can lead with either tip, fold either loop first and pass either loop on top', () => {
    for (const base of laces)
      for (const first of laces)
        for (const over of laces) {
          let s = land(opening, base);
          expect(s.base).toBe(base);
          expect(usable(s, other(base))).toBe(false);
          const missed = tie(s, {
            type: 'place',
            id: base,
            point: { x: 52, y: -12 },
          });
          expect(missed).toMatchObject({ phase: 'tuck', base, miss: true });
          s = land(missed, base);
          s = land(s, other(base));
          s = land(s, first);
          expect(s.loops[first]).toBe(true);
          expect(usable(s, first)).toBe(false);
          s = land(s, other(first));
          s = land(s, over);
          const past = tie(s, {
            type: 'place',
            id: over,
            point: { x: -52, y: -12 },
          });
          expect(past).toMatchObject({
            phase: 'loop-tuck',
            over,
            loops: { berry: true, honey: true },
            miss: true,
          });
          s = land(past, over);
          s = land(s, other(over));
          expect(s.phase).toBe('ready');
          const rink = tie(s, { type: 'skate' });
          for (const id of laces) {
            const a = strand(s, id, null);
            expect(a.loop).toContain(' C');
            expect(a.tail).toMatch(/^M/);
            expect(strand(rink, id, null)).toEqual(a);
          }
          expect(rink.phase).toBe('rink');
          expect(tie(rink, { type: 'replay' })).toBe(opening);
        }
  });
  it('moves a real tip or bight while it is held, with a retained free end', () => {
    const tip = strand(opening, 'berry', { x: 5, y: -60 });
    expect(tip.tipped).toEqual({ x: 5, y: -60 });
    let s = land(opening, 'berry');
    s = land(s, 'berry');
    s = land(s, 'berry');
    s = land(s, 'honey');
    s = land(s, 'berry');
    const p = { x: 22, y: -80 },
      held = strand(s, 'berry', p),
      rest = strand(s, 'berry', null);
    expect(grip(s, 'berry')).not.toEqual(p);
    expect(held.loop).not.toEqual(rest.loop);
    expect(held.tipped).toEqual(rest.tipped);
    expect(held.tail).not.toBeNull();
  });
});
