import { describe, it, expect } from 'vitest';
import {
  capacities,
  chamber,
  clamp,
  filling,
  frame,
  goal,
  grip,
  hint,
  initial,
  kinds,
  make,
  nextEmpty,
  play,
  polygonArea,
  project,
  upper,
  type Event,
  type Scene,
  type Size,
} from '../../src/ui/infinity-galaxy/sandglass-tea-room/sand';
const turn = (size: Size, sign: 1 | -1 = 1): Event => ({
  kind: 'flip',
  size,
  sign,
});
const until = (sc: Scene): Event => ({ kind: 'flow', duration: nextEmpty(sc) });
describe('Yrsa’s interleaved sandglass events', () => {
  it('runs both bowls at one measure per interval and stops at the actual first empty', () => {
    const s = initial();
    expect(nextEmpty(s)).toBe(3);
    const event = until(s);
    for (const f of [0, 0.15, 0.4, 0.7, 1]) {
      const v = project(s, event, f);
      expect(v.time).toBeCloseTo(3 * f);
      expect(v.small.a).toBeCloseTo(3 - 3 * f);
      expect(v.large.a).toBeCloseTo(5 - 3 * f);
    }
    const end = project(s, event);
    expect(nextEmpty(end)).toBe(2);
    expect(project(end, until(end))).toMatchObject({
      time: 5,
      small: { a: 0 },
      large: { a: 0 },
    });
    expect(nextEmpty(project(end, until(end)))).toBe(0);
  });
  it('rotates both actual chambers continuously while their granular areas remain invariant and their upper surfaces are horizontal', () => {
    const base = project(initial(), until(initial()), 0.55);
    for (const s of kinds)
      for (const dir of [-1, 1] as const)
        for (const f of [0, 0.13, 0.3, 0.5, 0.75, 1]) {
          const v = project(base, turn(s, dir), f);
          expect(v[s].a).toBe(base[s].a);
          expect(v[s].angle).toBeCloseTo(dir * f * Math.PI, 10);
          const regions = (['a', 'b'] as const).map((k) => filling(s, v[s], k));
          expect(
            regions.reduce((a, r) => a + polygonArea(r.sand), 0),
          ).toBeCloseTo((polygonArea(chamber) * 0.78 * capacities[s]) / 3, 4);
          for (const r of regions) {
            expect(polygonArea(r.sand)).toBeCloseTo(
              (r.mass * polygonArea(chamber) * 0.78) / 3,
              4,
            );
            const y = Math.min(...r.sand.map((p) => p.y));
            expect(
              r.sand.filter((p) => Math.abs(p.y - y) < 0.00001).length,
            ).toBeGreaterThanOrEqual(2);
          }
          const handle = grip(s, v[s].angle),
            home = grip(s, 0);
          expect(Math.hypot(handle.x - home.x, handle.y - home.y)).toBeCloseTo(
            146 * Math.sin((f * Math.PI) / 2),
            8,
          );
        }
  });
  it('produces the two recipes through genuine partly full reversals, supports opposite signed flips, and recovers all earlier states when rewound', () => {
    for (const guest of ['mouse', 'owl'] as const) {
      let b = make(guest);
      const push = (e: Event) => {
        b = play(b, e);
      };
      const next = () => push(until(frame(b.events)));
      next();
      if (guest === 'mouse') {
        const v = frame(b.events);
        expect(hint(v, guest)).toBe('large');
        push(turn('large', -1));
        expect(upper('large', frame(b.events).large)).toBe(3);
        next();
      } else {
        push(turn('small'));
        next();
        expect(upper('small', frame(b.events).small)).toBe(1);
        push(turn('small', -1));
        expect(upper('small', frame(b.events).small)).toBe(2);
        next();
      }
      expect(frame(b.events).time).toBe(goal(guest));
      expect(hint(frame(b.events), guest)).toBe('serve');
      for (let i = 0; i < b.events.length; i++) {
        expect(frame(b.events, i)).toEqual(frame(b.events.slice(0, i)));
        const e = b.events[i];
        if (e)
          expect(frame(b.events, i + 0.37)).toEqual(
            project(frame(b.events.slice(0, i)), e, clamp(i + 0.37 - i, 0, 1)),
          );
      }
    }
  });
  it('retains different material histories that can yield the same six-measure strength', () => {
    const b = make('mouse');
    const s = project(initial(), until(initial()));
    const path = (k: Size) => {
      const v = project(s, turn(k));
      return [until(initial()), turn(k), until(v)];
    };
    expect(frame(path('large')).time).toBe(6);
    const events = [
      until(initial()),
      turn('small'),
      { kind: 'flow', duration: 2 } as const,
      { kind: 'flow', duration: 1 } as const,
    ];
    expect(frame(events).time).toBe(6);
    expect(frame(path('large')).large).not.toEqual(frame(events).large);
    expect(play(b, { kind: 'flow', duration: 0 })).toBe(b);
  });
});
