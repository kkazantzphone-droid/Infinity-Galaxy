import { describe, it, expect } from 'vitest';
import {
  advance,
  flat,
  pulse,
  start,
  cups,
  asTrail,
} from '../../src/ui/infinity-galaxy/acorn-run/rolling';
describe('Otis’s rolling tray', () => {
  it('accelerates, coasts after leveling, and reverses with the opposite tilt', () => {
    const s = start(),
      a = advance(s, { x: 1, y: 0 }, 0.2),
      b = advance(a, flat, 0.12),
      c = advance(b, { x: -1, y: 0 }, 0.4);
    expect(a.vx).toBeGreaterThan(30);
    expect(b.x).toBeGreaterThan(a.x);
    expect(b.vx).toBeLessThan(a.vx);
    expect(c.vx).toBeLessThan(0);
    expect(s.x).toBe(300);
    expect(s.trace).toHaveLength(1);
  });
  it('hits a fence with the ball radius and only leaves a soft pocket when tilted back', () => {
    const wall = advance(start(), { x: 0, y: -1 }, 1.5);
    expect(wall.y).toBeGreaterThanOrEqual(212);
    expect(wall.y).toBeLessThan(214);
    const moss = pulse(start(), { x: 0, y: 1 });
    expect(moss.event).toBe('moss');
    expect(moss.y).toBe(300);
    expect(pulse(moss, { x: 0, y: 1 }).moss).not.toBeNull();
    expect(pulse(moss, { x: 0, y: -1 }).y).toBeLessThan(270);
  });
  it('keeps the path to the actual recipient and leaves a filled burrow for the other acorn', () => {
    for (const [x, friend] of [
      [-1, 'wren'],
      [1, 'shrew'],
    ] as const) {
      let b = start();
      for (let i = 0; i < 4; i++) b = pulse(b, { x, y: 0 });
      let occupied = b;
      for (let i = 0; i < 3; i++) {
        b = pulse(b, { x: 0, y: -1 });
        occupied = pulse(occupied, { x: 0, y: -1 }, friend);
      }
      expect(b.goal).toBe(friend);
      expect(b.trace.at(-1)).toEqual(cups[friend]);
      expect(occupied.goal).toBeNull();
      expect(asTrail(b.trace)).toContain('300.0,260.0');
    }
  });
});
