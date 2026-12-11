import { describe, expect, it } from 'vitest';
import {
  centre,
  flank,
  followFinger,
  gate,
  hedge,
  home,
  lead,
  local,
  respond,
  screen,
  start,
  walk,
  type Meadow,
} from '../../src/ui/infinity-galaxy/meadow-roundup/flock';
function finish(initial: Meadow, detour = false) {
  let s = initial;
  if (detour) s = flank(s, s.lane === 0 ? 'right' : 'up');
  for (let i = 0; i < 60 && !s.sheep.every((l) => l.home); i++) {
    const delta = centre(s).v - gate(s.lane);
    s = flank(
      s,
      Math.abs(delta) > 10
        ? s.lane === 0
          ? delta > 0
            ? 'down'
            : 'up'
          : delta > 0
            ? 'right'
            : 'left'
        : s.lane === 0
          ? 'left'
          : 'down',
    );
  }
  return s;
}
describe('Bram and the meadow flocks', () => {
  it('quiet distant grazing, direct near pressure, and neighbour signals are distinct', () => {
    const s = start(),
      far = respond(s, { u: 350, v: 120 }),
      rear = flank(s, 'left'),
      front = flank(s, 'right');
    expect(far.sheep.map((l) => l.p)).toEqual(s.sheep.map((l) => l.p));
    expect(far.note).toBe('quiet');
    expect(centre(rear).u).toBeGreaterThan(centre(s).u + 6);
    expect(centre(front).u).toBeLessThan(centre(s).u - 6);
    expect(
      rear.sheep.map((l, i) => l.p.u - (s.sheep[i]?.p.u ?? 0)),
    ).not.toEqual([10, 10, 10]);
    expect(home(rear)).toBe(rear);
  });
  it('a continuous physical lead is independent of pointer event density on the same line', () => {
    const s = start(),
      to = { u: 171, v: -49 },
      single = followFinger(s, to, 0);
    let parts = { field: s, remainder: 0 };
    for (let k = 1; k <= 55; k++)
      parts = followFinger(
        parts.field,
        { u: 61 + k * 2, v: -49 },
        parts.remainder,
      );
    expect(parts.field.sheep).toEqual(single.field.sheep);
    expect(parts.remainder).toBeCloseTo(single.remainder, 6);
  });
  it('the rail holds a flock outside the gap; the child can steer it sideways and deliver both flocks', () => {
    let s = start();
    for (let i = 0; i < 27; i++) s = flank(s, 'left');
    const waiting = s.sheep.filter((l) => !l.home);
    expect(waiting).toHaveLength(2);
    expect(waiting.every((l) => l.p.u === hedge - 7)).toBe(true);
    expect(waiting.every((l) => Math.abs(l.p.v - gate(s.lane)) > 33)).toBe(
      true,
    );
    const arrived = s.sheep.find((l) => l.home);
    s = finish(s);
    expect(s.sheep.every((l) => l.home)).toBe(true);
    expect(s.sheep.find((l) => l.id === arrived?.id)).toBe(arrived);
    const original = s.sheep;
    const next = home(s);
    expect(next.lane).toBe(1);
    const two = finish(next);
    const end = home(two);
    expect(end.phase).toBe('supper');
    expect(end.visits[0]).toBe(original);
    expect(end.visits[1]).toHaveLength(4);
  });
  it('gates run in different directions, and a detour leaves different real tracks', () => {
    const a = finish(start()),
      b = finish(start(), true);
    expect(a.sheep.every((l) => l.home)).toBe(true);
    expect(b.sheep.every((l) => l.home)).toBe(true);
    expect(a.sheep[0]?.trail).not.toEqual(b.sheep[0]?.trail);
    for (const lane of [0, 1] as const) {
      const p = { u: 188, v: 22 },
        back = local(screen(p, lane), lane);
      expect(back.u).toBeCloseTo(p.u);
      expect(back.v).toBeCloseTo(p.v);
    }
    const far = lead(start(), { u: 10, v: 120 });
    expect(far.dog).toEqual({ u: 10, v: 120 });
    expect(walk(far).dog).not.toEqual(far.dog);
  });
});
