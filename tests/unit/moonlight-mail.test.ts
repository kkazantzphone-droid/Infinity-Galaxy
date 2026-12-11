import { describe, expect, it } from 'vitest';
import {
  boxes,
  centre,
  distance,
  fly,
  fromTip,
  initialPush,
  launch,
  line,
  opening,
  play,
  resize,
} from '../../src/ui/infinity-galaxy/moonlight-mail/orbit';
function sample<T>(values: T[], index: number): T {
  const value = values.at(index);
  if (value === undefined) throw new Error('Missing orbit sample');
  return value;
}
describe('Nix’s Moonlight Mail', () => {
  it('curves under gravity throughout the flight and stamps only inside the actual mailbox', () => {
    for (const [vx, vy, box] of [
      [0, -4.1, 'star'],
      [0.25, -4.05, 'star'],
      [0, 4.1, 'flower'],
      [-0.38, 4.15, 'flower'],
    ] as const) {
      const run = fly({ x: vx, y: vy });
      expect(run.receipt).toBe(box);
      expect(run.points[0]).toEqual(launch);
      expect(distance(sample(run.points, -1), boxes[box])).toBeLessThanOrEqual(
        19,
      );
      expect(
        run.points.slice(0, -1).every((p) => distance(p, boxes[box]) > 19),
      ).toBe(true);
      const mid = sample(run.points, 20);
      expect(mid.x).toBeGreaterThan(launch.x + 20 * vx + 12);
      const t = run.points.length - 1;
      expect(
        Math.abs(sample(run.points, t).y - (launch.y + t * vy)),
      ).toBeGreaterThan(35);
    }
    expect(fly({ x: 0, y: -4.1 }).points.length).toBe(
      fly({ x: 0, y: 4.1 }).points.length,
    );
  });
  it('distinguishes a gentle moon landing, an open sky miss and a harmless loop', () => {
    const slow = fly(initialPush);
    expect(slow.receipt).toBe('moon');
    expect(distance(sample(slow.points, -1), centre)).toBeLessThanOrEqual(58);
    expect(fly({ x: 0, y: -5.1 }).receipt).toBe('space');
    expect(fly({ x: 0, y: -4.7 }).receipt).toBe('loop');
  });
  it('uses the full direction and length of a finger pull', () => {
    const free = fromTip({ x: launch.x + 16.2, y: launch.y - 63 });
    expect(free.x).toBeCloseTo(0.9);
    expect(free.y).toBeCloseTo(-3.5);
    expect(
      Math.hypot(...Object.values(fromTip({ x: 900, y: -1000 }))),
    ).toBeCloseTo(6.1);
    expect(resize(initialPush, 4.1)).toEqual({ x: 0, y: -4.1 });
    expect(fromTip(launch)).toEqual({ x: 0, y: -1.1 });
  });
  it('keeps the first personal track if a second letter visits the same box, then resets only on replay', () => {
    let s = play(opening, { type: 'send', push: initialPush });
    s = play(s, { type: 'step', by: 900 });
    expect(s.missed).toBe(true);
    expect(s.book).toEqual({});
    s = play(s, { type: 'again' });
    for (const push of [
      { x: -0.38, y: 4.15 },
      { x: 0, y: 4.1 },
      { x: 0.25, y: -4.05 },
    ]) {
      s = play(s, { type: 'send', push });
      s = play(s, { type: 'step', by: 12 });
      expect(s.phase).toBe('flying');
      s = play(s, { type: 'step', by: 900 });
      expect(s.phase).toBe('landed');
      if (!s.book.star) s = play(s, { type: 'next' });
    }
    s = play(s, { type: 'chart' });
    expect(s.phase).toBe('chart');
    expect(s.book.flower?.push).toEqual({ x: -0.38, y: 4.15 });
    expect(line(s.book.star?.points ?? [])).toBe(
      line(fly({ x: 0.25, y: -4.05 }).points),
    );
    expect(play(s, { type: 'replay' })).toBe(opening);
  });
});
