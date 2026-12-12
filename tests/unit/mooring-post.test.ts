import { expect, it } from 'vitest';
import {
  drift,
  holdingForce,
} from '../../src/ui/infinity-galaxy/mooring-post/line';
import {
  bow,
  ends,
  guide,
  moveBoat,
  post,
  turn,
  winding,
} from '../../src/ui/infinity-galaxy/mooring-post/rig';
it('gives a straight line only its tail tension and a loose end no grip', () => {
  expect(holdingForce(0, 1)).toBe(1);
  expect(holdingForce(3, 0)).toBe(0);
});
it('holds the heavier ferry with more contact around the same fixed post', () => {
  expect(drift(2, 4, 1, 1)).toBeGreaterThan(2);
  expect(drift(2, 4, 2, 1)).toBe(2);
  expect(drift(2, 4, 2, 0.2)).toBeGreaterThan(2);
});
it('holds where the ferry already is and catches overshoot at the soft end stop', () => {
  expect(drift(5, 2, 2, 1)).toBe(5);
  expect(drift(11, 4, 0, 0)).toBe(12);
});
it('meets the stationary wooden post tangentially on the way in and out, even after a partial turn', () => {
  for (const position of [0, 4.8, 9.6, 12]) {
    const g = { position, wraps: 1.375, tail: 0.48 },
      p = bow(position),
      h = ends(g),
      trace = winding(g);
    expect(
      (h.entry.x - post.x) * (p.x - h.entry.x) +
        ((h.entry.y - post.y) * (p.y - h.entry.y)) / post.k ** 2,
    ).toBeCloseTo(0, 8);
    expect(trace[0]).toMatchObject(h.entry);
    expect(trace.at(-1)).toMatchObject(h.knot);
    expect(h.b - h.a).toBeCloseTo(1.375 * turn, 10);
    expect(
      (h.knot.x - post.x) * (h.tail.x - h.knot.x) +
        ((h.knot.y - post.y - g.wraps * post.pitch) * (h.tail.y - h.knot.y)) /
          post.k ** 2,
    ).toBeCloseTo(0, 8);
    expect(
      Math.hypot(h.tail.x - h.knot.x, (h.tail.y - h.knot.y) / post.k),
    ).toBeCloseTo(76 + 60 * 0.48, 9);
  }
});
it('winds and unwinds across the seam with a continuous hand and recovers the actual grip length', () => {
  let g = { position: 6, wraps: 0, tail: 0.15 };
  for (const w of [
    ...Array.from({ length: 45 }, (_, i) => i / 20),
    ...Array.from({ length: 35 }, (_, i) => (44 - i) / 20),
  ]) {
    const expected = { ...g, wraps: w };
    g = guide(g, ends(expected).knot, 'wrap');
    expect(g.wraps).toBeCloseTo(w, 6);
  }
  for (const tail of [0.32, 0.7, 0.98, 0.44, 0]) {
    const expected = { ...g, tail };
    g = guide(g, ends(expected).tail, 'tail');
    expect(g.wraps).toBeCloseTo(0.5, 6);
    expect(g.tail).toBeCloseTo(tail, 6);
  }
});
it('lets current take a loose hull, arrests a properly held line and permits a deliberate upstream tow', () => {
  const g = { position: 4, wraps: 0, tail: 0 };
  expect(moveBoat(g, 26, 0).position).toBe(5);
  expect(moveBoat({ ...g, tail: 1 }, 26, 0).position).toBe(4.5);
  expect(moveBoat({ ...g, wraps: 2, tail: 1 }, 26, 1).position).toBe(4);
  expect(moveBoat({ ...g, wraps: 2, tail: 1 }, -26, 1).position).toBe(3);
});
