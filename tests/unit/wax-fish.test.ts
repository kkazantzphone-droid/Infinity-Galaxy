import { describe, expect, it } from 'vitest';
import {
  appendPoint,
  coverage,
  field,
  height,
  inside,
  width,
  type Face,
  type Mark,
  type Tool,
} from '../../src/ui/infinity-galaxy/wax-fish/paper';
const stroke = (tool: Tool, y: number, ink: Mark['ink'] = 'blue'): Mark => ({
  tool,
  ink,
  path: [
    { x: 36, y },
    { x: 85, y },
  ],
});
const core = 42 * width + 57,
  outside = 4 * width + 2;
describe('Aster’s real paper and wax layers', () => {
  it('previews a new brush stroke without altering the dry paper and keeps identical final pixels', () => {
    const first = stroke('wash', 42, 'coral'),
      line = stroke('wax', 42),
      top = stroke('wash', 42, 'teal');
    const dry = field(0, [first, line]),
      saved = dry.pixels.slice();
    const wet = field(0, [top], dry);
    expect(dry.pixels).toEqual(saved);
    expect(wet.pixels).toEqual(field(0, [first, line, top]).pixels);
  });
  it('uses the actual two cutout silhouettes for every contact', () => {
    for (const f of [0, 1] as Face[]) {
      expect(inside(f, { x: 2, y: 4 })).toBe(false);
      expect(inside(f, { x: 57, y: 42 })).toBe(true);
      const never = field(f, [
        { tool: 'wash', ink: 'blue', path: [{ x: 2, y: -10 }] },
      ]);
      expect(never.coloured).toBe(0);
    }
    const a = coverage(0, {
        tool: 'wash',
        ink: 'blue',
        path: [
          { x: 0, y: 22 },
          { x: width, y: 22 },
        ],
      }),
      b = coverage(1, {
        tool: 'wash',
        ink: 'blue',
        path: [
          { x: 0, y: 22 },
          { x: width, y: 22 },
        ],
      });
    expect(a).not.toEqual(b);
    expect(a.length).toBe(width * height);
  });
  it('repels a later wash and leaves previously dyed fibres sealed under a crayon', () => {
    const wax = stroke('wax', 42),
      blue = stroke('wash', 42),
      red = stroke('wash', 42, 'coral');
    const before = field(0, [wax, blue]),
      after = field(0, [red, wax, blue]);
    expect(before.ready).toBe(true);
    expect(before.dye[core * 3]).toBe(0);
    const redOnly = field(0, [red]);
    expect(after.dye[core * 3 + 1]).toBeCloseTo(redOnly.dye[core * 3 + 1] ?? 0);
    expect(after.dye[core * 3 + 1]).toBeGreaterThan(1);
    expect(after.resist[core]).toBe(1);
    expect(before.pixels[outside * 4 + 3]).toBe(0);
  });
  it('lifts unsealed dye with a sponge and preserves a sealed colour even across the same row', () => {
    const red = stroke('wash', 42, 'coral'),
      wax = stroke('wax', 42),
      wet = stroke('sponge', 42);
    const open = field(0, [red, wet]),
      sealed = field(0, [red, wax, wet]);
    expect(open.dye[core * 3 + 1]).toBeLessThan(0.1);
    expect(sealed.dye[core * 3 + 1]).toBeGreaterThan(1);
  });
  it('produces the same wash from sparse or dense samples during one pass', () => {
    const a = stroke('wash', 42),
      b = {
        ...a,
        path: [
          { x: 36, y: 42 },
          { x: 50, y: 42 },
          { x: 66, y: 42 },
          { x: 85, y: 42 },
        ],
      };
    expect(field(1, [a]).pixels).toEqual(field(1, [b]).pixels);
    const p = [{ x: 37, y: 40 }];
    expect(appendPoint(p, { x: 37.1, y: 40 })).toBe(p);
  });
});
