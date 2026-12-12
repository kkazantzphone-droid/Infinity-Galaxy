import { describe, it, expect } from 'vitest';
import {
  initial,
  skim,
  position,
  sample,
  water,
  gravity,
  path,
  nextStep,
  shells,
} from '../../src/ui/infinity-galaxy/skipping-pond/water';
function present<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected physical sample');
  return value;
}
describe('Milly’s ripples', () => {
  it('starts on the swept hand and falls to the actual water surface', () => {
    const r = skim(initial());
    expect(sample(r, 0)).toEqual({ x: 185, y: 227.2 });
    for (const h of r.hops) {
      const p = position(h, h.start + h.duration);
      if (h.water) expect(p.y).toBeCloseTo(water, 7);
      expect(position(h, h.start + h.duration / 2).x).toBeCloseTo(
        (p.x + h.x) / 2,
        7,
      );
    }
  });
  it('loses horizontal and upward speed at every bounce', () => {
    const r = skim(initial());
    expect(r.hops.length).toBeGreaterThan(3);
    for (let i = 1; i < r.hops.length; i++) {
      const h = present(r.hops[i]),
        last = present(r.hops[i - 1]);
      expect(h.vx).toBeCloseTo(0.82 * last.vx);
      expect(h.vy).toBeCloseTo(-0.71 * (last.vy + gravity * last.duration));
      expect(h.x).toBeCloseTo(present(r.contacts[i - 1]).x);
    }
  });
  it('drops a steep or short pebble into a single harmless splash', () => {
    for (const cfg of [
      { length: 24, pitch: 12 },
      { length: 60, pitch: 44 },
    ]) {
      const r = skim({ ...initial(), ...cfg });
      expect(r.contacts).toHaveLength(1);
      expect(r.ring).toBeNull();
    }
  });
  it('listens only when a later ripple actually reaches the selected shell', () => {
    for (const [lane, length, pitch] of [
      ['scallop', 36, 12],
      ['scallop', 60, 12],
      ['spiral', 72, 12],
      ['spiral', 84, 30],
    ] as const) {
      const r = skim({ ...initial(lane), length, pitch });
      expect(r.struck).toBeGreaterThan(0);
      const contact = present(r.contacts[r.struck]);
      expect(r.ring).toBeCloseTo(
        contact.time + Math.abs(contact.x - shells[lane].x) / 55,
        8,
      );
      expect(r.duration).toBeGreaterThan(present(r.ring));
    }
  });
  it('keeps the first near hit out of a steep splash and stops on the far shore', () => {
    expect(skim(initial('spiral')).ring).toBeNull();
    const r = skim({ ...initial(), length: 108 });
    expect(r.ring).toBeNull();
    expect(sample(r, r.duration).x).toBeCloseTo(572);
    expect(r.hops.at(-1)?.water).toBe(false);
  });
  it('allows freehand lengths and angles to change separate physical arcs', () => {
    const a = skim({ ...initial(), length: 60.5, pitch: 12 }),
      b = skim({ ...initial(), length: 60.5, pitch: 15.5 }),
      c = skim({ ...initial(), length: 70.5, pitch: 12 });
    expect(present(a.contacts[1]).x).not.toBeCloseTo(present(b.contacts[1]).x);
    expect(present(a.contacts[1]).x).not.toBeCloseTo(present(c.contacts[1]).x);
  });
  it('manual steps sample the very same individual arcs and exact full trace', () => {
    const r = skim(initial());
    let t = 0;
    const frames = [];
    while (t < r.duration) {
      t = nextStep(r, t);
      frames.push(t);
    }
    expect(frames).toContain(present(r.contacts[1]).time);
    expect(frames).toContain(present(r.ring) + 0.08);
    expect(frames.length).toBeLessThan(20);
    expect(path(r, t).match(/ Q /g)).toHaveLength(r.hops.length);
    expect(path(r, t)).toBe(path(r, r.duration));
  });
});
