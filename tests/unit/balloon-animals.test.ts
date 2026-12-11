import { describe, expect, it } from 'vitest';
import {
  base,
  body,
  endOf,
  fresh,
  join,
  lengthOf,
  lobe,
  openEnd,
  phase,
  pinch,
  release,
  remaining,
  rootAt,
  rotate,
  sides,
  total,
  turnBetween,
  unwind,
  type Build,
  type Toy,
} from '../../src/ui/infinity-galaxy/balloon-animals/shapes';
const built = (t: Toy, l: number, r: number) =>
  pinch(pinch(fresh(t), base.x + l), base.x + l + r);
const home = { x: 0, y: 0 };
describe('Pipkin’s illustrated balloon', () => {
  it('the two real pinch coordinates divide one tube; guesses outside its pictured stripe leave it intact', () => {
    let b = fresh('rabbit');
    expect(pinch(b, base.x + 14)).toBe(b);
    b = pinch(b, base.x + 71.5);
    expect(rootAt(b)).toEqual({ x: 231.5, y: 210 });
    expect(pinch(b, 3000)).toBe(b);
    b = pinch(b, base.x + 71.5 + 115.25);
    expect(b.pinches).toEqual([71.5, 115.25]);
    expect(remaining(b)).toBe(143.25);
  });
  it.each(['rabbit', 'butterfly'] as const)(
    'both %s curves preserve their own material length while following each free end',
    (t) => {
      const b = built(t, 71, 112);
      for (const side of sides) {
        const sign = side === 'left' ? -1 : 1,
          material = b.pinches[side === 'left' ? 0 : 1] ?? 0;
        for (const end of [
          openEnd(b, side),
          { x: sign * 31, y: -14 },
          { x: sign * 8, y: 12 },
          home,
        ]) {
          const points = lobe(b, side, end);
          expect(lengthOf(points)).toBeCloseTo(material, 4);
          expect(points[0]).toEqual(home);
          expect(points.at(-1)).toEqual(end);
        }
        const long = lobe(b, side, { x: 999, y: 0 });
        expect(lengthOf(long)).toBeCloseTo(material);
        expect(Math.abs(long.at(-1)?.x ?? 0)).toBeCloseTo(material);
      }
      for (const end of [{ x: 112, y: 0 }, { x: 34, y: 8 }, home]) {
        const rest = body(b, end);
        expect(lengthOf(rest)).toBeCloseTo(total - 183, 8);
        expect(rest[0]).toEqual(end);
      }
    },
  );
  it.each([
    ['left', 'right'],
    ['right', 'left'],
  ] as const)(
    'both fold orders require actual contact with the shared point',
    (a, b) => {
      let toy = built('rabbit', 72, 107);
      expect(join(toy, a, { x: 23, y: 0 })).toBe(toy);
      toy = join(toy, a, { x: 8, y: 3 });
      expect(endOf(toy, a)).toEqual(home);
      expect(phase(toy)).toBe('bend');
      toy = join(toy, b, home);
      expect(phase(toy)).toBe('twist');
    },
  );
  it.each([-1, 1])(
    'small turns unwind; signed half-turns lock the same real loops (%s)',
    (sign) => {
      let b: Build = built('butterfly', 111, 83);
      b = join(join(b, 'right', home), 'left', home);
      expect(turnBetween(174, -173)).toBe(13);
      expect(turnBetween(-174, 173)).toBe(-13);
      const tooLittle = release(rotate(b, sign * 139));
      expect(tooLittle.twist).toBe(0);
      expect(tooLittle.locked).toBe(false);
      const final = release(rotate(tooLittle, sign * 165));
      expect(final.twist).toBe(sign * 180);
      expect(final.locked).toBe(true);
      expect(final.pinches).toEqual([111, 83]);
      expect(unwind(unwind(final)).joined).toEqual(['right']);
    },
  );
  it('the two single-tube puppets have individually shaped ears and wings', () => {
    const r = built('rabbit', 98, 88),
      b = built('butterfly', 98, 88);
    const ear = lobe(r, 'right', home),
      wing = lobe(b, 'right', home);
    expect(ear).not.toEqual(wing);
    expect(Math.min(...ear.map((p) => p.y))).toBeLessThan(
      Math.min(...wing.map((p) => p.y)),
    );
    expect(Math.max(...wing.map((p) => p.x))).toBeGreaterThan(
      Math.max(...ear.map((p) => p.x)),
    );
  });
});
