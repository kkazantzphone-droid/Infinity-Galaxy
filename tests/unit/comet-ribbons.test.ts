import { describe, it, expect } from 'vitest';
import {
  advance,
  acceleration,
  start,
  initialMoon,
  fly,
  moveMoon,
  stars,
  reach,
  moonRadius,
  dt,
  mu,
  softening,
  sample,
  line,
  step,
  mount,
} from '../../src/ui/infinity-galaxy/comet-ribbons/gravity';
describe('Ravi’s tabletop sky', () => {
  it('starts every run with the same travelling comet, whatever the moon placement', () => {
    for (const r of [
      fly(initialMoon),
      fly({ x: 300, y: 140 }),
      fly({ x: 324, y: 260 }),
    ])
      expect(r.frames[0]).toEqual(start);
    expect(moveMoon({ x: 0, y: 999 })).toEqual({ x: 204, y: 320 });
  });
  it('softens both acceleration axes continuously and remains finite at the centre', () => {
    expect(acceleration(initialMoon, initialMoon)).toEqual({ x: 0, y: 0 });
    const a = acceleration({ x: 200, y: 200 }, { x: 240, y: 230 });
    expect(a.y / a.x).toBeCloseTo(3 / 4, 12);
    expect(Math.hypot(a.x, a.y)).toBeCloseTo(
      (mu * 50) / (50 ** 2 + softening ** 2) ** 1.5,
      12,
    );
  });
  it('accumulates velocity through each real step and retains sideways drift after the pass', () => {
    const r = fly({ x: 300, y: 140 });
    for (let i = 1; i < r.frames.length - 1; i++) {
      const a = r.frames[i - 1],
        b = r.frames[i];
      if (!a || !b) throw new Error('Empty frame');
      expect(advance(a, r.moon)).toEqual(b);
    }
    const past = r.frames.find((f) => f.x > 470);
    expect(past?.vy).toBeLessThan(-10);
    expect(past?.t).toBeCloseTo(r.frames.findIndex((f) => f === past) * dt, 8);
  });
  it('catches a straight approach softly at the actual moon edge and lets distant misses run out', () => {
    const r = fly(initialMoon),
      p = sample(r, 9999);
    expect(r.hit).toBe(null);
    expect(r.end).toBe('moon');
    expect(Math.hypot(p.x - r.moon.x, p.y - r.moon.y)).toBeCloseTo(
      moonRadius,
      8,
    );
    const miss = fly({ x: 300, y: 80 });
    expect(miss.end).toBe('edge');
    expect(miss.hit).toBe(null);
  });
  it('reaches either painted star from multiple moon arrangements at its measured contact radius', () => {
    for (const [x, y, star] of [
      [300, 140, 'gold'],
      [276, 136, 'gold'],
      [300, 260, 'ice'],
      [324, 260, 'ice'],
    ] as const) {
      const r = fly({ x, y });
      expect(r.hit).toBe(star);
      const p = r.firstTouch;
      if (!p) throw new Error('Expected star touch');
      expect(Math.hypot(p.x - stars[star].x, p.y - stars[star].y)).toBeCloseTo(
        reach,
        7,
      );
      expect(r.wake).toBeGreaterThan(1);
    }
  });
  it('reflects both paths about the starting axis when the moon is on the other side', () => {
    const a = fly({ x: 300, y: 140 }),
      b = fly({ x: 300, y: 260 });
    for (const i of [1, 32, 70, 120]) {
      const u = sample(a, i),
        v = sample(b, i);
      expect(u.x).toBeCloseTo(v.x, 8);
      expect(u.y + v.y).toBeCloseTo(400, 8);
      expect(u.vy).toBeCloseTo(-v.vy, 8);
    }
  });
  it('pauses at a real wake on a self-paced run and fits full personal traces to each painted banner', () => {
    const r = fly({ x: 276, y: 136 });
    expect(step(r, r.wake - 3)).toBe(r.wake);
    expect(step(r, 999)).toBe(r.frames.length - 1);
    const full = line(r, 9999);
    expect(full.startsWith(line(r, 19))).toBe(true);
    for (let i = 0; i < 2; i++) {
      const m = mount(r, i);
      for (const q of [...r.frames, r.moon]) {
        const x = m.x + q.x * m.scale,
          y = m.y + q.y * m.scale;
        expect(x).toBeGreaterThan(130);
        expect(x).toBeLessThan(560);
        expect(y).toBeGreaterThan(i ? 190 : 54);
        expect(y).toBeLessThan(i ? 300 : 163);
      }
    }
  });
});
