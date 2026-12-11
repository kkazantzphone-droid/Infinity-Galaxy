import { describe, it, expect } from 'vitest';
import {
  caught,
  fall,
  goal,
  keep,
  radius,
  roof,
  shake,
  start,
  target,
  tick,
  tilt,
  type Flake,
  type Scene,
} from '../../src/ui/infinity-galaxy/snow-globes/flurry';
describe('Sylvie’s enclosed snow and its painted landing places', () => {
  it('changes the direction of fall and settles larger flakes faster in the same water', () => {
    const f: Flake = {
      id: 0,
      x: 0,
      y: -96,
      vx: 0,
      vy: 0,
      size: 2.4,
      rest: 'water',
      land: 0,
    };
    const left = tick(f, 0, -28),
      right = tick(f, 0, 28),
      heavy = tick({ ...f, size: 4.5 }, 0, 28);
    expect(left.vx).toBeCloseTo(-right.vx, 8);
    expect(left.vy).toBeCloseTo(right.vy, 8);
    expect(heavy.vy).toBeGreaterThan(right.vy);
    expect(right.x).toBeGreaterThan(0);
  });
  it.each([0, 1] as Scene[])(
    'puts flakes on the sampled roof or bough in scene %s',
    (scene) => {
      const s = start(scene),
        level = fall(s, 215);
      expect(caught(level)).toBe(0);
      const win = fall(tilt(s, scene === 0 ? 30 : -30), 160);
      expect(caught(win)).toBeGreaterThanOrEqual(goal);
      for (const f of win.snow) {
        expect(Math.hypot(f.x, f.y)).toBeLessThanOrEqual(
          radius - f.size + 0.001,
        );
        if (f.rest === 'paint')
          expect(f.y + f.size).toBeCloseTo(roof(scene, f.x) ?? 999, 4);
        if (target(scene, f))
          expect(scene === 0 ? f.x : -f.x).toBeGreaterThan(9);
      }
      const settled = win.snow.find((f) => target(scene, f));
      expect(settled).toBeDefined();
      if (settled) expect(tick(settled, scene, win.angle)).toBe(settled);
      expect(keep(s).phase).toBe('play');
    },
  );
  it.each([0, 1] as Scene[])(
    'can re-loosen an unsuccessful snowfall and keep all the same flakes in scene %s',
    (scene) => {
      const allDown = fall(start(scene), 215),
        freed = shake(tilt(allDown, scene === 0 ? 24 : -24));
      expect(freed.snow.map((f) => [f.id, f.size])).toEqual(
        allDown.snow.map((f) => [f.id, f.size]),
      );
      expect(
        freed.snow.filter((f) => f.rest === 'water').length,
      ).toBeGreaterThan(35);
      expect(
        freed.snow.some(
          (f, i) => Math.abs(f.y - (allDown.snow[i]?.y ?? 0)) > 18,
        ),
      ).toBe(true);
      expect(caught(fall(freed, 200))).toBeGreaterThanOrEqual(goal);
    },
  );
  it('keeps exact angle, size, position, velocity and resting surface for each personal miniature', () => {
    const a = fall(tilt(start(), 24), 100),
      alternate = fall(tilt(start(), 30), 124);
    expect(caught(a)).toBeGreaterThanOrEqual(goal);
    expect(a.snow).not.toEqual(alternate.snow);
    const b = fall(tilt(keep(a), -36), 145),
      end = keep(b);
    expect(end.phase).toBe('window');
    expect(end.kept.map((v) => v.angle)).toEqual([24, -36]);
    expect(end.kept[0]?.snow).toEqual(a.snow);
    expect(end.kept[1]?.snow).toEqual(b.snow);
    expect(tilt(start(), 1000).angle).toBe(62);
    expect(tilt(start(), -1000).angle).toBe(-62);
    expect(fall(end)).toBe(end);
    expect(shake(end)).toBe(end);
  });
});
