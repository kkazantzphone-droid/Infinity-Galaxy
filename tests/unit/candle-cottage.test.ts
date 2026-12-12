import { describe, expect, it } from 'vitest';
import {
  bands,
  carry,
  centers,
  height,
  home,
  lift,
  maxCoats,
  opening,
  radius,
  ready,
  surface,
  workshop,
  type Coat,
  type Holder,
  type Pigment,
  type State,
} from '../../src/ui/infinity-galaxy/candle-cottage/wax';
const coat = (pigment: Pigment, depth: number): Coat => ({ pigment, depth });
function applyCoat(s: State, pigment: Pigment, depth: number) {
  let next = workshop(s, { type: 'pot', pigment });
  next = carry(next, { x: centers[pigment], y: surface + depth });
  next = lift(next);
  next = workshop(next, { type: 'fan', shift: 24 });
  return workshop(next, { type: 'fan', shift: -24 });
}
describe('Effie’s dipped candles', () => {
  it('attaches only wax crossed through an open surface and retains the deepest immersion in that pot', () => {
    let s = carry(opening, { x: home.x, y: surface + 44 });
    expect(s.dip).toBeNull();
    s = carry(s, { x: centers.wave, y: surface + 44 });
    expect(s.dip).toBeNull();
    expect(s.tip.x).toBeGreaterThan(centers.wave + 47);
    s = lift(s);
    expect(s.result).toBe('dry');
    expect(s.coats.moon).toEqual([]);
    s = carry(s, { x: centers.wave, y: surface - 4 });
    s = carry(s, { x: centers.wave + 5, y: surface + 47.8 });
    s = carry(s, { x: centers.dot, y: surface + 18 });
    expect(s.tip.x).toBeLessThan(centers.wave + 28);
    expect(s.dip?.pigment).toBe('wave');
    expect(s.dip?.depth).toBeCloseTo(47.8);
    s = carry(s, { x: centers.wave, y: surface - 3 });
    expect(s.phase).toBe('wet');
    expect(s.wet?.pigment).toBe('wave');
    expect(s.wet?.depth).toBeCloseTo(47.8);
    expect(s.coats.moon).toEqual([]);
  });
  it('cools by actual fan travel, keeps a still fan still, and peels either a wet or a solid coat cleanly', () => {
    const wet = lift(
      carry(
        { ...opening, tip: { x: centers.star, y: home.y } },
        { x: centers.star, y: surface + 50 },
      ),
    );
    const half = workshop(wet, { type: 'fan', shift: 20 });
    expect(half.cool).toBe(0.5);
    expect(workshop(half, { type: 'fan', shift: 20 }).cool).toBe(0.5);
    expect(workshop(half, { type: 'peel' }).coats.moon).toEqual([]);
    const done = workshop(half, { type: 'fan', shift: 0 });
    expect(done.coats.moon).toEqual([coat('star', 50)]);
    expect(done.wet).toBeNull();
    expect(workshop(done, { type: 'peel' }).coats.moon).toEqual([]);
    expect(workshop(half, { type: 'restore', state: wet })).toBe(wet);
  });
  it('adds width to every immersed height and shows the most recent coat that reaches each height', () => {
    const order = [coat('wave', 70), coat('star', 38), coat('dot', 19)];
    expect(bands(order)).toEqual([
      { lo: 0, hi: 19, radius: radius(3), count: 3, pigment: 'dot' },
      { lo: 19, hi: 38, radius: radius(2), count: 2, pigment: 'star' },
      { lo: 38, hi: 70, radius: radius(1), count: 1, pigment: 'wave' },
      { lo: 70, hi: height, radius: radius(0), count: 0, pigment: null },
    ]);
    const hidden = [...order, coat('star', 70)];
    expect(ready('moon', hidden)).toBe(false);
    expect(ready('leaf', order)).toBe(true);
    expect(ready('moon', [coat('dot', 60), coat('star', 55)])).toBe(false);
    expect(ready('leaf', [coat('dot', 60), coat('star', 26)])).toBe(false);
    let s = applyCoat(opening, 'wave', 62);
    s = applyCoat(s, 'star', 23);
    s = applyCoat(s, 'star', 23);
    expect(s.result).toBe('thicker');
    expect(ready('leaf', s.coats.moon)).toBe(true);
    for (let i = s.coats.moon.length; i < maxCoats; i++)
      s = applyCoat(s, 'star', 23);
    const full = carry(s, { x: centers.star, y: surface + 20 });
    expect(full.result).toBe('full');
    expect(full.coats.moon).toHaveLength(maxCoats);
    expect(workshop(full, { type: 'peel' }).coats.moon).toHaveLength(
      maxCoats - 1,
    );
  });
  it('keeps each actual coat sequence and independent thickness in either finishing order', () => {
    for (const first of ['moon', 'leaf'] as Holder[]) {
      let s = workshop(opening, { type: 'holder', holder: first });
      s = workshop(s, { type: 'keep' });
      expect(s.order).toEqual([]);
      const second = first === 'moon' ? 'leaf' : 'moon',
        patterns = {
          moon: [coat('dot', 74.5), coat('wave', 28.25)],
          leaf: [coat('wave', 65), coat('star', 39), coat('dot', 18)],
        };
      for (const holder of [first, second] as const) {
        for (const c of patterns[holder]) s = applyCoat(s, c.pigment, c.depth);
        s = workshop(s, { type: 'keep' });
        expect(s.coats[holder]).toEqual(patterns[holder]);
      }
      expect(s.phase).toBe('ready');
      s = workshop(s, { type: 'show' });
      expect(s.order).toEqual([first, second]);
      expect(s.coats).toEqual(patterns);
      expect(workshop(s, { type: 'replay' })).toBe(opening);
    }
  });
});
