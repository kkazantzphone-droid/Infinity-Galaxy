import { describe, expect, it } from 'vitest';
import {
  advance,
  arc,
  at,
  finishTime,
  freshPump,
  harvest,
  landing,
  mouth,
  openTap,
  packets,
  path,
  remaining,
  stroke,
  type Dose,
} from '../../src/ui/infinity-galaxy/lily-fountain/water';
describe('Lulu’s one-way bellows and fountain', () => {
  it('traps a half stroke and admits fresh air without undoing it', () => {
    let p = stroke(freshPump(), 0.55);
    expect(p.charge).toBeCloseTo(0.45);
    expect(p.valve).toBe('outlet');
    p = stroke(p, 0.75);
    expect(p.charge).toBeCloseTo(0.45);
    expect(p.valve).toBe('inlet');
    p = stroke(p, 0.25);
    expect(p.charge).toBeCloseTo(0.95);
    expect(stroke(p, 0.25)).toBe(p);
    for (let n = 0; n < 5; n++) p = stroke(stroke(p, 1), 0);
    expect(p.charge).toBe(2.6);
  });
  it('emits from the turned mouth and intersects the water on the descending branch', () => {
    for (const angle of [22, 38, 70])
      for (const q of [0.2, 1.34, 2.6]) {
        const a = arc(angle, q);
        expect(at(a, 0)).toEqual(mouth(angle));
        expect(at(a, a.duration).y).toBeCloseTo(264, 8);
        expect(at(a, a.duration - 0.01).y).toBeLessThan(264);
        expect(at(a, a.duration).x).toBeCloseTo(a.end);
        expect(a.speed * a.speed).toBeCloseTo(23000 * q);
        expect(path(a)).toContain(' Q');
      }
  });
  it('permits different actual launches into each cup, and allows real misses', () => {
    for (const [angle, q, id] of [
      [38, 1, 'buttercup'],
      [70, 2, 'buttercup'],
      [38, 2, 'lily'],
      [22, 2.6, 'lily'],
    ] as const)
      expect(landing(arc(angle, q).end)).toBe(id);
    expect(landing(arc(70, 0.5).end)).toBeNull();
    expect(landing(404.01)).toBeNull();
    expect(landing(404)).toBe('buttercup');
  });
  it('meters air only while the tap is open and retains the actual first wetting drop', () => {
    const d = openTap(38, 1) as Dose;
    expect(openTap(22, 0)).toBeNull();
    const shut = { ...d, cut: 0 };
    expect(packets(shut)).toEqual([]);
    expect(harvest(advance(shut, 9), [])).toEqual([]);
    expect(remaining(advance(shut, 9))).toBe(1);
    const short = { ...d, cut: 0.12 };
    expect(packets(short)).toHaveLength(4);
    expect(remaining(advance(short, 9))).toBeCloseTo(0.97);
    expect(harvest({ ...d, time: d.source.duration - 0.6 }, [])).toEqual([]);
    const end = advance(d, 5);
    const found = harvest(end, []);
    expect(found[0]?.flower).toBe('buttercup');
    expect(packets(d).map((p) => p.arc)).toContainEqual(found[0]?.arc);
    expect(harvest(end, found)).toBe(found);
    expect(remaining(end)).toBeCloseTo(0.88);
    expect(end.time).toBeCloseTo(finishTime(d));
  });
  it('keeps independent ranges and shapes in whichever order they were earned', () => {
    const farShot = openTap(22, 2.6),
      nearShot = openTap(70, 2);
    if (!farShot || !nearShot)
      throw new Error('Both charged shots must open the tap');
    const far = advance(farShot, 20),
      near = advance(nearShot, 20);
    const a = harvest(near, harvest(far, [])),
      b = harvest(far, harvest(near, []));
    expect(a.map((k) => k.flower)).toEqual(['lily', 'buttercup']);
    expect(a).toEqual([...b].reverse());
    expect(new Set(a.map((k) => path(k.arc))).size).toBe(2);
  });
});
