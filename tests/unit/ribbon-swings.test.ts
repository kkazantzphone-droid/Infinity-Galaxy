import { describe, expect, it } from 'vitest';
import {
  at,
  blank,
  cross,
  ends,
  fan,
  landed,
  loose,
  maximum,
  order,
  patterns,
  ready,
  rowHeight,
  slots,
  swingAngle,
  target,
  undo,
  type Side,
} from '../../src/ui/infinity-galaxy/ribbon-swings/braid';
describe('Cora’s three loose ribbons', () => {
  it('permutes the three real ends and paints the lifted strand above the displaced middle', () => {
    for (const side of ['left', 'right'] as const) {
      const b = blank(),
        after = cross(b, side),
        row = after.rows[0];
      expect(row).toBeDefined();
      if (!row) throw Error('missing crossing');
      const from = side === 'left' ? 0 : 2,
        other = 2 - from;
      expect(row.bands.map((v) => v.role)).toEqual([
        'outside',
        'under',
        'over',
      ]);
      expect(row.bands.map((v) => v.colour)).toEqual([
        b.start[other],
        b.start[1],
        b.start[from],
      ]);
      const [stationary, under, over] = row.bands;
      if (!stationary || !under || !over) throw Error('missing ribbon');
      expect(at(over.curve, 0.5)).toEqual(at(under.curve, 0.5));
      expect(over.curve.d.x).toBe(0);
      expect(under.curve.d.x).toBe(slots[from]);
      expect(stationary.curve.d.x).toBe(slots[other]);
      expect(order(after)[1]).toBe(b.start[from]);
      expect(order(b)).toEqual(b.start);
    }
  });
  it('matches every adjoining physical ribbon endpoint across six layers with either hand leading', () => {
    for (const first of ['left', 'right'] as const) {
      let b = blank(3);
      for (let i = 0; i < maximum; i++) {
        const prev = b.rows.at(-1),
          side = i % 2 ? (first === 'left' ? 'right' : 'left') : first;
        b = cross(b, side);
        const row = b.rows.at(-1);
        for (const band of row?.bands ?? []) {
          expect(band.curve.a.y).toBe(i * rowHeight);
          expect(band.curve.d.y).toBe((i + 1) * rowHeight);
          if (prev)
            expect(band.curve.a).toEqual(
              prev.bands.find((v) => v.colour === band.colour)?.curve.d,
            );
        }
      }
      expect(ready(b)).toBe(true);
      expect(cross(b, 'left')).toBe(b);
    }
  });
  it('carries the grabbed tip at its real position and moves the previous middle strand progressively aside', () => {
    for (const side of ['left', 'right'] as const) {
      const b = cross(blank(), 'right'),
        from = side === 'left' ? 0 : 2,
        p = { x: ends[from].x / 2, y: 210 },
        spread = fan(b, { side, point: p });
      expect(spread.partial).not.toBeNull();
      expect(spread.bands.at(-1)?.curve.d).toEqual(p);
      const under = spread.bands.find((v) => v.role === 'under');
      expect(under?.curve.d.x).toBe(ends[from].x / 2);
      expect(under?.curve.a.y).toBe(rowHeight * 1.5);
      expect(
        fan(b, null).bands.find((v) => v.colour === order(b)[1])?.curve.d,
      ).toEqual(ends[1]);
    }
  });
  it('requires both raising and carrying across before a real crossing is placed', () => {
    for (const side of ['left', 'right'] as const) {
      const p = target(side);
      expect(landed(side, p)).toBe(true);
      expect(landed(side, { ...p, y: 254 })).toBe(false);
      expect(landed(side, { ...p, x: side === 'left' ? -64 : 64 })).toBe(false);
      expect(landed(side, { ...p, x: side === 'left' ? 120 : -120 })).toBe(
        false,
      );
    }
  });
  it('keeps a repeated pair visible until undone and preserves the earlier layers', () => {
    let b = blank();
    const sides: Side[] = ['left', 'right', 'left'];
    for (const side of sides) b = cross(b, side);
    const twist = cross(b, 'left');
    expect(order(twist)).toEqual(order(undo(b)));
    expect(loose(twist)).toBe(true);
    expect(ready(twist)).toBe(false);
    expect(undo(twist)).toEqual(b);
    expect(ready(cross(undo(twist), 'right'))).toBe(true);
  });
  it('permits six personal ribbon arrangements, two first hands and several valid lengths', () => {
    expect(new Set(patterns.map((p) => p.join())).size).toBe(6);
    for (let i = 0; i < patterns.length; i++) {
      let b = blank(i);
      expect(b.start).toEqual(patterns[i]);
      for (let k = 0; k < 6; k++) {
        b = cross(b, k % 2 ? 'left' : 'right');
        expect(ready(b)).toBe(k >= 3);
      }
    }
  });
  it('turns the retained seat and braid together from a resting pivot through both sides and back', () => {
    expect(swingAngle(0)).toBe(0);
    expect(swingAngle(0.25)).toBeGreaterThan(10);
    expect(swingAngle(0.75)).toBeLessThan(-10);
    expect(swingAngle(1)).toBeCloseTo(0);
  });
});
