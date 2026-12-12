import { describe, it, expect } from 'vitest';
import {
  choose,
  finish,
  gap,
  inspect,
  line,
  nearest,
  pack,
  pull,
  put,
  seam,
  snag,
  start,
  tuck,
  type Page,
} from '../../src/ui/infinity-galaxy/star-pockets/seam';
describe('Leni’s two hand-sewn pockets', () => {
  it('projects touches on each curved seam and preserves normal offsets', () => {
    for (const page of [0, 1] as const)
      for (const t of [0, 0.16, 0.51, 0.88, 1]) {
        const p = line(page, t, 13),
          hit = nearest(page, p);
        expect(hit.at).toBeCloseTo(t, 4);
        expect(hit.inset).toBeCloseTo(13, 3);
        expect(nearest(page, p, 13).away).toBeLessThan(0.001);
      }
    expect(seam(0, 0.5).y).toBeLessThan(seam(1, 0.5).y);
  });
  it('joins the teeth behind the ring while the remaining mouth stays open', () => {
    expect(gap(0, 0.5)).toBeCloseTo(36);
    expect(gap(0.55, 0.38)).toBe(0);
    expect(gap(0.55, 0.75)).toBeGreaterThan(20);
    expect(gap(1, 0.9)).toBe(0);
  });
  it('can miss the cloth, choose another keepsake and store its actual landing', () => {
    const s = choose(start(), 'moon'),
      miss = put(s, 'moon', { x: 160, y: 260 });
    expect(miss.note).toBe('miss');
    expect(miss.item).toBeNull();
    const v = put(miss, 'moon', line(0, 0.71, -7));
    expect(v.item?.at).toBeCloseTo(0.71, 4);
    expect(v.item?.inset).toBeCloseTo(-7, 3);
    expect(v.item?.toy).toBe('moon');
  });
  it.each([0, 1] as Page[])(
    'a caught lining in pocket %s needs slack before tucking',
    (page) => {
      const s = pack(start(page)),
        jam = pull(s, 1);
      expect(jam.slider).toBe(snag(page));
      expect(jam.note).toBe('catch');
      expect(tuck(jam, 'down').tucked).toBeNull();
      expect(pull(jam, 1).slider).toBe(jam.slider);
      const loose = pull(jam, jam.slider - 0.15);
      expect(loose.note).toBe('slack');
      const free = tuck(loose, 'down');
      expect(pull(free, 1).slider).toBe(1);
      expect(free.tucked).toBe('down');
      expect(pull(free, NaN)).toBe(free);
    },
  );
  it('retains both personal choices and their independent reversible openings', () => {
    const first = put(start(), 'moon', line(0, 0.72, 6)),
      a = finish(pull(tuck(first, 'down'), 1));
    expect(a.page).toBe(1);
    expect(a.chosen).toBe('star');
    expect(choose(a, 'moon')).toBe(a);
    const b = put(a, 'star', line(1, 0.32, -4)),
      end = finish(pull(tuck(b, 'up'), 1));
    expect(end.kept.map((v) => [v.toy, v.tucked])).toEqual([
      ['moon', 'down'],
      ['star', 'up'],
    ]);
    expect(end.kept[0]?.at).toBeCloseTo(0.72, 4);
    expect(end.kept[1]?.inset).toBeCloseTo(-4, 3);
    const open = pull(inspect(end, 0), 0.21);
    expect(open.open).toEqual([0.21, 1]);
    const other = pull(inspect(open, 1), 0.6);
    expect(other.open).toEqual([0.21, 0.6]);
    expect(inspect(other, null).kept).toEqual(end.kept);
    expect(finish(first)).toBe(first);
  });
});
