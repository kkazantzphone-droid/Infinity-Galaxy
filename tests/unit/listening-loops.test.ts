import { describe, expect, it } from 'vitest';
import {
  amplitude,
  combined,
  fixed,
  join,
  length,
  listen,
  pressure,
  route,
  split,
  wavelengths,
} from '../../src/ui/infinity-galaxy/listening-loops/waves';
describe('a note taking two actual parallel glass paths', () => {
  it('lengthens two limbs by the handle displacement and preserves both endpoints', () => {
    for (const r of [293, 317, 340, 399, 415]) {
      expect(length(r + 7) - length(r)).toBeCloseTo(14);
      for (const side of ['fixed', 'slide'] as const) {
        const l = length(side === 'fixed' ? fixed : r),
          a = route(side, r, 0),
          b = route(side, r, l);
        expect([a.x, a.y]).toEqual([split.x, split.y]);
        expect(b.x).toBeCloseTo(join.x);
        expect(b.y).toBeCloseTo(join.y);
        let sum = 0,
          last = a;
        for (let i = 1; i <= 2000; i++) {
          const p = route(side, r, (l * i) / 2000);
          sum += Math.hypot(p.x - last.x, p.y - last.y);
          last = p;
        }
        expect(sum).toBeCloseTo(l, 2);
      }
    }
  });
  it('waits for the wave to arrive before an outlet moves', () => {
    expect(pressure(0, 390, 1)).toBe(0);
    expect(combined(0, 362, 0.8)).toBe(0);
    expect(Math.abs(pressure(0, 0, 0.21))).toBeGreaterThan(0.1);
  });
  for (const s of [0, 1] as const) {
    it('derives amplitude from the independently delayed waves on ' + s, () => {
      for (let r = 293; r <= 415; r += 3) {
        const n = listen(s, r);
        expect(n.volume).toBeCloseTo(amplitude(s, r), 11);
        expect(n.samples).toHaveLength(48);
        expect(n.left).toBeCloseTo(length(fixed));
        expect(n.right).toBeCloseTo(length(r));
      }
    });
    it(
      'gives full voice at whole wavelengths and a quiet plume half a wavelength away ' +
        s,
      () => {
        const half = wavelengths[s] / 2;
        for (const x of [362 - half, 362, 362 + half])
          expect(listen(s, x).volume).toBeCloseTo(1);
        for (const x of [362 - half / 2, 362 + half / 2])
          expect(listen(s, x).volume).toBeCloseTo(0);
      },
    );
  }
  it('has two different retained registers for each real friend', () => {
    for (const [a, b] of [
      [listen(0, 317), listen(0, 407)],
      [listen(1, 344), listen(1, 380)],
    ] as const) {
      expect(a.ready && b.ready).toBe(true);
      expect(a.right).not.toBe(b.right);
    }
    expect(listen(0, 340).ready).toBe(false);
    expect(listen(1, 362).ready).toBe(false);
  });
});
