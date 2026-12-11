import { describe, expect, it } from 'vitest';
import {
  addSand,
  bond,
  decorate,
  handPats,
  keep,
  raise,
  remix,
  sprinkle,
  stable,
  start,
  tamp,
  tipWater,
  turn,
  type Beach,
} from '../../src/ui/infinity-galaxy/sandcastle-beach/sand';
const lift = (s: Beach) => raise(turn(s));
function packed(s: Beach) {
  let n = s;
  for (let i = 0; i < 5; i++) n = handPats(n);
  return n;
}
const full = () => addSand(addSand(addSand(start())));
describe('Tamsin moulds beach sand', () => {
  it('changes water-to-sand ratio and dilutes the previous compaction when dry grains are added', () => {
    const wet = sprinkle(handPats(start()), 9),
      more = addSand(wet, 36);
    expect(more.mix.water).toBe(9);
    expect(more.mix.sand).toBe(72);
    expect(more.mix.packing[0]).toBe(wet.mix.packing[0] / 2);
    expect(bond(more.mix)).toBeGreaterThan(bond(wet.mix));
    expect(tipWater(more).mix.water).toBe(6);
    expect(addSand(full()).mix.sand).toBe(90);
  });
  it('a downstroke only packs the nearby grains; amplitude changes how far they settle', () => {
    const s = full(),
      shallow = tamp(s, 0.14, 9),
      deep = tamp(s, 0.14, 54);
    expect(shallow.mix.packing[0]).toBeGreaterThan(0);
    expect(deep.mix.packing[0]).toBeGreaterThan(shallow.mix.packing[0]);
    expect(deep.mix.packing[2]).toBe(0);
  });
  it('equally full dry, saturated and damp packed pails release different physical heights', () => {
    const s = full();
    const dry = lift(packed(s)),
      wet = lift(packed(sprinkle(s, 24))),
      proper = lift(packed(sprinkle(s, 9))),
      loose = lift(sprinkle(s, 9));
    expect(dry.note).toBe('dry');
    expect(wet.note).toBe('wet');
    expect(loose.note).toBe('loose');
    expect(proper.note).toBe('stood');
    expect(proper.cast?.retained).toBeGreaterThan(wet.cast?.retained ?? 1);
    expect(proper.cast?.retained).toBeGreaterThan(loose.cast?.retained ?? 1);
    expect(remix(wet).mix.water).toBe(24);
    expect(keep(wet)).toBe(wet);
  });
  it('retains the two actual moulds, unequal wall heights and chosen decoration positions', () => {
    const base = sprinkle(addSand(start()), 6);
    const tower = lift(tamp(packed(base), 0.88, 36));
    expect(tower.cast && stable(tower.cast)).toBe(true);
    const shell = decorate(tower, 0.27, 0.68, 'shell');
    expect(decorate(shell, -0.2, 0.5)).toBe(shell);
    const next = keep(shell);
    expect(next.village[0]).toBe(shell.cast);
    expect(next.mould).toBe('fort');
    const other = decorate(
        lift(packed(sprinkle(addSand(addSand(next)), 9))),
        0.71,
        0.42,
        'star',
      ),
      end = keep(other);
    expect(end.phase).toBe('village');
    expect(end.village[1]).toBe(other.cast);
    expect(end.village[0]?.ornament?.u).toBe(0.27);
    expect(end.village[1]?.ornament?.kind).toBe('star');
    expect(end.village[0]?.heights).not.toEqual(end.village[1]?.heights);
  });
});
