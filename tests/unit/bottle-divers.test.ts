import { describe, it, expect } from 'vitest';
import {
  initial,
  pressure,
  advance,
  current,
  air,
  acceleration,
  stepFrame,
  trace,
  toys,
  surface,
  bottom,
  load,
  type Trip,
  type Diver,
} from '../../src/ui/infinity-galaxy/bottle-divers/buoyancy';
function until(trip: Trip, mark: string) {
  for (let i = 0; i < 2400 && current(trip).mark !== mark; i++)
    trip = advance(trip, 1);
  expect(current(trip).mark).toBe(mark);
  return trip;
}
describe('Kalle’s two water-filled diving bells', () => {
  it('changes the actual trapped volume instantly at fixed depth, with different air reserves', () => {
    for (const id of ['crab', 'turtle'] as const) {
      const base = initial(id),
        pressed = pressure(base, 0.68),
        f = current(pressed);
      expect(f.y).toBe(surface);
      expect(f.v).toBe(0);
      expect(air(id, f.s, f.y) * (1 + 1.05 * 0.68)).toBeCloseTo(
        toys[id].fullAir,
        10,
      );
      expect(air(id, 0.68, 289)).toBeLessThan(air(id, 0.68, 225));
      expect(current(base).s).toBe(0);
    }
  });
  it('floats on weak pressure and starts sinking by acceleration, independent of pointer depth', () => {
    const weak = pressure(initial('crab'), 0.25);
    expect(current(advance(weak, 300)).y).toBe(surface);
    const dive = pressure(initial('crab'), 0.81),
      f = current(advance(dive, 1));
    expect(f.v).toBeGreaterThan(0);
    expect(f.y).toBeGreaterThan(surface);
    expect(f.y).toBeLessThan(surface + 0.1);
    expect(current(advance(dive, 20)).y).toBeGreaterThan(f.y);
  });
  it('distinguishes the toys at the same pressure and respects mechanical end stops', () => {
    const a = pressure(initial('crab'), 0.4),
      b = pressure(initial('turtle'), 0.4);
    expect(acceleration('crab', current(a))).toBeGreaterThan(0);
    expect(acceleration('turtle', current(b))).toBeLessThan(0);
    expect(current(pressure(a, 9)).s).toBe(1);
    expect(current(pressure(a, -2)).s).toBe(0);
  });
  it('intersects each eyelet exactly before folding its support, adds the physical shell load and keeps the original diver velocity', () => {
    for (const id of ['crab', 'turtle'] as const) {
      const caught = until(pressure(initial(id), 0.86), 'catch'),
        f = current(caught),
        prior = caught.frames.at(-2);
      expect(f.y).toBe(toys[id].shelf);
      expect(f.loaded).toBe(true);
      expect(prior?.loaded).toBe(false);
      expect(prior?.y).toBeLessThan(f.y);
      expect(f.v).toBeGreaterThan(0);
      expect(
        acceleration(id, f) - acceleration(id, { ...f, loaded: false }),
      ).toBeCloseTo(14 * load, 9);
      const released = pressure(caught, 0),
        glide = stepFrame(id, current(released));
      expect(glide.y).toBeGreaterThan(f.y);
      expect(glide.v).toBeLessThan(f.v);
      expect(current(until(released, 'home')).y).toBe(surface);
    }
  });
  it('stops gently at the sand and raises the same shell on release', () => {
    const caught = until(pressure(initial('turtle'), 1), 'catch'),
      floor = until(caught, 'bottom'),
      rest = current(floor);
    expect(rest.y).toBe(bottom);
    expect(rest.v).toBe(0);
    expect(rest.loaded).toBe(true);
    expect(advance(floor, 60)).toBe(floor);
    const home = until(pressure(floor, 0), 'home');
    expect(current(home).loaded).toBe(true);
    expect(current(home).v).toBe(0);
    expect(pressure(home, 1)).toBe(home);
  });
  it('retains authored pressure changes in the trip and original coordinate path in the cabinet', () => {
    const run = (id: Diver, s: number) =>
      until(pressure(until(pressure(initial(id), s), 'catch'), 0), 'home');
    const a = run('crab', 0.82),
      b = run('crab', 1);
    expect(trace(a.frames, a.frames.length - 1)).not.toBe(
      trace(b.frames, b.frames.length - 1),
    );
    for (const q of [a, b]) {
      const n = Math.floor(q.frames.length / 2);
      expect(
        trace(q.frames, q.frames.length - 1).startsWith(trace(q.frames, n)),
      ).toBe(true);
      expect(q.frames.find((f) => f.mark === 'catch')?.y).toBe(225);
    }
  });
});
