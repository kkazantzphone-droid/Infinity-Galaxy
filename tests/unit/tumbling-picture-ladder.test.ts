import { describe, expect, it } from 'vitest';
import {
  advance,
  axle,
  begin,
  draw,
  handTurn,
  knob,
  make,
  material,
  part,
  reverse,
  sign,
  wood,
  type BodyPoint,
} from '../../src/ui/infinity-galaxy/tumbling-picture-ladder/hinges';
describe('wood and double-action ribbon hinges', () => {
  it('rotates each physical board about its same anchored material edge and keeps its dimensions', () => {
    for (const j of [0, 1, 2, 3])
      for (const t of [0, 0.16, 0.35, 0.5, 0.67, 0.91, 1]) {
        const hinge = axle(j),
          s = sign(j);
        expect(material(j, t, 0, 1, -s * 3)).toEqual({ x: 0, ...hinge });
        const p = material(j, t, -58, 0),
          q = material(j, t, 58, 1);
        expect(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)).toBeCloseTo(
          Math.hypot(116, 60),
          10,
        );
        expect(handTurn(j, knob(j, t))).toBeCloseTo(t, 10);
      }
  });
  it('hands off between stacked faces at their shared far rim before the next slab releases', () => {
    for (const j of [0, 1, 2])
      for (const t of [0, 0.18, 0.5, 0.83, 1])
        for (const x of [-45, 0, 45]) {
          const s = sign(j),
            a = material(j, 1, x, 0, s * 3),
            b = material(j + 1, t, x, 1, s * 3);
          expect(a.y).toBeCloseTo(b.y, 9);
          expect(a.z).toBeCloseTo(b.z, 9);
          expect(a.x).toBe(b.x);
        }
  });
  it('retains the relative position of the same four boards as their reverse faces emerge', () => {
    for (const p of [0.35, 1.67, 2.35, 3.67]) {
      const k = Math.floor(p);
      expect([0, 1, 2, 3].map((i) => part(p, i))).toEqual(
        [0, 1, 2, 3].map((i) => (i < k ? 1 : i === k ? p - k : 0)),
      );
      expect(draw(k, p - k, 0, 0)).not.toEqual(draw(k, 0, 0, 0));
    }
  });
  it('can reverse the resting drive even before a first manual step', () => {
    const flipped = reverse(begin(make('garden')));
    expect(flipped.progress).toBe(4);
    expect(advance(begin(flipped), 0.25).progress).toBe(3.75);
  });
  it('catches any chosen block precisely, even after a large step, while a backward clock leaves it still', () => {
    for (const dir of [1, -1])
      for (const stop of [0, 1, 2, 3])
        for (const angle of [0.35, 0.67]) {
          const g = make('garden'),
            start = dir === 1 ? g : reverse(g),
            travel = begin({ ...start, stop, angle });
          expect(advance(travel, -1)).toEqual(travel);
          const caught = advance(travel, 30);
          expect(caught.phase).toBe('caught');
          expect(caught.progress).toBeCloseTo(stop + angle, 12);
          const unhook = begin(caught);
          expect(advance(unhook, 20).phase).toBe('end');
          expect(advance(begin(reverse(caught)), 20).progress).toBe(
            dir === 1 ? 0 : 4,
          );
        }
  });
});
it('clears every resting block throughout the tumble, including the approaching second-neighbour rim', () => {
  const shape = (j: number, t: number) =>
    [
      wood(j, t, 0, 0, -3),
      wood(j, t, 0, 0, 3),
      wood(j, t, 0, 1, 3),
      wood(j, t, 0, 1, -3),
    ] as const;
  function axes([a, b, c, d]: ReturnType<typeof shape>) {
    return [
      [a, b],
      [b, c],
      [c, d],
      [d, a],
    ].map((edge) => {
      const [from, to] = edge as [BodyPoint, BodyPoint];
      return [to.z - from.z, from.y - to.y] as const;
    });
  }
  for (const moving of [0, 1, 2, 3])
    for (let n = 0; n <= 100; n++) {
      const t = n / 100,
        a = shape(moving, t);
      for (const other of [0, 1, 2, 3]) {
        if (other === moving) continue;
        const b = shape(other, part(moving + t, other));
        const apart = [...axes(a), ...axes(b)].some(([y, z]) => {
          const dot = (p: BodyPoint) => p.y * y + p.z * z,
            pa = a.map(dot),
            pb = b.map(dot);
          return (
            Math.max(...pa) <= Math.min(...pb) + 1e-8 ||
            Math.max(...pb) <= Math.min(...pa) + 1e-8
          );
        });
        expect(apart).toBe(true);
      }
    }
});
