import { describe, it, expect } from 'vitest';
import {
  fallenPose,
  ground,
  ids,
  joints,
  place,
  shapes,
  topY,
  type Placed,
  type Trail,
} from '../../src/ui/infinity-galaxy/balancing-stones/balance';
describe('Zefi’s supporting stones', () => {
  it('the painted flat upper and lower faces agree with every support span', () => {
    for (const id of ids) {
      const s = shapes[id];
      expect(
        s.points
          .filter((p) => p.y === 0)
          .map((p) => p.x)
          .sort((a, b) => a - b),
      ).toEqual([...s.foot]);
      expect(
        s.points
          .filter((p) => p.y === -s.height)
          .map((p) => p.x)
          .sort((a, b) => a - b),
      ).toEqual([...s.top]);
      expect(s.mass).toBeGreaterThan(500);
      expect(s.cx).toBeGreaterThan(s.foot[0]);
      expect(s.cx).toBeLessThan(s.foot[1]);
    }
  });
  it('each contact is the actual intersection of the below and above flat faces', () => {
    const a = place([], 'slate', 355, 'lake').stack;
    const b = place(a, 'honey', 375, 'lake').stack;
    expect(b.map((s) => s.y)).toEqual([231, 201]);
    const j = joints(b, 'lake').at(-1);
    expect(j?.left).toBe(350);
    expect(j?.right).toBe(379);
    expect(j?.balanced).toBe(true);
    expect(topY(b)).toBe(174);
  });
  it('a third stone overbalances a lower joint even though its immediate support holds', () => {
    const a = place([], 'slate', 355, 'lake').stack;
    const b = place(a, 'honey', 375, 'lake').stack;
    const result = place(b, 'rose', 397, 'lake');
    expect(result.stack).toEqual(a);
    if (!result.fall) throw Error('The upper two must tip');
    const [h, r] = result.fall.pieces;
    expect([h?.id, r?.id]).toEqual(['honey', 'rose']);
    const combined =
      (shapes.honey.mass * (375 + shapes.honey.cx) +
        shapes.rose.mass * (397 + shapes.rose.cx)) /
      (shapes.honey.mass + shapes.rose.mass);
    expect(result.fall.joint.load).toBeCloseTo(combined, 9);
    expect(result.fall.joint.pivot).toBe(379);
    expect(joints([...a, ...result.fall.pieces], 'lake').at(-1)?.balanced).toBe(
      true,
    );
  });
  it('fallen painted vertices really meet the grass, after rotating about the losing contact', () => {
    const a = place([], 'slate', 355, 'lake').stack,
      b = place(a, 'honey', 375, 'lake').stack,
      fall = place(b, 'rose', 397, 'lake').fall;
    if (!fall) throw Error('Missing fall');
    fall.pieces.forEach((p, i) => {
      const start = fallenPose(fall, i, 0),
        end = fallenPose(fall, i, 1),
        rad = (end.angle * Math.PI) / 180;
      expect(start).toEqual({ x: p.x, y: p.y, angle: 0 });
      expect(end.angle).toBe(180);
      const actual = shapes[p.id].points.map((v) => ({
        x: end.x + v.x * Math.cos(rad) - v.y * Math.sin(rad),
        y: end.y + v.x * Math.sin(rad) + v.y * Math.cos(rad),
      }));
      const feet = actual
        .filter((v) => Math.abs(v.y - ground) < 1e-7)
        .map((v) => v.x);
      expect(feet.length).toBe(2);
      const load = end.x - shapes[p.id].cx;
      expect(load).toBeGreaterThan(Math.min(...feet));
      expect(load).toBeLessThan(Math.max(...feet));
      expect(
        Math.max(
          ...shapes[p.id].points.map(
            (v) => end.y + v.x * Math.sin(rad) + v.y * Math.cos(rad),
          ),
        ),
      ).toBeCloseTo(ground, 8);
    });
  });
  it('unsupported stones drop vertically when there is no edge to pivot on', () => {
    const f = place([], 'chalk', 484, 'ridge').fall;
    if (!f) throw Error('Missing miss');
    expect(f.joint.left).toBeGreaterThan(f.joint.right);
    expect(fallenPose(f, 0, 1)).toEqual({ x: 484, y: ground, angle: 0 });
  });
  it.each(['lake', 'ridge'] as const)(
    'every ordered choice of three different stones has a centre-stable %s marker',
    (trail: Trail) => {
      for (const a of ids)
        for (const b of ids)
          for (const c of ids) {
            if (new Set([a, b, c]).size < 3) continue;
            let stack: Placed[] = [];
            for (const id of [a, b, c]) {
              const r = place(stack, id, 355, trail);
              expect(r.fall).toBeNull();
              stack = r.stack;
            }
            expect(stack.length).toBe(3);
          }
    },
  );
});
