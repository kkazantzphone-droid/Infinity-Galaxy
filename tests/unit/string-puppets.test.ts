import { describe, it, expect } from 'vitest';
import {
  begin,
  dist,
  joints,
  keep,
  linkage,
  limit,
  sample,
  tie,
  tug,
  type Scene,
} from '../../src/ui/infinity-galaxy/string-puppets/cords';
describe('Nico’s two wooden pull-string puppets', () => {
  it('the same ring makes a short tie lift first while the far string is still loose', () => {
    const short = linkage(0, 0, 1, 7),
      far = linkage(0, 0, 2, 7);
    expect(short.tight).toBe(true);
    expect(short.angle).toBeGreaterThan(0);
    expect(far.tight).toBe(false);
    expect(far.angle).toBe(0);
    expect(far.loose).toBeCloseTo(2);
    expect(linkage(0, 0, 0, 26).angle).toBe(0);
  });
  it('a taut string stays the same length at four pulls and turns around a fixed painted joint', () => {
    for (const s of [0, 1] as Scene[])
      for (const j of joints)
        for (const k of [1, 2] as const)
          for (const height of [0, 8, 14, 26]) {
            const q = linkage(s, j, k, height),
              rest = linkage(s, j, k, 0);
            expect(q.pivot).toEqual(rest.pivot);
            expect(dist(q.pivot, q.pin)).toBeCloseTo(
              dist(rest.pivot, rest.pin),
              6,
            );
            expect(
              dist(q.pulley, q.eye) + dist(q.pulley, q.pin) + q.loose,
            ).toBeCloseTo(q.length, 6);
            expect(q.eye.y - rest.eye.y).toBe(height);
            if (q.tight) expect(q.angle).toBeGreaterThan(0);
          }
  });
  it('a loose limb stays down until its own loop is tied; the other three still dance', () => {
    const s = tug(begin(), limit);
    expect(linkage(0, 0, s.ties[0], s.pull).angle).toBe(0);
    expect(
      joints.slice(1).every((j) => linkage(0, j, s.ties[j], s.pull).angle > 15),
    ).toBe(true);
    expect(tug(s, 0).danced).toBe(false);
    const fixed = tie(tug(s, 0), 0, 2),
      high = tug(fixed, limit);
    expect(high.raised).toBe(true);
    expect(high.danced).toBe(false);
    expect(tug(high, 0).danced).toBe(true);
    expect(keep(s)).toBe(s);
  });
  it('changing a tie resets what the child can keep while preserving the original moves', () => {
    const old = tug(tug(tie(begin(), 0, 1), 24), 0),
      newTie = tie(old, 0, 2);
    expect(newTie.danced).toBe(false);
    expect(newTie.beats.slice(0, old.beats.length)).toEqual(old.beats);
    expect(newTie.beats.at(-1)?.ties[0]).toBe(2);
    expect(old.beats.at(-1)?.ties[0]).toBe(1);
  });
  it('keeps individual turning points, interpolates only a continuous pull, and saves each dancer independently', () => {
    const first = tie(begin(), 0, 1);
    let move = first;
    for (const h of [3, 6, 12, 16, 8, 17, 26, 13, 0]) move = tug(move, h);
    expect(move.beats.map((b) => b.pull)).toEqual([0, 0, 16, 8, 26, 0]);
    const second = keep(move),
      fixed = tie(second, 3, 2),
      end = keep(tug(tug(fixed, 23), 0));
    expect(end.phase).toBe('theatre');
    const a = end.kept[0],
      b = end.kept[1];
    expect(a?.beats).toEqual(move.beats);
    expect(b?.beats).not.toEqual(a?.beats);
    if (!a) throw Error('Missing first puppet');
    expect(sample(a, 2.5).pull).toBe(12);
    expect(sample(a, 0.6).ties[0]).toBe(0);
    expect(sample(a, 1).ties[0]).toBe(1);
    expect(sample(a, 999).pull).toBe(0);
  });
});
