import { describe, it, expect } from 'vitest';
import {
  beds,
  count,
  dist,
  fieldGrains,
  flowers,
  garden,
  inAir,
  other,
  seedPose,
  start,
  travel,
  visit,
} from '../../src/ui/infinity-galaxy/pollen-garden/pollen';
describe('Aya’s fuzzy pollen coat', () => {
  it('attaches grains only within the fur ellipse and carries them at the actual contact offset', () => {
    let s = start();
    s = travel(s, { x: 417, y: 235 });
    s = travel(s, { x: 505, y: 235 });
    expect(s.fur.map((g) => g.id)).toEqual(['rose2', 'rose4', 'rose6']);
    const old = s.fur.map((g) => g.id);
    s = travel(s, { x: 520, y: 270 });
    expect(s.fur.map((g) => g.id)).toEqual(old);
    for (const g of s.fur) {
      expect(
        (g.offset.x / 29) ** 2 + (g.offset.y / 17) ** 2,
      ).toBeLessThanOrEqual(1);
      const world = inAir(g, s.bee);
      expect(world.y - s.bee.p.y).toBeCloseTo(g.offset.y);
    }
  });
  it('keeps its own pollen and makes seeds only when foreign grains physically touch the other centre', () => {
    let s = visit(start(), 'amber-centre');
    expect(s.note).toBe('empty');
    s = visit(s, 'amber-dust');
    expect(s.fur).toHaveLength(8);
    s = visit(s, 'amber-centre');
    expect(s.note).toBe('own');
    expect(s.fur).toHaveLength(8);
    expect(s.seeds).toHaveLength(0);
    s = visit(s, 'rose-centre');
    expect(s.fur).toHaveLength(0);
    expect(count(s, 'rose')).toBe(8);
    for (const seed of s.seeds) {
      expect(seed.target).toBe(other(seed.flower));
      expect(Math.hypot(seed.touch.x, seed.touch.y)).toBeLessThanOrEqual(17);
    }
  });
  it('supports a child’s partial, low brush and keeps the seed positions and both finished pods', () => {
    let s = start();
    const path = [
      [417, 235],
      [505, 235],
      [165, 215],
      [252, 221],
      [179, 215],
      [97, 191],
      [97, 152],
      [188, 152],
      [232, 188],
      [352, 120],
      [439, 126],
      [366, 120],
    ];
    for (const [x = 0, y = 0] of path) s = travel(s, { x, y });
    expect([count(s, 'amber'), count(s, 'rose'), s.fur.length]).toEqual([
      3, 5, 0,
    ]);
    const seeds = s.seeds;
    s = garden(s, { type: 'show' });
    expect(s.phase).toBe('nursery');
    expect(new Set(seeds.map((g) => JSON.stringify(seedPose(g)))).size).toBe(8);
    s = garden(s, { type: 'pod', flower: 'amber' });
    expect(s.opened).toEqual({ amber: false, rose: true });
    expect(s.seeds).toEqual(seeds);
    expect(garden(s, { type: 'replay' })).toEqual(start());
  });
  it('sweeps fast movements over the sources and can restore the flight before a canceled carry', () => {
    const base = start();
    let s = travel(base, { x: 70, y: 139 });
    s = travel(s, { x: 261, y: 139 });
    expect(s.fur.length).toBeGreaterThan(0);
    expect(garden(s, { type: 'restore', state: base })).toEqual(base);
    expect(fieldGrains()).toHaveLength(16);
    for (const name of flowers)
      expect(dist(beds[name].centre, beds[name].dust)).toBeGreaterThan(90);
  });
});
