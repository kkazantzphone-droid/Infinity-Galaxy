import { describe, expect, it } from 'vitest';
import {
  balancedAt,
  fiberPath,
  lengths,
  opening,
  pairedSections,
  phase,
  plyCheck,
  singleCheck,
  spin,
  twistedLength,
  width,
  type Colour,
  type Rope,
  type Single,
  type State,
  type Tag,
} from '../../src/ui/infinity-galaxy/wool-spindle/yarn';
const single = (
  length: number,
  turns: number,
  colour: Colour = 'berry',
): Single => ({ length, turns, colour });
function wind(s: State, work: Single) {
  s = spin(s, { type: 'length', value: work.length });
  s = spin(s, { type: 'colour', colour: work.colour });
  return spin(spin(s, { type: 'turn', value: work.turns }), { type: 'keep' });
}
describe('Tula’s drawn fibre and paired yarn', () => {
  it('retains the amount of fleece while a drafter changes the thread width', () => {
    const a = single(80, 0),
      b = single(136, 0);
    expect(width(b)).toBeLessThan(width(a));
    expect(b.length * width(b) ** 2).toBeCloseTo(a.length * width(a) ** 2);
    expect(twistedLength(a)).toBe(a.length);
    expect(twistedLength({ ...a, turns: 2 })).toBeLessThan(a.length);
  });
  it('shows separated, held and kinked fibres in both spinning directions', () => {
    const a = single(96, 1.5),
      b = single(96, -1.5);
    expect(singleCheck(single(60, 1))).toBe('short');
    expect(singleCheck(single(96, 0.4))).toBe('slip');
    expect(singleCheck(single(96, -4))).toBe('curl');
    expect(singleCheck(a)).toBeNull();
    expect(singleCheck(b)).toBeNull();
    expect(singleCheck(b, a)).toBe('handed');
    expect(fiberPath(a, 1, false, false)).not.toBe(
      fiberPath(b, 1, false, false),
    );
    expect(fiberPath(a, 1, false, true)).not.toBe(fiberPath(a, 1, true, false));
  });
  it('balances opposite ply by the actual lengths, twists and cross sections', () => {
    const a = single(95, 1.2),
      b = single(128, 1.9);
    const l = Math.min(twistedLength(a), twistedLength(b)),
      wa = width(a) ** 2,
      wb = width(b) ** 2;
    const target =
      (-l *
        ((a.turns / twistedLength(a)) * wa +
          (b.turns / twistedLength(b)) * wb)) /
      (wa + wb);
    expect(balancedAt([a, b])).toBeCloseTo(target, 10);
    expect(plyCheck([a, b], -target)).toBe('wrong');
    expect(plyCheck([a, b], 0)).toBe('loose');
    expect(plyCheck([a, b], target * 2)).toBe('curl');
    expect(plyCheck([a, b], target)).toBeNull();
    expect(lengths([a, b], target).length).toBeLessThan(l);
  });
  it('keeps the signed spin inside each strand when the whole rope is mirrored', () => {
    const rope = (hand: number): Rope => ({
      singles: [single(96, 1.5 * hand), single(112, 1.5 * hand, 'cream')],
      turns: -1.5 * hand,
    });
    const strand = (r: Rope) =>
      pairedSections(r).filter((part) => part.n === 0);
    const a = strand(rope(1)),
      b = strand(rope(-1));
    expect(a.map((p) => p.path)).toEqual(b.map((p) => p.path));
    expect(a.map((p) => p.spun)).not.toEqual(b.map((p) => p.spun));
  });
  it.each(['star', 'heart'] as Tag[])(
    'keeps %s first, repairs a slipped thread, preserves independent yarns',
    (first) => {
      const second = first === 'star' ? 'heart' : 'star';
      const order: Tag[] = [first, second];
      let s = spin(opening(), { type: 'choose', tag: first });
      const want: Partial<Record<Tag, Rope>> = {};
      for (const [i, tag] of order.entries()) {
        const sign = i ? -1 : 1;
        const a = single(96, 1.5 * sign, i ? 'lake' : 'berry'),
          b = single(112, 1.5 * sign, 'cream');
        s = wind(s, single(96, 0.4));
        expect(s.result).toBe('slip');
        expect(s.drafts[tag].singles).toHaveLength(0);
        s = wind(s, a);
        s = wind(s, { ...b, turns: -b.turns });
        expect(s.result).toBe('handed');
        expect(s.drafts[tag].singles).toEqual([a]);
        s = wind(s, b);
        expect(phase(s)).toBe('ply');
        const undo = spin(s, { type: 'undo' });
        expect(undo.drafts[tag].work).toEqual(b);
        expect(undo.drafts[tag].singles).toEqual([a]);
        const target = -1.5 * sign;
        s = spin(spin(s, { type: 'turn', value: -target }), { type: 'keep' });
        expect(s.result).toBe('wrong');
        s = spin(spin(s, { type: 'turn', value: target }), { type: 'keep' });
        want[tag] = { singles: [a, b], turns: target };
      }
      expect(s.kept).toEqual([first, second]);
      s = spin(s, { type: 'show' });
      expect(phase(s)).toBe('fair');
      for (const t of order) {
        const actual = s.drafts[t].finished,
          expected = want[t];
        if (!actual || !expected) throw Error('missing tassel');
        expect(actual).toEqual(expected);
        expect(pairedSections(actual)).toEqual(pairedSections(expected));
      }
      s = spin(s, { type: 'sway' });
      expect(s.lean[first]).toBe(16);
      expect(s.lean[second]).toBe(0);
      expect(spin(s, { type: 'reset' })).toEqual(opening());
    },
  );
});
