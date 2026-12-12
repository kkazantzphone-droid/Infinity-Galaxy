import { describe, expect, it } from 'vitest';
import {
  bake,
  colour,
  contact,
  golden,
  opening,
  shapes,
  slots,
  warmth,
} from '../../src/ui/infinity-galaxy/moon-bakery/bake';
import type { Kitchen } from '../../src/ui/infinity-galaxy/moon-bakery/bake';
function ticks(s: Kitchen, n: number) {
  for (let i = 0; i < n; i++) s = bake(s, { type: 'tick' });
  return s;
}
function turn(s: Kitchen) {
  return bake(bake(s, { type: 'turn' }), { type: 'settle' });
}
describe('Alba’s little oven', () => {
  it('heats each sampled side where the turned metal actually puts it', () => {
    for (const slot of slots)
      for (const half of [-14, 14]) {
        const p = contact(slot, 0, half),
          q = contact(slot, 180, half);
        expect(warmth(p.x) + warmth(q.x)).toBeCloseTo(3);
        expect(q.x).toBeCloseTo(740 - p.x);
        expect(q.y).toBeCloseTo(386 - p.y);
      }
    let s = bake(opening, { type: 'place', slot: 1 });
    s = ticks(s, 1);
    expect(s.pieces.moon.left).toBeCloseTo(warmth(contact(1, 0, -14).x));
    expect(s.pieces.moon.right).toBeGreaterThan(s.pieces.moon.left);
    expect(golden(s.pieces.moon)).toBe(false);
    expect(bake(s, { type: 'lift' }).pieces).toBe(s.pieces);
    expect(ticks(turn(s), 1).pieces.moon.left).toBeCloseTo(3);
  });
  it('rescues a burnt shape as crumbs and keeps separately lifted and warming neighbours', () => {
    let s = ticks(bake(opening, { type: 'place', slot: 2 }), 1);
    s = ticks(turn(s), 3);
    expect(golden(s.pieces.moon)).toBe(true);
    s = bake(s, { type: 'lift' });
    const done = s.pieces.moon;
    expect(done.left).not.toBe(done.right);
    expect(done.bakedAngle).toBe(180);
    s = bake(s, { type: 'place', shape: 'star', slot: 0 });
    s = ticks(s, 3);
    s = bake(s, { type: 'place', shape: 'comet', slot: 1 });
    s = ticks(s, 1);
    expect(s.pieces.star.status).toBe('burnt');
    expect(s.pieces.comet.status).toBe('tray');
    const warm = s.pieces.comet;
    s = bake(bake(s, { type: 'choose', shape: 'star' }), { type: 'crumb' });
    expect(s.crumbs).toEqual(['star']);
    expect(s.pieces.star.status).toBe('raw');
    expect(s.pieces.star.left).toBe(0);
    expect(s.pieces.moon).toBe(done);
    expect(s.pieces.comet).toBe(warm);
  });
  it('lets all three exact shapes brown together and swap display positions before opening the window', () => {
    let s = opening;
    for (const slot of slots) {
      const shape = shapes[slot];
      s = bake(s, { type: 'place', slot, shape });
    }
    s = ticks(turn(ticks(s, 2)), 2);
    for (const shape of shapes) {
      expect(s.pieces[shape].left).toBeCloseTo(6);
      expect(s.pieces[shape].right).toBeCloseTo(6);
      s = bake(bake(s, { type: 'choose', shape }), { type: 'lift' });
    }
    expect(s.phase).toBe('arrange');
    expect(bake(s, { type: 'open' })).toBe(s);
    s = bake(s, { type: 'arrange', shape: 'comet', slot: 0 });
    s = bake(s, { type: 'arrange', shape: 'moon', slot: 1 });
    s = bake(s, { type: 'arrange', shape: 'star', slot: 2 });
    s = bake(s, { type: 'arrange', shape: 'star', slot: 0 });
    expect(s.pieces.star.plate).toBe(0);
    expect(s.pieces.comet.plate).toBe(2);
    const end = bake(s, { type: 'open' });
    expect(end.phase).toBe('window');
    expect(end.pieces).toBe(s.pieces);
    expect(bake(end, { type: 'replay' })).toEqual(opening);
    expect(colour(4.5)).not.toBe(colour(6.7));
  });
});
