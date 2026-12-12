import { describe, it, expect } from 'vitest';
import {
  alignment,
  canKeep,
  field,
  frameAt,
  fits,
  fresh,
  last,
  modes,
  moveFoot,
  playBurst,
  preserve,
  scatter,
  type Point,
} from '../../src/ui/infinity-galaxy/dancing-seeds/membrane';
const centre = { u: 0.5, v: 0.5 };
describe('Pico’s driven square membrane', () => {
  it('couples each standing wave to the beetle’s real contact, with fixed rims and a common silent centre', () => {
    expect(modes(centre).a).toBeCloseTo(0);
    expect(modes(centre).b).toBeCloseTo(0);
    expect(modes({ u: 0.5, v: 0.25 }).a).toBeCloseTo(1);
    expect(modes({ u: 0.25, v: 0.5 }).b).toBeCloseTo(1);
    const a = fresh().acorn;
    expect(last(playBurst(a, centre, 18)).grains).toEqual(last(a).grains);
    for (const f of [
      { u: 0, v: 0.22 },
      { u: 0.18, v: 1 },
    ])
      expect(field(f, { a: 0.4, b: -0.6 }).w).toBeCloseTo(0);
  });
  it('follows the square-gradient of the locally excited modes', () => {
    const foot = { u: 0.31, v: 0.25 },
      loc = { u: 0.61, v: 0.37 },
      mix = modes(foot),
      h = 0.00001,
      f = field(loc, mix);
    const diff = (p: Point, q: Point) =>
      (field(q, mix).w - field(p, mix).w) / (2 * h);
    expect(f.dx).toBeCloseTo(
      diff({ ...loc, u: loc.u - h }, { ...loc, u: loc.u + h }),
      6,
    );
    expect(f.dy).toBeCloseTo(
      diff({ ...loc, v: loc.v - h }, { ...loc, v: loc.v + h }),
      6,
    );
    const start = scatter('ruby', 'acorn'),
      grains = last(start).grains;
    const one = playBurst(
      { ...start, frames: [{ ...last(start), foot }] },
      foot,
      1,
    );
    const g = grains[27],
      newG = last(one).grains[27];
    if (!g || !newG) throw new Error('Missing grain 27');
    const s = field(g, mix);
    expect(
      (newG.u - g.u) * s.w * s.dx + (newG.v - g.v) * s.w * s.dy,
    ).toBeLessThan(0);
  });
  it('forms genuinely different straight and diagonal lanes; a matching source alone cannot be kept', () => {
    const fixtures = [
      ['acorn', { u: 0.5, v: 0.25 }],
      ['acorn', { u: 0.25, v: 0.5 }],
      ['berry', { u: 0.25, v: 0.25 }],
      ['berry', { u: 0.75, v: 0.25 }],
    ] as const;
    const endings = fixtures.map(([drum, foot]) => {
      const original = scatter('gold', drum),
        first = moveFoot(original, foot);
      expect(fits(drum, foot)).toBe(true);
      expect(canKeep(drum, first)).toBe(false);
      let p = first;
      for (let i = 0; i < 5; i++) p = playBurst(p, foot, 18);
      expect(alignment(p)).toBeGreaterThan(0.9);
      expect(canKeep(drum, p)).toBe(true);
      expect(canKeep(drum === 'acorn' ? 'berry' : 'acorn', p)).toBe(false);
      expect(last(p).grains).toHaveLength(64);
      expect(
        last(p).grains.every(
          (g) => g.u >= 0.023 && g.u <= 0.977 && g.v >= 0.023 && g.v <= 0.977,
        ),
      ).toBe(true);
      expect(original.frames).toHaveLength(1);
      return last(p).grains.map((g) => [g.u, g.v]);
    });
    expect(new Set(endings.map((x) => JSON.stringify(x))).size).toBe(4);
  });
  it('preserves individual grains at the node, recorded motion and the original scatter through a long session', () => {
    const all = fresh();
    const foot = { u: 0.23, v: 0.27 };
    let p = moveFoot(all.berry, foot);
    const home = p.frames[0];
    for (let i = 0; i < 33; i++) p = playBurst(p, foot, 18);
    const captured = last(p),
      short = preserve(p);
    expect(short.frames[0]).toBe(home);
    expect(last(short)).toBe(captured);
    const back = moveFoot(short, centre),
      muted = playBurst(back, centre, 18);
    expect(last(muted).grains.map((g) => [g.u, g.v])).toEqual(
      last(back).grains.map((g) => [g.u, g.v]),
    );
    expect(frameAt(scatter('gold', 'berry'), 0).grains).not.toEqual(
      frameAt(all.berry, 0).grains,
    );
  });
});
