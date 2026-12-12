import { describe, it, expect } from 'vitest';
import {
  bore,
  circle,
  geometry,
  hang,
  liftPen,
  path,
  period,
  radius,
  ready,
  ring,
  roll,
  setHole,
  setInk,
  setWheel,
  start,
  tip,
} from '../../src/ui/infinity-galaxy/daisy-wheels/wheels';
describe('Rosa’s internally rolling flower wheels', () => {
  it('counter-rotates the little wheel just enough to keep the ring contact stationary', () => {
    for (const w of ['clover', 'aster'] as const) {
      const a = geometry(w, 0.5),
        b = geometry(w, 0.6);
      expect(Math.hypot(a.x, a.y) + a.r).toBeCloseTo(ring);
      expect((ring - a.r) * 0.1 + (b.spin - a.spin) * a.r).toBeCloseTo(0);
      expect(Math.hypot(bore(a.r, 'rim').x, bore(a.r, 'rim').y)).toBeCloseTo(
        a.r * 0.83,
      );
    }
  });
  it('draws a circle from the centre but takes three real orbits to close the five-petal off-centre wheel', () => {
    for (const a of [0, 0.5, 1.9, 4.2, 7.3]) {
      const p = tip('aster', 'centre', a);
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(ring - radius('aster'));
    }
    const a = tip('aster', 'rim', 0),
      b = tip('aster', 'rim', circle),
      c = tip('aster', 'rim', period('aster'));
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(45);
    expect(c.x).toBeCloseTo(a.x);
    expect(c.y).toBeCloseTo(a.y);
  });
  it('preserves a circle, records no ink while lifted and never awards a blossom for reversing over the same short arc', () => {
    let s = roll(start(), circle);
    expect(ready(s)).toBe(false);
    const st = s.strokes;
    expect(hang(s).note).toBe('circle');
    s = roll(liftPen(s), 0.7);
    expect(s.strokes).toBe(st);
    s = setHole(s, 'rim');
    for (let i = 0; i < 8; i++) {
      s = roll(s, 0.3);
      s = roll(s, -0.3);
    }
    expect(ready(s)).toBe(false);
    expect(s.strokes).toHaveLength(2);
    expect(s.strokes[0]).toBe(st[0]);
  });
  it('takes the middle pencil directly through the middle of every actual petal', () => {
    for (const w of ['clover', 'aster'] as const) {
      const petals = w === 'clover' ? 3 : 5;
      for (let k = 0; k < petals; k++) {
        const theta = ((1.2 + Math.PI + circle * k) * radius(w)) / ring;
        const point = tip(w, 'middle', theta);
        expect(Math.hypot(point.x, point.y)).toBeCloseTo(0, 7);
        expect(theta).toBeLessThan(period(w));
      }
    }
  });
  it('keeps the original drawings and their ink on both guests’ frames', () => {
    let s = roll(setHole(start(), 'middle'), -period('clover'));
    expect(ready(s)).toBe(true);
    const first = s.strokes.map(path);
    s = hang(s);
    s = roll(setInk(setHole(setWheel(s, 'aster'), 'rim'), 'gold'), circle);
    expect(hang(s).note).toBe('more');
    s = roll(s, 2 * circle);
    const second = s.strokes.map(path);
    s = hang(s);
    expect(s.phase).toBe('fair');
    expect(s.papers.map((v) => v.strokes.map(path))).toEqual([first, second]);
    expect(first).not.toEqual(second);
  });
});
