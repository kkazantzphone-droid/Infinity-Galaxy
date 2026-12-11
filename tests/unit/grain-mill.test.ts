import { describe, expect, it } from 'vitest';
import {
  actual,
  bed,
  clearance,
  deltaAngle,
  food,
  front,
  gapAtY,
  knob,
  knobAngle,
  line,
  load,
  opening,
  passTurn,
  raw,
  refeed,
  resize,
  scaleY,
  seedPoints,
  serve,
  turn,
  working,
  type Particle,
  type Seed,
  type State,
} from '../../src/ui/infinity-galaxy/grain-mill/milling';
function paintedArea(p: Particle) {
  const vs = seedPoints(p);
  return (
    Math.abs(
      vs.reduce((sum, a, i) => {
        const b = vs[(i + 1) % vs.length];
        return b ? sum + a.x * b.y - a.y * b.x : sum;
      }, 0),
    ) / 2
  );
}
const batchAt = (s: State, g: number) => turn(resize(s, g), passTurn);
describe('Thea’s millstone', () => {
  it('the handle turns through the seam in either direction and the screw selects an actual clearance', () => {
    for (const g of [2, 3.8, 7.5, 15]) {
      expect(gapAtY(scaleY(g))).toBeCloseTo(g, 10);
      expect(
        deltaAngle(knobAngle(knob(174, g), g), knobAngle(knob(196, g), g)),
      ).toBeCloseTo(22, 9);
    }
    expect(deltaAngle(-173, 174)).toBe(-13);
    const a = turn(opening(), -45);
    expect(a.angle).toBe(-85);
    expect(a.progress).toBe(45);
  });
  it('a stationary mill keeps its kernel intact, then wide stones pass it unbroken', () => {
    const s = opening();
    expect(resize(s, 3).batch).toBe(s.batch);
    const out = turn(s, 270);
    expect(food(out.batch)).toBe('whole');
    expect(out.batch.pieces).toEqual(raw('gold').pieces);
    expect(out.batch.passes).toBe(1);
    const rejected = serve(out, 'baker');
    expect(rejected.mode).toBe('output');
    expect(rejected.batch).toBe(out.batch);
    expect(rejected.order).toEqual([]);
  });
  it('loaded stones rest on the grain when lowered and progressively split it only while turning', () => {
    const stalled = resize(turn(opening(), 78), 3.2);
    expect(actual(stalled)).toBeGreaterThan(stalled.gap);
    expect(stalled.batch.pieces).toHaveLength(1);
    for (let n = 0, s = stalled; n < 48; n++, s = turn(s, 3)) {
      for (const a of line(s.batch.pieces, front(s.progress)))
        if (a.x <= 450)
          expect(a.p.size).toBeLessThanOrEqual(
            clearance(Math.min(a.leading, 450), actual(s)) + 1e-7,
          );
      for (const a of working(s))
        if (a.leading <= 450) expect(a.y + a.p.size * 0.5).toBeCloseTo(bed, 8);
    }
    expect(food(turn(stalled, 220).batch)).toBe('powder');
  });
  it.each(['gold', 'red'] as Seed[])(
    'conserves %s painted cross-section through repeated coarse and fine passes',
    (seed) => {
      const original = load(opening(), seed),
        mass = paintedArea(original.batch.pieces[0] as Particle),
        out = batchAt(original, 7.5),
        fine = batchAt(refeed(out), 3.2);
      expect(food(out.batch)).toBe('cracked');
      expect(food(fine.batch)).toBe('powder');
      expect(fine.batch.gaps).toEqual([7.5, 3.2]);
      expect(fine.batch.pieces.length).toBeGreaterThan(out.batch.pieces.length);
      for (const s of [original, out, fine]) {
        expect(
          s.batch.pieces.reduce((a, p) => a + paintedArea(p), 0),
        ).toBeCloseTo(mass, 8);
        for (const p of s.batch.pieces)
          expect(paintedArea(p)).toBeCloseTo(0.8 * p.size * p.size, 9);
      }
      expect(
        fine.batch.pieces.every((p) =>
          out.batch.pieces.some((old) => p.id.startsWith(old.id)),
        ),
      ).toBe(true);
      expect(batchAt(refeed(fine), 15).batch.pieces).toEqual(fine.batch.pieces);
    },
  );
  it('retains the actual two recipes and guest order while protecting a previously served bowl', () => {
    const flour = batchAt(opening(), 2.9),
      one = serve(flour, 'baker'),
      cracked = batchAt(load(one, 'red'), 8.7),
      wrong = serve(cracked, 'baker'),
      done = serve(wrong, 'robin');
    expect(done.order).toEqual(['baker', 'robin']);
    expect(done.bowls.baker).toBe(flour.batch);
    expect(done.bowls.robin).toBe(cracked.batch);
    expect(serve(flour, 'robin').note).toBe('fineBird');
    expect(food(cracked.batch)).toBe('cracked');
  });
});
