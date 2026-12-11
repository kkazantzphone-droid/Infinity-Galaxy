import { describe, it, expect } from 'vitest';
import {
  advance,
  allowed,
  contact,
  curvature,
  frameAt,
  fresh,
  gauge,
  gripTravel,
  last,
  nextInk,
  palette,
  pitch,
  reached,
  refit,
  roll,
  type Garden,
  type Side,
} from '../../src/ui/infinity-galaxy/painted-rollers/axle';
describe('Neri’s two rims on one axle', () => {
  it('traces signed, no-slip concentric arcs and retraces them when pulled backwards', () => {
    const p = last(fresh('bell')),
      ds = 115.25,
      q = roll(p, ds),
      d = q.phase - p.phase;
    const gaugeWidth = gauge(p.rig);
    expect(gaugeWidth).toBeCloseTo(Math.hypot(52, 6), 10);
    expect(q.h).toBeCloseTo(((14 - 20) * d) / gaugeWidth, 11);
    const back = roll(q, -ds);
    expect(back.x).toBeCloseTo(p.x, 10);
    expect(back.y).toBeCloseTo(p.y, 10);
    expect(back.phase).toBeCloseTo(0, 10);
    const cx = p.x - Math.sin(p.h) / curvature(p.rig),
      cy = p.y + Math.cos(p.h) / curvature(p.rig);
    for (const s of ['left', 'right'] as Side[]) {
      const c = contact(p, s),
        end = contact(q, s);
      expect(Math.hypot(c.x - cx, c.y - cy) * Math.abs(q.h)).toBeCloseTo(
        p.rig[s].radius * d,
        9,
      );
      expect(Math.hypot(end.x - cx, end.y - cy)).toBeCloseTo(
        Math.hypot(c.x - cx, c.y - cy),
        9,
      );
    }
  });
  it('projects an offset hand grip onto the axle motion, accepts either curving garden and a real straight print', () => {
    for (const kind of ['sun', 'bell'] as Garden[]) {
      const start = fresh(kind),
        p = last(start),
        q = roll(p, 108),
        a = { x: p.x - 4, y: p.y + 12 },
        b = {
          x: q.x - 4 * Math.cos(q.h) - 12 * Math.sin(q.h),
          y: q.y - 4 * Math.sin(q.h) + 12 * Math.cos(q.h),
        };
      expect(gripTravel(p, a, b, 40)).toBeCloseTo(108, 8);
    }
    expect(reached('sun', last(advance(fresh('sun'), 264)))).toBe(0);
    const bell = fresh('bell'),
      r = last(bell).rig;
    const north = advance(bell, 182),
      south = advance(refit(bell, { left: r.right, right: r.left }), 182);
    expect(reached('bell', last(north))).toBe(0);
    expect(reached('bell', last(south))).toBe(1);
    expect(last(north).y + last(south).y).toBeCloseTo(436, 9);
  });
  it('stamps at the specific tooth contacts for each visited axle angle and preserves the original marks after reversing or refitting', () => {
    const start = fresh('bell'),
      partial = advance(start, 101),
      both = advance(partial, -101),
      a = frameAt(start, 0);
    for (const f of both.frames)
      for (const m of f.marks) {
        const pose = roll(a, m.tooth * pitch * 17),
          pt = contact(pose, m.side);
        expect(m.x).toBeCloseTo(pt.x, 8);
        expect(m.y).toBeCloseTo(pt.y, 8);
        expect(m.ink).toBe(a.rig[m.side].ink);
      }
    expect(last(both).x).toBeCloseTo(a.x, 9);
    expect(both.frames.length).toBeGreaterThan(partial.frames.length);
    const altered = refit(partial, {
      left: { radius: 20, ink: 'flower' },
      right: a.rig.right,
    });
    expect(altered.frames.slice(0, -1)).toEqual(partial.frames);
    expect(nextInk(a.rig, 'left')).not.toBe(a.rig.right.ink);
    expect(palette.flower).not.toBe(palette.leaf);
  });
  it('stops the real tyres at the paper edge and can back out without losing the print', () => {
    const edge = advance(fresh('sun'), 615);
    expect(edge.edge).toBe(true);
    expect(allowed(last(edge))).toBe(true);
    expect(allowed(roll(last(edge), 0.01))).toBe(false);
    const previous = last(edge);
    const back = advance(edge, -24);
    expect(last(back).x).toBeCloseTo(previous.x - 24);
    expect(back.edge).toBe(false);
  });
});
