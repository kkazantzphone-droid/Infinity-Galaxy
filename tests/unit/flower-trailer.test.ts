import { describe, it, expect } from 'vitest';
import { axle, pedal } from '../../src/ui/infinity-galaxy/flower-trailer/tow';
const start = { x: 0, y: 0, heading: 0, trailer: 0 };
describe('Elva’s flower trailer', () => {
  it('backs in a straight line and keeps a fixed drawbar length', () => {
    const p = pedal(start, 0, -5);
    expect(p.x).toBeCloseTo(-5);
    expect(axle(p).x).toBeCloseTo(-9);
    expect(axle(p).y).toBe(0);
  });
  it('the trailer cuts inside a forward turn and follows the hitch with a lag', () => {
    const p = pedal(start, 0.4, 4);
    expect(p.heading).toBeGreaterThan(p.trailer);
    expect(p.trailer).toBeGreaterThan(0);
    const a = axle(p);
    expect(Math.hypot(p.x - a.x, p.y - a.y)).toBeCloseTo(4);
  });
  it('reverse magnifies a bend; pulling straight ahead reduces it', () => {
    const bent = { ...start, trailer: 0.25 };
    const back = pedal(bent, 0, -2);
    expect(back.trailer).toBeGreaterThan(0.25);
    expect(pedal(back, 0, 3).trailer).toBeLessThan(0.25);
  });
  it('a tight fold stops gently and can be straightened by driving forward', () => {
    const bent = pedal(start, 0.5, -20);
    expect(Math.cos(bent.heading - bent.trailer)).toBeGreaterThanOrEqual(0.42);
    expect(pedal(bent, 0.5, -1)).toEqual(bent);
    expect(pedal(bent, 0, 1).x).not.toEqual(bent.x);
  });
});
