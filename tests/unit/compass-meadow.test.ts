import { describe, expect, it } from 'vitest';
import {
  beds,
  field,
  flowers,
  garden,
  heading,
  home,
  opening,
  pivots,
  place,
  pole,
  readings,
  suggestion,
  turnBetween,
  type Bed,
  type Pose,
} from '../../src/ui/infinity-galaxy/compass-meadow/field';

const solutions: Record<Bed, [Pose, Pose]> = {
  daisy: [
    { x: 230, y: 261, angle: 90 },
    { x: 254, y: 285, angle: 75 },
  ],
  poppy: [
    { x: 470, y: 261, angle: 150 },
    { x: 446, y: 309, angle: 165 },
  ],
};

describe('Fenn’s compass meadow', () => {
  it('sums the two projected pole fields and reverses both needles when the bar is flipped', () => {
    const pose = { x: 290, y: 265, angle: 35 };
    const north = pole(pose, 1),
      south = pole(pose, -1);
    expect(Math.hypot(north.x - south.x, north.y - south.y)).toBeCloseTo(
      68,
      10,
    );
    for (const pivot of pivots) {
      const offset = (p: typeof north) => {
        const d = Math.hypot(pivot.x - p.x, pivot.y - p.y, 28);
        return [(pivot.x - p.x) / d ** 3, (pivot.y - p.y) / d ** 3] as const;
      };
      const a = offset(north),
        b = offset(south);
      const measured = field(pivot, north, south);
      expect(measured.x).toBeCloseTo(a[0] - b[0], 14);
      expect(measured.y).toBeCloseTo(a[1] - b[1], 14);
      const flipped = { ...pose, angle: pose.angle + 180 };
      expect(
        Math.abs(
          turnBetween(
            heading(measured),
            heading(field(pivot, pole(flipped, 1), pole(flipped, -1))),
          ),
        ),
      ).toBeCloseTo(180, 8);
    }
    expect(heading(field(north, north, north), 47)).toBe(47);
    expect(Number.isFinite(heading(field(north, north, south)))).toBe(true);
    expect(place({ x: -2, y: 1000, angle: -75 })).toEqual({
      x: 230,
      y: 309,
      angle: 285,
    });
  });

  it('permits multiple direct and stepped solutions, with two distinct target bearings per bed', () => {
    for (const bed of beds) {
      expect(readings(home, bed).every((r) => r.aligned)).toBe(false);
      for (const solution of solutions[bed]) {
        expect(readings(solution, bed).every((r) => r.aligned)).toBe(true);
      }
      const positions = new Set<string>();
      for (let x = 230; x <= 470; x += 24)
        for (let y = 237; y <= 309; y += 24)
          for (let angle = 0; angle < 360; angle += 30) {
            if (readings({ x, y, angle }, bed).every((r) => r.aligned))
              positions.add(x + ',' + y);
          }
      expect(positions.size).toBeGreaterThan(2);
      const hint = suggestion(home, bed);
      if (!hint) throw new Error('Unreachable recovery hint for ' + bed);
      expect(readings(hint, bed).every((r) => Math.abs(r.error) <= 10)).toBe(
        true,
      );
    }
    const separation = (bed: Bed) => {
      const bearing = (i: 0 | 1) =>
        heading({
          x: flowers[bed][i].x - pivots[i].x,
          y: flowers[bed][i].y - pivots[i].y,
        });
      return Math.abs(turnBetween(bearing(0), bearing(1)));
    };
    expect(Math.abs(separation('daisy') - separation('poppy'))).toBeGreaterThan(
      40,
    );
  });

  it('keeps partially shaped beds, preserves the exact two earned arrangements in either order and clears them on replay', () => {
    for (const first of beds) {
      const second = first === 'daisy' ? 'poppy' : 'daisy';
      const firstPose = solutions[first][1],
        secondPose = solutions[second][1];
      let s = garden(opening, { type: 'bed', id: first });
      s = garden(s, { type: 'check' });
      expect(s.order).toEqual([]);
      expect(s.hint).not.toBeNull();
      s = garden(s, { type: 'pose', pose: firstPose });
      s = garden(s, { type: 'bed', id: second });
      s = garden(s, { type: 'bed', id: first });
      expect(s.poses[first]).toEqual(firstPose);
      s = garden(s, { type: 'check' });
      expect(s.bed).toBe(second);
      expect(s.saved[first]).toEqual(firstPose);
      expect(garden(s, { type: 'bed', id: first })).toBe(s);
      s = garden(s, { type: 'check' });
      expect(s.order).toEqual([first]);
      s = garden(s, { type: 'pose', pose: secondPose });
      s = garden(s, { type: 'check' });
      expect(s.phase).toBe('ready');
      s = garden(s, { type: 'show' });
      expect(s.order).toEqual([first, second]);
      expect(s.saved).toEqual({ [first]: firstPose, [second]: secondPose });
      expect(garden(s, { type: 'pose', pose: home })).toBe(s);
      expect(garden(s, { type: 'replay' })).toBe(opening);
    }
  });
});
