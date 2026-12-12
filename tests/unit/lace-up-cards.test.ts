import { describe, expect, it } from 'vitest';
import {
  CX,
  DEPTH,
  LEADER,
  RIM,
  SLACK,
  angleFor,
  available,
  bowed,
  carryTip,
  cordLength,
  cordPath,
  depthFor,
  distance,
  fresh,
  hole,
  insert,
  last,
  nearHole,
  nextHole,
  other,
  phase,
  ports,
  project,
  pull,
  ready,
  snug,
  spans,
  turn,
  turnAngle,
  unlace,
  type Animal,
  type Card,
  type Point,
} from '../../src/ui/infinity-galaxy/lace-up-cards/lace';
function stitched(c: Card, ids: number[]) {
  return ids.reduce((s, i) => snug(turn(insert(s, i))), c);
}
function drawnLength(a: Point, b: Point, q: Point) {
  let length = 0,
    previous = a;
  for (let i = 1; i <= 2000; i++) {
    const t = i / 2000,
      s = 1 - t;
    const pt = {
      x: s * s * a.x + 2 * t * s * q.x + t * t * b.x,
      y: s * s * a.y + 2 * t * s * q.y + t * t * b.y,
    };
    length += distance(previous, pt);
    previous = pt;
  }
  return length;
}
describe.each<Animal>(['butterfly', 'turtle'])('%s lacing card', (animal) => {
  it('inserts through one real port, exposes the same tip on the opposite face and refuses an occupied hole', () => {
    const start = fresh(animal),
      h = hole(animal, 2),
      aimed = carryTip(start, h);
    expect(nearHole(aimed, aimed.tip)).toBe(2);
    expect(nearHole(start, { x: 160, y: 98 })).toBe(-1);
    expect(insert(start, 0)).toBe(start);
    const entered = insert(aimed, 2);
    expect(entered.pending).toMatchObject({
      from: 0,
      to: 2,
      face: 'front',
      pull: 0,
    });
    expect(phase(entered)).toBe('turn');
    expect(entered.route).toEqual([0]);
    expect(snug(entered)).toBe(entered);
    const turned = turn(entered);
    expect(phase(turned)).toBe('pull');
    expect(distance(turned.tip, h)).toBeCloseTo(LEADER);
    expect(insert(turned, 1)).toBe(turned);
    const seated = snug(turned);
    expect(phase(seated)).toBe('thread');
    expect(last(seated)).toBe(2);
    expect(available(seated, 2)).toBe(false);
    expect(spans(seated)).toEqual([{ from: 0, to: 2, face: 'front' }]);
  });
  it('conserves the actual length of the bowed thread and exposed leader throughout a reversible pull', () => {
    const first = fresh(animal),
      front = insert(first, 1),
      b = hole(animal, 1),
      a = hole(animal, 0),
      d = distance(a, b),
      back = turn(front);
    for (const length of [0, 5, 21, 11, 45.5, 46]) {
      const pt = {
          x: b.x + (LEADER + length) * 0.6,
          y: b.y + (LEADER + length) * 0.8,
        },
        held = pull(back, pt, false);
      expect(held.pending?.pull).toBeCloseTo(length);
      expect(distance(b, held.tip)).toBeCloseTo(LEADER + length);
      const c = bowed(a, b, SLACK - length);
      expect(drawnLength(a, b, c) + distance(b, held.tip)).toBeCloseTo(
        d + LEADER + SLACK,
        4,
      );
      expect(held.route).toEqual([0]);
    }
    const ended = pull(back, { x: b.x + 120, y: b.y });
    expect(ended.pending).toBeNull();
    expect(ended.route).toEqual([0, 1]);
    expect(distance(ended.tip, b)).toBeCloseTo(LEADER + SLACK);
    expect(cordLength(d, 0)).toBe(d);
  });
  it('retains the chosen chronological layers on their own faces and supports different complete drawings', () => {
    const base = fresh(animal),
      one = stitched(base, [1, 3, 5, 2]),
      two = stitched(base, [4, 2, 6, 1]);
    expect(ready(one)).toBe(true);
    expect(ready(two)).toBe(true);
    expect(ready(stitched(base, [1, 2, 3]))).toBe(false);
    expect(ready(insert(one, 4))).toBe(false);
    expect(spans(one).map((s) => s.face)).toEqual([
      'front',
      'back',
      'front',
      'back',
    ]);
    expect(
      spans(one).map((s) => cordPath(hole(animal, s.from), hole(animal, s.to))),
    ).not.toEqual(
      spans(two).map((s) => cordPath(hole(animal, s.from), hole(animal, s.to))),
    );
    const all = stitched(one, [6, 4]);
    expect(all.route).toHaveLength(ports[animal].length);
    expect(nextHole(all)).toBe(-1);
    expect(last(unlace(all))).toBe(6);
    expect(nextHole(unlace(all))).toBe(4);
  });
  it('unthreads pending and complete passes without disturbing the previously seated faces', () => {
    const a = stitched(fresh(animal), [2, 4, 3]),
      draft = insert(a, 5),
      back = turn(draft),
      b = hole(animal, 5),
      held = pull(back, { x: b.x + 29, y: b.y }, false);
    expect(unlace(held)).toEqual(a);
    const finished = snug(held);
    const restored = unlace(finished);
    expect(restored.route).toEqual(a.route);
    expect(restored.face).toBe(a.face);
    expect(spans(restored)).toEqual(spans(a));
  });
});
it('rotates both physical hole mouths and the rim about one fixed axis and reverses the printed picture', () => {
  const h = hole('turtle', 5);
  for (const dx of [0, -15, -100, -165, -245, -330]) {
    const theta = turnAngle('front', dx);
    expect(project({ x: RIM, y: 0 }, theta, 0).x).toBeCloseTo(CX + RIM + dx);
    const a = project(h, theta, depthFor('front')),
      b = project(h, theta, depthFor('back'));
    expect(a.x - b.x).toBeCloseTo(DEPTH * Math.sin(theta));
    expect(a.y).toBe(b.y);
  }
  expect(project(h, Math.PI, 0).x).toBeCloseTo(2 * CX - project(h, 0, 0).x);
  expect(turnAngle('back', 330)).toBeCloseTo(0);
  expect(other('back')).toBe('front');
  expect(angleFor('back')).toBe(Math.PI);
});
