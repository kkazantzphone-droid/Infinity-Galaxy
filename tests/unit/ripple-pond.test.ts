import { describe, expect, it } from 'vitest';
import {
  aimAt,
  atRadius,
  distance,
  drop,
  frogs,
  opening,
  originalPads,
  ripple,
  waveEnd,
  type Point,
  type Pond,
} from '../../src/ui/infinity-galaxy/ripple-pond/water';
function splash(s: Pond, p: Point) {
  return ripple(ripple(ripple(s, { type: 'aim', p }), { type: 'drop' }), {
    type: 'radius',
    r: waveEnd,
  });
}
describe('Rhea’s spreading circular waves', () => {
  it('only pushes after the front arrives, radially, with a gentler impulse farther away', () => {
    const origin = { x: 304, y: 222 },
      w = drop(originalPads, origin);
    expect(atRadius(w, 44)).toEqual(originalPads);
    const mid = atRadius(w, 61);
    expect(mid.teal.x).toBeCloseTo(260 - 0.5 * 80 * (1 - 44 / 230) ** 1.6);
    expect(mid.gold).toEqual(originalPads.gold);
    const end = atRadius(w, waveEnd);
    expect(end.gold.x).toBeCloseTo(443 + 80 * (1 - 139 / 230) ** 1.6);
    expect(end.teal.y).toBe(222);
    expect(end.gold.y).toBe(222);
  });
  it('clips the drop to open water and stops two drifting pads touching without passing through', () => {
    expect(aimAt({ x: 0, y: 900 })).toEqual({ x: 128, y: 318 });
    const pads = { teal: { x: 240, y: 205 }, gold: { x: 311, y: 205 } },
      w = drop(pads, { x: 220, y: 205 });
    expect(w.contact).toBeLessThan(waveEnd);
    for (let r = 0; r <= waveEnd; r += 2)
      expect(
        distance(atRadius(w, r).teal, atRadius(w, r).gold),
      ).toBeGreaterThanOrEqual(55 - 1e-5);
    expect(
      distance(atRadius(w, waveEnd).teal, atRadius(w, waveEnd).gold),
    ).toBeCloseTo(55, 3);
  });
  it('preserves a bad splash and lets a child counter it to reach either real duet cove', () => {
    for (const pool of ['bells', 'lanterns'] as const) {
      let s = splash(opening, { x: 344, y: 222 });
      expect(s.wider).toBe(true);
      for (const p of [
        { x: 212, y: 222 },
        { x: 488, y: 222 },
        { x: 248, y: pool === 'bells' ? 246 : 198 },
        { x: 440, y: pool === 'bells' ? 258 : 186 },
      ])
        s = splash(s, p);
      expect(s.pool).toBe(pool);
      expect(s.phase).toBe('ready');
      const concert = ripple(s, { type: 'sing' });
      expect(concert.phase).toBe('concert');
      for (const f of frogs) expect(concert.pads[f]).toEqual(s.pads[f]);
      expect(ripple(concert, { type: 'replay' })).toBe(opening);
    }
  });
});
