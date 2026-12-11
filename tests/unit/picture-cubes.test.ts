import { describe, it, expect } from 'vitest';
import {
  initial,
  blank,
  current,
  roll,
  undo,
  tumble,
  geometry,
  goals,
  faces,
  orient,
  project,
  swipe,
  matches,
  atGoal,
  type Direction,
  type Goal,
  type Vec,
  add,
} from '../../src/ui/infinity-galaxy/picture-cubes/rolling';
const itinerary = (g: Goal, ds: Direction[]) =>
  ds.reduce((p, d) => roll(p, d), blank(g));
const point = (p: ReturnType<typeof tumble>, v: Vec) =>
  add(p.centre, orient(p.axes, v));
describe('Eli’s rigid carved printing block', () => {
  it('rotates every vertex about the shared ground edge and preserves the three unit dimensions', () => {
    for (const t of [0.1, 0.32, 0.5, 0.75, 0.93]) {
      const p = tumble(initial, 'east', t);
      for (const y of [-0.5, 0.5]) {
        const a = point(p, [0.5, y, -0.5]);
        expect(a[0]).toBeCloseTo(0.5, 11);
        expect(a[1]).toBe(y);
        expect(a[2]).toBeCloseTo(0, 11);
      }
      for (const a of p.axes) expect(Math.hypot(...a)).toBeCloseTo(1, 11);
      expect(p.centre[2]).toBeCloseTo(
        0.5 * (Math.cos((t * Math.PI) / 2) + Math.sin((t * Math.PI) / 2)),
        11,
      );
    }
  });
  it('leaves the actual downward carving flat on the tile, with its outward image physically mirrored in the print', () => {
    for (const d of ['east', 'south', 'north', 'west'] as const) {
      const s = roll(blank('boat'), d).stamps[0];
      expect(s).toBeDefined();
      if (!s) throw Error('Missing stamp');
      const face = geometry(s.pose, s.face);
      expect(face.n[2]).toBe(-1);
      for (const p of face.corners) expect(p[2]).toBe(0);
      const [a = 0, b = 0, c = 0, e = 0] = face.matrix;
      expect(a * e - b * c).toBeLessThan(0);
      const sign = s.face;
      expect(sign).toBe(
        { east: 'boat', south: 'leaf', west: 'fish', north: 'moon' }[d],
      );
    }
  });
  it('lands the two visible starting pictures on their own guest cells in one move', () => {
    for (const [g, d] of [
      ['boat', 'east'],
      ['leaf', 'south'],
    ] as const) {
      const p = roll(blank(g), d);
      expect(matches(p)).toBe(true);
      expect(current(p).centre.slice(0, 2)).toEqual(goals[g]);
    }
  });
  it('composes successive rotations rather than assigning a face per destination', () => {
    const a = itinerary('boat', ['east', 'south']),
      b = itinerary('boat', ['south', 'east']);
    expect(current(a).centre).toEqual(current(b).centre);
    expect(current(a).axes).not.toEqual(current(b).axes);
    expect(a.stamps.at(-1)?.face).not.toBe(b.stamps.at(-1)?.face);
  });
  it('keeps erroneous and corrected overlays in actual visit order, and unprints only the last move on Undo', () => {
    const routes: Record<Goal, Direction[]> = {
      boat: ['north', 'east', 'south', 'north', 'west', 'south', 'east'],
      leaf: ['east', 'south', 'west', 'east', 'north', 'west', 'south'],
    };
    for (const g of ['boat', 'leaf'] as const) {
      const wrong = itinerary(g, routes[g].slice(0, 3)),
        all = itinerary(g, routes[g]);
      expect(atGoal(wrong)).toBe(true);
      expect(matches(wrong)).toBe(false);
      expect(matches(all)).toBe(true);
      expect(wrong.stamps[2]?.face).toBe('star');
      expect(all.stamps.slice(0, 3)).toEqual(wrong.stamps);
      expect(all.stamps.at(-1)?.pose.centre).toEqual(
        wrong.stamps[2]?.pose.centre,
      );
      expect(undo(all).stamps).toEqual(all.stamps.slice(0, -1));
    }
  });
  it('keeps a move beyond the paper edge out of the print record; backtracking restores orientation but still stamps', () => {
    const first = roll(blank('boat'), 'west');
    expect(roll(first, 'west')).toBe(first);
    const back = roll(first, 'east');
    for (const face of faces)
      expect(geometry(current(back), face).corners).toEqual(
        geometry(initial, face).corners,
      );
    expect(back.stamps.length).toBe(2);
    expect(back.stamps.at(-1)?.face).toBe('star');
  });
  it('matches projected tap/swipe directions at any allowed continuous fraction', () => {
    for (const [d, dx, dy] of [
      ['east', 1, 0],
      ['south', 0, 1],
      ['west', -1, 0],
      ['north', 0, -1],
    ] as const) {
      const [x, y] = project([dx, dy, 0]),
        p = swipe((x - 323) * 0.48, (y - 226) * 0.48);
      expect(p.direction).toBe(d);
      expect(p.progress).toBeCloseTo(0.48);
    }
  });
});
