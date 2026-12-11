import { describe, it, expect } from 'vitest';
import {
  strip,
  type Card,
  type Pad,
  type Strip,
} from '../../src/ui/infinity-galaxy/glowing-postcards/foil';
import { circuit } from '../../src/ui/infinity-galaxy/glowing-postcards/circuit';
import {
  desk,
  initial,
} from '../../src/ui/infinity-galaxy/glowing-postcards/workshop';
function link(c: Card, from: Pad, to: Pad): Strip {
  const piece = strip(c, from, to);
  if (!piece) throw new Error('Unreachable pads');
  return piece;
}
describe('Kiko’s copper ribbons', () => {
  it('changes the actual resistance with path length and parallel branches', () => {
    const make = (from: Pad, to: Pad) => link('fireflies', from, to);
    const a = [
      make('seed', 'leaf'),
      make('leaf', 'moon'),
      make('moon', 'lamp'),
    ];
    expect(circuit('fireflies', a.slice(0, 2)).connected).toBe(false);
    const top = circuit('fireflies', a);
    expect(top.connected).toBe(true);
    expect(1 / top.conductance).toBeCloseTo(
      a.reduce((sum, s) => sum + 0.025 * s.length, 0),
      4,
    );
    const b = [
      make('seed', 'bell'),
      make('bell', 'acorn'),
      make('acorn', 'lamp'),
    ];
    expect(circuit('fireflies', [...a, ...b]).conductance).toBeCloseTo(
      top.conductance + circuit('fireflies', b).conductance,
      4,
    );
    const bent = strip('fireflies', 'leaf', 'moon', [
      { x: 251, y: 93 },
      { x: 293, y: 103 },
    ]);
    if (!bent) throw new Error('Expected curved ribbon');
    expect(
      circuit(
        'fireflies',
        [a[0], bent, a[2]].filter((s): s is Strip => !!s),
      ).glow,
    ).toBeLessThan(top.glow);
    expect(strip('fireflies', 'seed', 'lamp')).toBe(null);
  });
  it('conducts where two real pieces physically cross even when their ends are on different pads', () => {
    const a: Strip = {
      from: 'seed',
      to: 'leaf',
      length: 0,
      points: [
        { x: 86, y: 189 },
        { x: 255, y: 176 },
        { x: 206, y: 121 },
      ],
    };
    const b: Strip = {
      from: 'bell',
      to: 'lamp',
      length: 0,
      points: [
        { x: 202, y: 246 },
        { x: 240, y: 147 },
        { x: 449, y: 181 },
      ],
    };
    for (const s of [a, b])
      s.length = s.points.slice(1).reduce((n, p, i) => {
        const prev = s.points[i];
        return n + (prev ? Math.hypot(p.x - prev.x, p.y - prev.y) : 0);
      }, 0);
    expect(circuit('fireflies', [a]).connected).toBe(false);
    expect(circuit('fireflies', [b]).connected).toBe(false);
    expect(circuit('fireflies', [a, b]).connected).toBe(true);
  });
  it('requires contact at the flap and a forward lamp and keeps each card’s individual copper', () => {
    let s = initial();
    s = desk(s, { type: 'flap', closed: true });
    expect(s.note).toBe('gap');
    for (const [which, sequence] of [
      ['fireflies', ['seed', 'leaf', 'moon', 'lamp']],
      ['den', ['seed', 'bell', 'acorn', 'lamp']],
    ] as const) {
      for (const pad of sequence) s = desk(s, { type: 'pad', pad });
      expect(s.closed).toBe(false);
      s = desk(s, { type: 'flap', closed: true });
      if (which === 'den') {
        expect(s.note).toBe('backwards');
        s = desk(s, { type: 'flip' });
        s = desk(s, { type: 'flap', closed: true });
      }
      expect(s.note).toBe('lit');
      s = desk(s, { type: 'flap', closed: false });
      expect(s.earned).toBe(true);
      expect(s.closed).toBe(false);
      s = desk(s, { type: 'keep' });
    }
    expect(s.stage).toBe('shop');
    expect(s.prints.fireflies?.strips[0]?.to).toBe('leaf');
    expect(s.prints.den?.strips[0]?.to).toBe('bell');
    s = desk(s, { type: 'window', card: 'den', closed: true });
    expect(s.windows).toEqual({ fireflies: false, den: true });
    expect(desk(s, { type: 'replay' })).toEqual(initial());
  });
});
