import { describe, it, expect } from 'vitest';
import {
  fresh,
  catchBand,
  suggest,
  edges,
  latch,
  corners,
  perimeter,
  ready,
  cross,
  sites,
  type Band,
  type Pin,
} from '../../src/ui/infinity-galaxy/stretchy-shape-board/bands';
const add = (w: Band, p: Pin) => catchBand(w, suggest(w, p), p);
describe('a taut elastic on the pegboard', () => {
  it('pulls the two sides of one loop and only catches outward smooth pegs', () => {
    let w = fresh(0);
    const start = perimeter(w);
    w = add(w, 'sun');
    expect(w.corners).toContain('sun');
    expect(perimeter(w)).toBeGreaterThan(start);
    w = add(w, 'shell');
    expect(ready(w)).toBe(true);
    expect(corners(w)).toHaveLength(4);
    expect(add(w, 'hook')).toBe(w);
    const p = sites(0);
    for (const [a, b] of edges(w))
      for (const k of corners(w))
        expect(cross(p[a], p[b], p[k])).toBeGreaterThanOrEqual(0);
  });
  it('an inside point only holds from the outside edge with the hook facing the band', () => {
    let w = add(add(fresh(1), 'moon'), 'leaf');
    expect(ready(w)).toBe(false);
    expect(add(w, 'hook')).toBe(w);
    w = latch(w);
    expect(catchBand(w, ['b', 'a'], 'hook')).toBe(w);
    const held = add(w, 'hook');
    expect(ready(held)).toBe(true);
    expect(perimeter(held)).toBeGreaterThan(perimeter(w));
    expect(corners(held)).toEqual(['a', 'moon', 'hook', 'leaf', 'b']);
    expect(latch(held).latched).toBe(false);
  });
  it('preserves different personal peg positions for all four pairs on either board', () => {
    for (const s of [0, 1] as const) {
      const seq = [];
      for (const t of ['sun', 'moon'] as const)
        for (const b of ['leaf', 'shell'] as const) {
          let w = add(add(fresh(s), b), t);
          if (s) w = add(latch(w), 'hook');
          expect(ready(w)).toBe(true);
          seq.push(corners(w).join(','));
        }
      expect(new Set(seq).size).toBe(4);
    }
  });
});
