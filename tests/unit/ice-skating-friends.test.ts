import { describe, it, expect } from 'vitest';
import {
  ponds,
  glide,
  clue,
  after,
  cell,
  travel,
  home,
  type Place,
  type Who,
  type Direction,
} from '../../src/ui/infinity-galaxy/ice-skating-friends/skate';
describe('two soft skating rings', () => {
  it('passes an empty mid-pond lantern and stops at the real bank', () => {
    const p = ponds[0],
      s = glide(p, p.start, 0, 'right', 'mint');
    expect(s.to).toBe(9);
    expect(s.length).toBe(4);
    expect(s.stop).toBe('edge');
    expect(travel(s, 0.5)).toEqual(cell(7));
  });
  it('stops exactly one ring diameter from the supporting friend', () => {
    const p = ponds[0],
      park = glide(p, p.start, 1, 'up', 'mint'),
      q = after(p.start, park),
      stop = glide(p, q, 0, 'right', 'violet');
    expect(stop.to).toBe(7);
    expect(stop.stop).toBe('friend');
    expect(cell(q[1]).x - travel(stop, 1).x).toBe(85);
    expect(glide(p, after(q, stop), 0, 'right', 'mint').length).toBe(0);
  });
  it('each original pond has a short path which uses both friends', () => {
    for (const p of ponds) {
      let q: Place = p.start;
      const stops = [];
      for (let i = 0; i < 8 && !home(p, q); i++) {
        const t = clue(p, q);
        if (!t) throw Error('Missing skating hint');
        q = after(q, t);
        stops.push(t.stop);
      }
      expect(home(p, q)).toBe(true);
      expect(stops).toContain('friend');
      expect(clue(p, q)).toBeNull();
    }
  });
  it('does not cross snow or transfer one friend into another footprint', () => {
    const p = ponds[1];
    const shortcut: readonly [Who, Direction][] = [
      [0, 'right'],
      [1, 'left'],
      [1, 'down'],
      [0, 'left'],
      [0, 'up'],
    ];
    let q = p.start;
    for (const [i, d] of shortcut) {
      const t = glide(p, q, i, d, 'peach');
      q = after(q, t);
      expect(q[0]).not.toBe(q[1]);
      expect(t.length).toBeGreaterThan(0);
    }
    expect(q).toEqual(p.goals);
  });
});
