import { describe, expect, it } from 'vitest';
import {
  parts,
  opening,
  shapes,
  slide,
  solids,
  startRig,
  windowFor,
  workshop,
  type Bird,
  type Rect,
  type Rig,
} from '../../src/ui/infinity-galaxy/cuckoo-house/joinery';
const overlap = (a: Rect, b: Rect) =>
  a[0] < b[2] - 1e-8 &&
  a[2] > b[0] + 1e-8 &&
  a[1] < b[3] - 1e-8 &&
  a[3] > b[1] + 1e-8;
const rig = (roof: number, fork: number, perch: number): Rig => ({
  roof,
  fork,
  perch,
});
describe('Tansy’s sliding wooden joinery', () => {
  it('stops at the touching edges, even when a single requested drag would jump completely through the obstruction', () => {
    for (const bird of ['gold', 'blue'] as const) {
      const left = slide(bird, startRig, 'perch', -300),
        right = slide(bird, startRig, 'perch', 300);
      expect(left.rig.perch).toBe(-16);
      expect(right.rig.perch).toBe(16);
      expect(left.contact?.a.x).toBe(322);
      expect(right.contact?.a.x).toBe(378);
      expect(right.contact?.a.y).toBe(218);
      expect(right.contact?.b.y).toBe(bird === 'gold' ? 260 : 240);
      const lift = slide(bird, startRig, 'fork', 55);
      expect(lift.rig.fork).toBe(0);
      expect(lift.contact).toMatchObject({
        moving: 'fork',
        other: 'roof',
        a: { x: 341, y: 132 },
        b: { x: 359, y: 132 },
      });
    }
  });
  it('turns the actual pocket depths and fork lengths into different available exits', () => {
    for (const bird of ['gold', 'blue'] as const) {
      const left = bird === 'gold' ? -1 : 1,
        right = -left;
      const a = slide(bird, rig(60, 0, 0), 'fork', 55);
      expect(a.rig.fork).toBe(28);
      expect(a.contact?.a.y).toBe(104);
      expect(slide(bird, a.rig, 'perch', 103 * left).rig.perch).toBe(
        103 * left,
      );
      expect(slide(bird, a.rig, 'perch', 103 * right).rig.perch).toBe(
        16 * right,
      );
      const b = slide(bird, rig(-60, 0, 0), 'fork', 55);
      expect(b.rig.fork).toBe(50);
      expect(b.contact?.a.y).toBe(82);
      for (const side of [-1, 1])
        expect(slide(bird, b.rig, 'perch', 97 * side).rig.perch).toBe(
          97 * side,
        );
      // A raised stem catches the side of its roof pocket, even in reverse.
      const catchPoint = slide(bird, a.rig, 'roof', -60);
      expect(catchPoint.rig.roof).toBe(43);
      expect(catchPoint.contact?.a.x).toBe(359);
      const lowered = slide(bird, catchPoint.rig, 'fork', 0).rig;
      expect(slide(bird, lowered, 'roof', -60).rig.roof).toBe(-60);
    }
  });
  it('keeps every pair of connected solids disjoint through mixed fractional and out-of-range moves', () => {
    let seed = 891;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    for (const bird of ['gold', 'blue'] as const) {
      let current = startRig;
      for (let i = 0; i < 900; i++) {
        const part = parts[Math.floor(random() * 3)] ?? 'roof';
        current = slide(bird, current, part, random() * 280 - 140).rig;
        for (const [a, b] of [
          ['roof', 'fork'],
          ['roof', 'perch'],
          ['fork', 'perch'],
        ] as const) {
          const obstacles = solids(bird, b, current);
          expect(
            solids(bird, a, current).some((rect) =>
              obstacles.some((other) => overlap(rect, other)),
            ),
          ).toBe(false);
        }
      }
      expect(shapes(bird, 'perch').length).toBe(4);
    }
  });
  it('lets both birds keep either window, ordered, with the exact settings used and an independent visual song', () => {
    for (const first of ['gold', 'blue'] as Bird[])
      for (const firstExit of [-1, 1])
        for (const secondExit of [-1, 1]) {
          let s = workshop(opening, { type: 'bird', bird: first });
          s = workshop(s, { type: 'sing' });
          expect(s.order).toEqual([]);
          expect(s.result).toBe('early');
          const other = first === 'gold' ? 'blue' : 'gold';
          for (const [bird, exit] of [
            [first, firstExit],
            [other, secondExit],
          ] as const) {
            const roof = (bird === 'gold' ? exit < 0 : exit > 0) ? 56 : -57;
            s = workshop(s, { type: 'move', part: 'roof', to: roof });
            s = workshop(s, {
              type: 'move',
              part: 'fork',
              to: roof > 0 ? 24 : 46,
            });
            s = workshop(s, { type: 'move', part: 'perch', to: exit * 98 });
            const chosen = s.rigs[bird];
            expect(windowFor(chosen)).toBe(exit < 0 ? 'sun' : 'moon');
            s = workshop(s, { type: 'sing' });
            expect(s.rigs[bird]).toEqual(chosen);
          }
          s = workshop(s, { type: 'show' });
          expect(s.order).toEqual([first, other]);
          expect(workshop(s, { type: 'encore', bird: first }).sung).toBe(first);
          expect(workshop(s, { type: 'replay' })).toBe(opening);
        }
  });
});
