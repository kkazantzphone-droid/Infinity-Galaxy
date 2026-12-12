import { describe, expect, it } from 'vitest';
import {
  carry,
  centre,
  close,
  clothAt,
  full,
  hanging,
  make,
  materialCentre,
  openEnough,
  pins,
  rad,
  rope,
  sag,
  spread,
  tail,
  test as release,
  type Job,
} from '../../src/ui/infinity-galaxy/clothesline-parade/peg';
function fasten(j: Job, i: number, x: number, y = 150) {
  return close(carry(spread(j, i), i, x, y), i);
}
describe('Brina’s spring clothespegs', () => {
  it('the same rigid timber rotates about the coil while the real handles approach and tips separate', () => {
    const j = make('fox'),
      start = tail(j.tools[0]),
      end = tail(spread(j, 0).tools[0]);
    expect(end.x).toBeLessThan(start.x - 24);
    for (const a of [0, 5, 14, full]) {
      const t = spread(j, 0, a).tools[0],
        p = tail(t),
        z = (p.x - t.x) / 0.88,
        dy = p.y - t.y + 0.28 * z;
      expect(Math.hypot(z, dy)).toBeCloseTo(Math.hypot(38, 53), 8);
      expect(openEnough(a, 8.5)).toBe(a >= 14);
    }
  });
  it('a shut or partly open mouth stops at actual circular first touch', () => {
    for (const a of [0, 3, 7]) {
      const j = carry(spread(make('fox'), 0, a), 0, 330, 155),
        t = j.tools[0],
        q = rad(a);
      const z = 0.8 * Math.cos(q) + 48 * Math.sin(q),
        dy = 48 * Math.cos(q) - 0.8 * Math.sin(q);
      expect(Math.hypot(z, rope - t.y - dy)).toBeCloseTo(8.5, 8);
      expect(close(j, 0).tools[0].state).toBe('free');
    }
  });
  it('spring release bears tangentially on the bare rope or the thicker fold', () => {
    for (const [x, r, what] of [
      [505, 5.2, 'line'],
      [333, 8.5, 'cloth'],
    ] as const) {
      const j = fasten(make('fox'), 0, x, 148),
        t = j.tools[0],
        d = rope - t.y,
        a = rad(t.angle);
      expect(t.state).toBe(what);
      expect(0.8 + d * Math.sin(a)).toBeCloseTo(r, 10);
      const z = r * Math.cos(a),
        y = d - r * Math.sin(a);
      expect(z * Math.cos(a) - y * Math.sin(a)).toBeCloseTo(0.8, 8);
      expect(z * Math.sin(a) + y * Math.cos(a)).toBeGreaterThan(28);
      expect(carry(j, 0, 500, 91)).toEqual(j);
    }
  });
  it('bare rope cannot support the cloth; a fresh lift of its real hem recovers', () => {
    const bare = fasten(make('bird'), 0, 510),
      drop = release(bare);
    expect(drop.mode).toBe('fall');
    expect(clothAt(drop, 350)).toBe(false);
    const rec = release(fasten({ ...drop, mode: 'rack' }, 0, 318));
    expect(rec.mode).toBe('hang');
    expect(pins(rec)).toEqual([318]);
  });
  it('places each painted garment’s measured mass below the one material point that is clamped', () => {
    for (const k of ['fox', 'bird'] as const)
      for (const x of [314, 420]) {
        const f = release(fasten(make(k), 0, x)),
          h = hanging(f),
          c = materialCentre(k);
        expect(h.place(x - centre, 0)).toEqual({ x, y: rope });
        expect(h.com.x).toBeCloseTo(x, 10);
        expect(h.com.y - rope).toBeCloseTo(
          Math.hypot(centre + c.x - x, c.y),
          10,
        );
        expect(Math.sign(h.angle)).toBe(Math.sign(centre + c.x - x));
      }
  });
  it('two separate grips preserve their captured hem positions and a free middle sags', () => {
    const j = release(fasten(fasten(make('fox'), 0, 317), 1, 421));
    expect(pins(j)).toEqual([317, 421]);
    expect(hanging(j).angle).toBe(0);
    expect(sag(j, 317 - centre)).toBe(0);
    expect(sag(j, 421 - centre)).toBe(0);
    expect(sag(j, 369 - centre)).toBeGreaterThan(8);
    expect(pins(fasten(fasten(make('fox'), 0, 317), 1, 321))).toEqual([317]);
    const open = spread(j, 0);
    expect(hanging(open).com.x).toBeCloseTo(421, 10);
    expect(spread(open, 1).mode).toBe('fall');
  });
});
