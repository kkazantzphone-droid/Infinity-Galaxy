import { describe, it, expect } from 'vitest';
import {
  advance,
  dropped,
  ground,
  last,
  landing,
  outcome,
  fly,
  start,
  type Meadow,
  type Cloth,
} from '../../src/ui/infinity-galaxy/parcel-parachutes/fall';
function from(x: number, cloth: Cloth, who: Meadow, packedFrames: number) {
  let flight = advance(dropped(x, cloth), who, packedFrames);
  const opened = last(flight).y;
  flight = { ...flight, opened };
  return advance(flight, who, 800);
}
describe('Zoya’s toy parachutes', () => {
  it('starts the canopy at the actual pulled altitude and inflates it gradually', () => {
    const flight = advance(dropped(310, 'coral'), 'daisies', 25),
      f = last(flight);
    expect(f.y).toBeCloseTo(66.56, 0);
    const a = advance({ ...flight, opened: f.y }, 'daisies', 1),
      b = advance(a, 'daisies', 10);
    expect(last(a).fill).toBeGreaterThan(0);
    expect(last(a).fill).toBeLessThan(0.05);
    expect(last(b).fill).toBeGreaterThan(last(a).fill);
    expect(last(b).fill).toBeLessThan(0.4);
  });
  it('uses the same gravity for both parcels and opposes actual air-relative velocity', () => {
    const a = from(310, 'teal', 'daisies', 25),
      b = from(310, 'coral', 'daisies', 25),
      c = from(310, 'teal', 'bluebells', 25);
    expect(last(a).y).toBe(ground);
    expect(last(a).vy).toBeLessThan(last(b).vy);
    expect(last(a).x).toBeGreaterThan(last(b).x + 20);
    expect(last(c).x).toBeLessThan(310 - 90);
    expect(last(c).vy).toBeGreaterThan(last(a).vy);
  });
  it.each(['daisies', 'bluebells'] as const)(
    'accepts multiple real paths and distinguishes drift from a late opening at %s',
    (who) => {
      const a = from(310, 'teal', who, 25),
        b = from(who === 'daisies' ? 370 : 246, 'coral', who, 49);
      for (const flight of [a, b]) {
        expect(outcome(last(flight), who)).toBe('delivered');
        expect(Math.abs(last(flight).x - landing(who).x)).toBeLessThan(30);
      }
      expect(a.opened).not.toBe(b.opened);
      expect(a.frames.length).not.toBe(b.frames.length);
      expect(outcome(last(from(310, 'coral', who, 73)), who)).toBe('drift');
      expect(outcome(last(from(310, 'teal', who, 97)), who)).toBe('moss');
      expect(outcome(last(advance(dropped(310, 'coral'), who, 800)), who)).toBe(
        'moss',
      );
    },
  );
  it('keeps the recorded frame of each parcel during independent picnic replays', () => {
    let s = start();
    for (const who of ['daisies', 'bluebells'] as const) {
      s = fly(s, { type: 'place', x: who === 'daisies' ? 370 : 246 });
      s = fly(s, { type: 'release' });
      s = fly(s, { type: 'step', count: 24 });
      s = fly(s, { type: 'open' });
      s = fly(s, { type: 'step', count: 800 });
      expect(s.result).toBe('delivered');
      s = fly(s, { type: who === 'daisies' ? 'next' : 'show' });
    }
    expect(s.phase).toBe('picnic');
    expect(s.kept.daisies?.start).toBe(370);
    expect(s.kept.bluebells?.start).toBe(246);
    s = fly(s, { type: 'play', who: 'daisies' });
    s = fly(s, { type: 'step', count: 39 });
    s = fly(s, { type: 'play', who: 'bluebells' });
    s = fly(s, { type: 'step', count: 71 });
    expect(s.cursors).toEqual({ daisies: 39, bluebells: 71 });
    expect(fly(s, { type: 'replay' })).toEqual(start());
  });
});
