import { describe, expect, it } from 'vitest';
import {
  advance,
  at,
  blank,
  edges,
  ends,
  feast,
  length,
  nodes,
  opening,
  paint,
  path,
  position,
  sense,
  start,
  stroke,
  type Crumb,
  type Edge,
  type Garden,
} from '../../src/ui/infinity-galaxy/crumb-trail/trail';
function visit(s: Garden) {
  let next = start(s);
  for (let n = 0; next.trip && n < 1000; n++) next = advance(next, 3.8);
  return next;
}
function mark(s: Garden, es: Edge[], tool: 'mint' | 'dew' = 'mint') {
  return { ...s, scent: es.reduce((m, e) => stroke(m, e, tool), s.scent) };
}
describe('Mina’s scented paths', () => {
  it('changes only the rubbed area, by distance, in either direction and within the garden', () => {
    const old = blank(),
      a = at('oat', 0.74),
      b = at('oat', 0.94),
      short = paint(old, a, at('oat', 0.82), 'mint'),
      long = paint(old, a, b, 'mint');
    expect(long.oat[4]).toBeGreaterThan(short.oat[4] ?? 0);
    expect(sense(long, 'oat')).toBe(sense(old, 'oat'));
    expect(long.berry).toBe(old.berry);
    expect(paint(old, { x: 20, y: 20 }, { x: 30, y: 20 }, 'mint')).toBe(old);
    const reverse = paint(old, b, a, 'mint');
    expect(reverse.oat[4]).toBeCloseTo(long.oat[4] ?? 0);
    const wiped = paint(long, a, b, 'dew');
    expect(wiped.oat[4]).toBeLessThan(old.oat[4] ?? 0);
  });
  it('a first unmarked ant explores the dry leaf and walks home empty', () => {
    const old = opening(),
      n = visit(old);
    expect(n.last?.route).toEqual(['home', 'south', 'south-leaf']);
    expect(n.last?.end).toBe('leaf');
    expect(n.visits).toHaveLength(0);
    expect(sense(n.scent, 'south-leaf')).toBeLessThan(
      sense(old.scent, 'south-leaf'),
    );
  });
  it('reads the proximal scent at each junction, not a preselected destination', () => {
    const s = mark(opening(), ['north', 'north-meeting', 'berry']),
      walking = advance(start(s), length('home') + 8);
    expect(walking.trip?.route).toEqual(['home', 'north']);
    let altered = mark(walking, ['berry'], 'dew');
    altered = mark(altered, ['oat']);
    const n = advance(altered, 2000);
    expect(n.last?.end).toBe('oat');
    expect(n.last?.choices.map((c) => c.at)).toEqual([
      'gate',
      'north',
      'meeting',
    ]);
    for (const c of n.last?.choices ?? [])
      expect(c.alternatives.find((a) => a.edge === c.edge)?.strength).toBe(
        Math.max(...c.alternatives.map((a) => a.strength)),
      );
  });
  it('strengthens only a successful return and carries the crumb on the same real segments', () => {
    const draft = mark(opening(), ['north', 'north-meeting', 'berry']);
    let s = start(draft),
      seen = false;
    const out = path(['home', 'north', 'north-meeting', 'berry']);
    while (s.trip) {
      const t = s.trip,
        edge = t.route[t.index] ?? 'home',
        p = position(t);
      expect(p.x).toBeCloseTo(at(edge, t.t).x);
      expect(p.y).toBeCloseTo(at(edge, t.t).y);
      if (t.cargo) {
        expect(t.back).toBe(true);
        expect(t.cargo).toBe('berry');
        seen = true;
      }
      s = advance(s, 13);
    }
    expect(seen).toBe(true);
    expect(s.visits).toHaveLength(1);
    expect(path(s.visits[0]?.route ?? [])).toBe(out);
    expect(s.scent.berry[2]).toBeGreaterThan(draft.scent.berry[2] ?? 0);
    expect(s.scent.oat[2]).toBeLessThan(draft.scent.oat[2] ?? 0);
    expect(visit(s).visits).toHaveLength(1);
  });
  it.each([
    ['north', 'berry', 'south', 'oat'],
    ['south', 'oat', 'north', 'berry'],
    ['north', 'oat', 'south', 'berry'],
    ['south', 'berry', 'north', 'oat'],
  ] as const)(
    'both personally brushed corridors lead to either crumb, and replay preserves each measured route',
    (lane, food, nextLane, other) => {
      const route = (branch: 'north' | 'south', f: Crumb): Edge[] => [
        branch,
        branch === 'north' ? 'north-meeting' : 'south-meeting',
        f,
      ];
      const first = visit(mark(opening(), route(lane, food))),
        second = visit(
          mark(mark(first, [lane, food], 'dew'), route(nextLane, other)),
        ),
        pic = feast(second);
      expect(pic.picnic).toBe(true);
      expect(pic.visits.map((v) => v.food)).toEqual([food, other]);
      for (const v of pic.visits) {
        const playing = start(pic, v.food);
        expect(playing.trip?.route).toEqual(v.route);
        const done = advance(playing, 5000);
        expect(done.scent).toBe(pic.scent);
        expect(done.visits).toBe(pic.visits);
        const e = v.route.at(-1) ?? 'home';
        expect(at(e, 1)).toEqual(nodes[ends[e][1]]);
      }
      expect(edges.length).toBe(9);
    },
  );
});
