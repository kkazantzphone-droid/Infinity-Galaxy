import { describe, expect, it } from 'vitest';
import {
  bristles,
  feel,
  fresh,
  gates,
  last,
  move,
  perimeter,
  ready,
  reached,
  reeds,
  rim,
  strike,
  surfaceDistance,
  type Lamp,
  type Point,
} from '../../src/ui/infinity-galaxy/whisker-tunnel/senses';
const length = (pts: Point[]) =>
  pts.reduce(
    (a, p, i) =>
      a +
      (i
        ? Math.hypot(p.x - (pts[i - 1]?.x ?? p.x), p.y - (pts[i - 1]?.y ?? p.y))
        : 0),
    0,
  );
describe('Tove’s six tactile whiskers', () => {
  it('starts in clear light with three distinct free whiskers on each cheek and no marks', () => {
    const j = fresh(),
      lines = bristles('sun', last(j));
    expect(lines.map((v) => v.length)).toEqual([59, 52, 40, 59, 52, 40]);
    expect(lines.every((v) => v.touch === null)).toBe(true);
    for (const l of lines) expect(length(l.points)).toBeCloseTo(l.length, 7);
    expect(j.marks).toEqual([[], []]);
  });
  it('finds the near physical surface including a rounded reed end, and ignores a ray that passes above it', () => {
    const w = reeds.sun[0];
    expect(strike(w, { x: 200, y: 206 }, { x: 1, y: 0 }, 60)?.at).toEqual({
      x: 238,
      y: 206,
    });
    const hit = strike(w, { x: 200, y: w.top - 3 }, { x: 1, y: 0 }, 60);
    expect(hit?.at.x).toBeCloseTo(w.x - Math.sqrt(40), 8);
    expect(strike(w, { x: 200, y: w.top - 8 }, { x: 1, y: 0 }, 60)).toBeNull();
    for (let s = 0; s < perimeter(w); s += 1.3)
      expect(surfaceDistance(w, rim(w, s))).toBeCloseTo(0, 7);
  });
  it('bends only touching fibres along real material without appreciably changing their lengths', () => {
    for (const y of [114, 124, 141, 206, 244, 268])
      for (const x of [198, 208, 222]) {
        const lines = bristles('sun', { x, y, heading: 0, sweep: 0 });
        for (const l of lines) {
          expect(Math.abs(length(l.points) - l.length)).toBeLessThan(0.08);
          if (l.touch) {
            const w = reeds.sun[l.touch.wall];
            if (!w) throw Error('missing reed');
            expect(surfaceDistance(w, l.touch.at)).toBeCloseTo(0, 5);
            for (const q of l.points)
              expect(surfaceDistance(w, q)).toBeGreaterThan(-0.001);
          }
        }
      }
  });
  it('stops at a nose-to-reed contact and leaves the other screen unmarked', () => {
    const before = fresh(),
      j = move('sun', before, 190, 0);
    expect(j.blocked).toBe(true);
    expect(last(j).x + 16).toBeCloseTo(238);
    expect(j.marks[0].length).toBeGreaterThan(1);
    expect(j.marks[1]).toHaveLength(0);
    expect(before.marks[0]).toHaveLength(0);
    expect(before.frames).toHaveLength(1);
    const back = move('sun', j, -32, 0);
    expect(last(back).x).toBeLessThan(200);
    expect(back.marks[0]).toEqual(expect.arrayContaining(j.marks[0]));
  });
  it('sweeps the six lengths at the same physical position and keeps the first observation of each local mark', () => {
    const j = move('bell', fresh(), 40, 0),
      f = last(j),
      a = feel('bell', j),
      b = feel('bell', a);
    expect(last(a)).toMatchObject({ x: f.x, y: f.y, sweep: -22 });
    expect(last(b).sweep).toBe(22);
    expect(last(feel('bell', b)).sweep).toBe(0);
    for (const bin of j.marks[0]) expect(b.seen[0][bin]).toBe(j.seen[0][bin]);
  });
  it('keeps the gate waiting after a completely clear detour; both physical screens must have been felt', () => {
    let j = fresh();
    for (const [x, y] of [
      [0, -150],
      [350, 0],
      [0, 116],
    ])
      j = move('sun', j, x ?? 0, y ?? 0);
    expect(reached('sun', j)).toBe(true);
    expect(j.marks).toEqual([[], []]);
    expect(ready('sun', j)).toBe(false);
  });
  it('accepts opposite corridors for each light and stores different observed rims and actual routes', () => {
    for (const k of ['sun', 'bell'] as Lamp[]) {
      const result = [-1, 1].map((s) => {
        let j = fresh();
        for (const [x, y] of [
          [90, 0],
          [0, s * 132],
          [110, 0],
          [0, -s * 132],
          [70, 0],
          [0, s * 132],
          [146, 0],
        ])
          j = move(k, j, x ?? 0, y ?? 0);
        j = move(k, j, 0, gates[k].y - last(j).y);
        expect(ready(k, j)).toBe(true);
        for (const f of j.frames)
          for (const r of reeds[k])
            expect(surfaceDistance(r, f)).toBeGreaterThan(15.99);
        return j;
      });
      expect(result[0]?.marks).not.toEqual(result[1]?.marks);
      expect(result[0]?.frames).not.toEqual(result[1]?.frames);
    }
  });
});
