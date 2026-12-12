import { describe, it, expect } from 'vitest';
import {
  start,
  step,
  lace,
  printDepth,
  nextStep,
  finish,
  follow,
  home,
  distance,
  strideEnd,
  type Friend,
  type Trail,
} from '../../src/ui/infinity-galaxy/snowshoe-trail/trail';
function visit(s: Trail, f: Friend) {
  for (let i = 0; i < 30 && !s.delivered.includes(f); i++) {
    s = step(s, nextStep(s, f));
    if (s.note === 'sunk') s = lace(s, 1);
    if (s.note === 'trunks') s = lace(s, 0);
  }
  expect(s.delivered).toContain(f);
  return s;
}
describe('Lio’s willow snowshoes', () => {
  it('changes the actual bearing pressure continuously with the size of the woven frame', () => {
    const at = { x: 244, y: 239 };
    expect(printDepth(at, 0, [])).toBeGreaterThan(16);
    expect(printDepth(at, 0.42, [])).toBeGreaterThan(printDepth(at, 0.75, []));
    expect(printDepth(at, 1, [])).toBeLessThan(16);
    expect(printDepth(home, 0, [])).toBeLessThan(printDepth(at, 0, []));
  });
  it('leaves a deep failed print and lets the hare return to the same spot with a broader shoe', () => {
    let s = start();
    const target = nextStep(s, 'dormouse');
    s = step(s, target);
    expect(s.at).toEqual(home);
    expect(s.note).toBe('sunk');
    expect(s.tracks[0]).toMatchObject({ at: target, sunk: true, spread: 0 });
    expect(printDepth(target, 0.35, s.tracks)).toBeLessThan(
      printDepth(target, 0.35, []),
    );
    s = step(lace(s, 0.8), target);
    expect(s.at).toEqual(target);
    expect(s.tracks).toHaveLength(2);
    expect(s.tracks[1]?.depth).toBeLessThan(s.tracks[0]?.depth ?? 0);
  });
  it('checks trunk clearance along the whole step and preserves the earlier footprint', () => {
    let s = lace(start(), 1);
    s = step(s, nextStep(s, 'dormouse'));
    s = step(s, nextStep(s, 'dormouse'));
    const target = nextStep(s, 'dormouse'),
      wide = step(s, target);
    expect(wide.note).toBe('trunks');
    expect(wide.tracks).toBe(s.tracks);
    expect(step(lace(s, 0), target).at).toEqual(target);
    expect(distance(home, strideEnd(home, { x: 40, y: 58 }))).toBeCloseTo(70);
  });
  it.each([
    ['dormouse', 'robin'],
    ['robin', 'dormouse'],
  ] as const)(
    'delivers both buns from %s to %s and lets the child follow the earned footprints',
    (a, b) => {
      let s = start();
      expect(finish(s).phase).toBe('walk');
      s = visit(visit(s, a), b);
      expect(s.delivered).toEqual([a, b]);
      const trail = s.tracks;
      s = finish(s);
      expect(s.phase).toBe('fireside');
      for (let i = 0; i < trail.length + 2; i++) s = follow(s, 1);
      expect(s.marked).toBe(trail.length - 1);
      expect(s.tracks).toBe(trail);
      expect(step(s, home)).toBe(s);
      expect(follow(s, -1).marked).toBe(trail.length - 2);
    },
  );
});
