import { describe, expect, it } from 'vitest';
import {
  blank,
  roll,
  place,
  keep,
  inkWidth,
} from '../../src/ui/infinity-galaxy/rockpool-printshop/printing';
describe('relief printing', () => {
  it('only inks under a passing brayer and never bridges a dry margin', () => {
    const s = blank();
    const left = roll(s, -100);
    expect(left.strips).toEqual([]);
    const patch = roll(left, -50);
    expect(patch.strips).toEqual([{ left: -90, right: -41, ink: 'lagoon' }]);
    const full = roll(patch, 112);
    expect(inkWidth(full.strips)).toBe(180);
    const striped = roll({ ...full, colour: 'coral' }, 40);
    expect(striped.strips).toEqual([
      { left: -90, right: 31, ink: 'lagoon' },
      { left: 31, right: 90, ink: 'coral' },
    ]);
    expect(patch.strips).toEqual([{ left: -90, right: -41, ink: 'lagoon' }]);
  });
  it('a dry proof can be tried again and the carved blocks stay on the actual paper', () => {
    const dry = { ...blank(), phase: 'proof' as const };
    expect(keep(dry)).toBe(dry);
    expect(place({ ...dry, phase: 'place' }, { x: -9, y: 870 }).center).toEqual(
      { x: 142, y: 283 },
    );
    expect(place(dry, { x: 250, y: 200 })).toBe(dry);
  });
  it('retains the two actual blocks, placements and ink strips on the drying line', () => {
    const fish = roll(blank(), -25);
    const shell = keep({ ...fish, phase: 'proof' });
    expect(shell.motif).toBe('shell');
    expect(shell.kept[0]?.strips).toEqual(fish.strips);
    expect(shell.strips).toEqual([]);
    const inked = roll(shell, 80);
    const done = keep({ ...inked, center: { x: 350, y: 180 }, phase: 'proof' });
    expect(done.phase).toBe('line');
    expect(done.kept.map((p) => [p.motif, p.center])).toEqual([
      ['fish', fish.center],
      ['shell', { x: 350, y: 180 }],
    ]);
    expect(done.kept[0]?.strips[0]?.ink).toBe('lagoon');
    expect(done.kept[1]?.strips[0]?.ink).toBe('coral');
  });
});
