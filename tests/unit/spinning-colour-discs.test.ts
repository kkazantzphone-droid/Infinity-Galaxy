import { describe, expect, it } from 'vitest';
import {
  adjust,
  drive,
  elapsed,
  exposed,
  film,
  fixed,
  make,
  matching,
  mixPaint,
  paint,
  poles,
  rays,
  reflectance,
  seam,
  stock,
  target,
  turn,
} from '../../src/ui/infinity-galaxy/spinning-colour-discs/optics';
describe('interleaved rotating paper colours', () => {
  it('leaves the handle where the hand released it while the spindle coasts, so a small turn can be followed by another', () => {
    const weak = drive(make('fox'), 0.6),
      waiting = elapsed(weak, 0.5),
      again = drive(waiting, 0.85);
    expect(weak.sample).toBeNull();
    expect(waiting.handle).toBe(weak.handle);
    expect(waiting.shaft).toBeGreaterThan(weak.shaft + 0.8);
    expect(again.handle - weak.handle).toBeCloseTo(0.85);
    expect(again.shaft - waiting.shaft).toBeCloseTo(0.85);
    expect(again.sample?.omega).toBeGreaterThan(5);
    expect(drive(again, -0.85).handle).toBeCloseTo(weak.handle);
  });
  it('exposes complementary arcs, with the printed ray areas clipped at both physical slits', () => {
    for (const f of [0.06, 0.12, 0.233, 0.416, 0.74, 0.939])
      for (const side of ['bright', 'dark'] as const) {
        const all = rays(side),
          start = side === 'bright' ? 1 - f : f;
        expect(all.reduce((s, [a, b]) => s + b - a, 0)).toBeCloseTo(0.16, 12);
        const samples = 16000,
          seen =
            Array.from(
              { length: samples },
              (_, i) => (i + 0.5) / samples,
            ).filter((x) => x >= start && all.some(([a, b]) => x >= a && x < b))
              .length / samples;
        expect(exposed(side, f)).toBeCloseTo(seen, 3);
      }
    const rest = adjust(make('fox'), 0.65),
      moved = drive(rest, -1.7);
    expect((seam(moved) - fixed(moved)) / turn).toBeCloseTo(0.65, 12);
    expect(fixed(moved) - fixed(rest)).toBeCloseTo(-1.7, 12);
  });
  it('mixes painted radiant intensities before encoding a display colour', () => {
    const linear = (v: number) =>
      v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const display = (v: number) =>
      Math.round(
        255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055),
      );
    for (const d of ['fox', 'moth'] as const)
      for (const f of [0.17, 0.25, 0.65, 0.76])
        for (const pair of [0, 1] as const) {
          const c = mixPaint(d, pair, f);
          for (const index of [1, 3, 5]) {
            const sample = (hex: string) =>
              linear(parseInt(hex.slice(index, index + 2), 16) / 255);
            let total = 0;
            for (let i = 0; i < 8000; i++) {
              const t = (i + 0.5) / 8000,
                side = t < f ? 'bright' : 'dark',
                local = side === 'bright' ? (t - f + 1) % 1 : t,
                variation = rays(side).some(
                  ([a, b]) => local >= a && local < b,
                ),
                inks = stock(pair, side);
              total += sample(paint(d, variation ? inks.accent : inks.base));
            }
            expect(
              Math.abs(
                parseInt(c.slice(index, index + 2), 16) - display(total / 8000),
              ),
            ).toBeLessThanOrEqual(1);
          }
        }
    expect(paint('fox', 0)).toBe(poles.fox[0]);
    expect(paint('moth', 1)).toBe(poles.moth[1]);
  });
  it('keeps only a sufficiently spun sample, admits both original pairs, and clears stale comparisons on an edit', () => {
    for (const [d, p, f] of [
      ['fox', 0, 0.65],
      ['fox', 1, 0.74],
      ['moth', 0, 0.23],
      ['moth', 1, 0.17],
    ] as const) {
      const g = adjust({ ...make(d), pair: p }, f);
      expect(matching(g)).toBe(false);
      expect(drive(g, 0.3).sample).toBeNull();
      const qs = drive(g, -1.6);
      expect(matching(qs)).toBe(true);
      expect(Math.abs(reflectance(p, f) - target(d))).toBeLessThan(0.046);
      expect(elapsed(qs, 60).sample).toEqual(qs.sample);
      expect(adjust(qs, 0.91).sample).toBeNull();
    }
  });
  it('coasts in either direction with finite continuous angular travel and suppresses rapid sector flicker', () => {
    for (const s of [-1, 1]) {
      const g = drive(make('fox'), s * 1.6),
        a = elapsed(g, 0.2),
        b = elapsed(elapsed(g, 0.08), 0.12);
      expect(a.shaft).toBeCloseTo(b.shaft, 12);
      expect(a.omega).toBeCloseTo(b.omega, 12);
      expect(g.shaft * s).toBeLessThan(a.shaft * s);
      expect(elapsed(g, -0.1)).toEqual(g);
      expect(elapsed(g, 100).omega).toBe(0);
      expect(film(g.omega)).toBe(1);
      expect(film(0.2 * s)).toBe(0);
    }
  });
});
