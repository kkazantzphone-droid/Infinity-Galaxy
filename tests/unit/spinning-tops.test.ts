import { describe, expect, it } from 'vitest';
import {
  initial,
  lastFrame,
  lanterns,
  line,
  near,
  opening,
  play,
  position,
  spin,
  wreath,
  type Bed,
  type Frame,
} from '../../src/ui/infinity-galaxy/spinning-tops/spin';
const last = (f: Frame[]) => f.at(-1) ?? f[0];
describe('Suki’s spinning tops', () => {
  it('changes angular impulse with uncoiled length, inertia with bead position, and integrates friction to rest', () => {
    const p = { ...initial('daisy'), bead: 0.2, pull: 0.9 },
      run = spin('daisy', p);
    const higherInertia = spin('daisy', { ...p, bead: 0.9 }),
      shorter = spin('daisy', { ...p, pull: 0.4 });
    const initialSpeed = run.frames[0]?.speed ?? 0;
    expect(initialSpeed).toBeCloseTo(
      (1.1 + 15 * 0.9) / (1 + 0.32 * 0.2 ** 2),
      9,
    );
    expect(higherInertia.frames[0]?.speed).toBeLessThan(initialSpeed);
    expect(shorter.frames[0]?.speed).toBeLessThan(initialSpeed);
    expect(run.frames).toHaveLength(lastFrame + 1);
    const stop = last(run.frames);
    expect(stop?.speed).toBe(0);
    expect(stop?.rotation).toBeCloseTo(
      ((initialSpeed ** 2 / (2 * 3.4)) * 180) / Math.PI,
      8,
    );
    expect(new Set(run.frames.map((f) => f.x)).size).toBe(lastFrame + 1);
  });
  it('lets the same top migrate farther when offset and preserves the physical launch point in every frame', () => {
    const p = { ...initial('lantern'), bead: 0.2, pull: 0.9 };
    const still = spin('lantern', p),
      wander = spin('lantern', { ...p, bead: 0.9 });
    const distance = (frames: Frame[]) =>
      frames
        .slice(1)
        .reduce(
          (sum, f, i) =>
            sum +
            Math.hypot(f.x - (frames[i]?.x ?? 0), f.y - (frames[i]?.y ?? 0)),
          0,
        );
    expect(distance(wander.frames)).toBeGreaterThan(distance(still.frames) * 3);
    expect(Math.abs(wander.frames[0]?.tilt ?? 0)).toBeGreaterThan(
      Math.abs(still.frames[0]?.tilt ?? 0),
    );
    const other = spin('lantern', { ...p, x: p.x + 9, y: p.y - 7 });
    still.frames.forEach((f, i) => {
      expect(other.frames[i]?.x).toBeCloseTo(f.x + 9, 9);
      expect(other.frames[i]?.y).toBeCloseTo(f.y - 7, 9);
    });
    expect(position({ ...p, x: -50, y: 400, bead: 3, pull: -4 })).toEqual({
      x: 245,
      y: 286,
      bead: 1,
      pull: 0,
    });
  });
  it('uses the traveled tip to award each challenge and permits different successful runs', () => {
    const weak = spin('daisy', { ...initial('daisy'), bead: 0, pull: 0.2 });
    expect(weak.won).toBe(false);
    expect(weak.strong).toBe(false);
    const wide = spin('daisy', { ...initial('daisy'), bead: 1, pull: 0.9 });
    expect(wide.strong).toBe(true);
    expect(wide.won).toBe(false);
    expect(wide.frames.some((f) => !near(f, wreath, wreath.r))).toBe(true);
    const missing = spin('lantern', {
      ...initial('lantern'),
      bead: 0,
      pull: 0.9,
    });
    expect(missing.won).toBe(false);
    expect(missing.visits).toEqual([]);
    for (const [bed, bead, pull, x, y] of [
      ['daisy', 0.12, 0.8, 348, 216],
      ['daisy', 0.34, 0.9, 345, 218],
      ['lantern', 0.76, 0.86, 301, 258],
      ['lantern', 1, 0.98, 292, 264],
    ] as const) {
      const result = spin(bed, { bead, pull, x, y });
      expect(result.won).toBe(true);
      if (bed === 'daisy') {
        expect(result.frames.every((f) => near(f, wreath, wreath.r))).toBe(
          true,
        );
      } else {
        expect(result.visits).toHaveLength(2);
        for (const [i, t] of result.visits.entries()) {
          const f = result.frames[t],
            target = lanterns[i];
          expect(f && target && near(f, target, 19)).toBe(true);
        }
      }
    }
  });
  it('retries a short pull without losing the setup, and keeps both actual timed spins in either order', () => {
    for (const first of ['daisy', 'lantern'] as const) {
      let s = play(opening, { type: 'bed', bed: first });
      s = play(s, { type: 'launch' });
      s = play(s, { type: 'advance', by: lastFrame });
      expect(play(s, { type: 'keep' })).toBe(s);
      s = play(s, { type: 'rewrap' });
      const other: Bed = first === 'daisy' ? 'lantern' : 'daisy';
      for (const bed of [first, other]) {
        const cfg = {
          ...initial(bed),
          bead: bed === 'daisy' ? 0.2 : 0.8,
          pull: 0.9,
        };
        s = play(s, { type: 'setup', setup: cfg });
        s = play(s, { type: 'launch' });
        expect(play(s, { type: 'bed', bed: other })).toBe(s);
        s = play(s, { type: 'advance', by: 12 });
        expect(s.frame).toBe(12);
        s = play(s, { type: 'advance', by: lastFrame });
        const original = s.run;
        s = play(s, { type: 'keep' });
        expect(s.earned[bed]).toBe(original);
        expect(s.earned[bed]?.setup).toEqual(cfg);
        expect(line(s.earned[bed]?.frames ?? [])).toBe(
          line(spin(bed, cfg).frames),
        );
      }
      expect(s.phase).toBe('ready');
      s = play(s, { type: 'show' });
      expect(s.order).toEqual([first, other]);
      expect(play(s, { type: 'replay' })).toBe(opening);
    }
  });
});
