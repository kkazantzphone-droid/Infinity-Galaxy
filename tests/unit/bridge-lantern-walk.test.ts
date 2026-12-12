import { describe, it, expect } from 'vitest';
import {
  villages,
  onMap,
  cross,
  position,
  spot,
  follow,
  options,
  type Step,
  type Travel,
} from '../../src/ui/infinity-galaxy/bridge-lantern-walk/walk';
describe('a continuous single strand of bridge lights', () => {
  it('can become stranded with the unused loop still dark and recover by reeling back', () => {
    const v = villages[0],
      route = cross(v, [], 3, 'honey');
    if (!route) throw Error('The pier should be reachable');
    expect(position(v, route)).toBe(3);
    expect(options(v, route)).toEqual([]);
    expect(cross(v, route, 3, 'mint')).toBeNull();
    expect(cross(v, [], 0, 'mint')).toBeNull();
    expect(route.slice(0, -1)).toEqual([]);
  });
  it('stores different viable ordered trails and lamp colours for both villages', () => {
    for (const [v, paths] of [
      [
        villages[0],
        [
          [1, 0, 2, 3],
          [2, 0, 1, 3],
        ],
      ],
      [
        villages[1],
        [
          [0, 1, 3, 4, 5, 2],
          [2, 5, 4, 3, 1, 0],
        ],
      ],
    ] as const) {
      for (const path of paths) {
        let trace: Step[] = [];
        for (const [i, e] of path.entries()) {
          const next = cross(v, trace, e, i % 2 ? 'berry' : 'mint');
          if (!next) throw Error('Expected to cross bridge ' + e);
          trace = next;
        }
        expect(trace.map((s) => s.edge)).toEqual(path);
        expect(trace.map((s) => s.ink)[1]).toBe('berry');
        expect(trace.length).toBe(v.bridges.length);
        expect(options(v, trace)).toEqual([]);
      }
    }
  });
  it('follows the curve from either bank, keeps feet on the boards, and rejects jumps', () => {
    const v = villages[0],
      t: Step[] = [];
    expect(follow(v, t, spot(v, 1, 0.95, 2), null)).toBeNull();
    let g: Travel | null = null;
    for (let i = 0; i <= 20; i++) g = follow(v, t, spot(v, 1, i / 20, 2), g);
    expect(g).toEqual({ edge: 1, t: 1 });
    const bank = onMap(v.islands, 1);
    expect(spot(v, 1, 1, 2)).toEqual({ x: bank.x, y: bank.y });
    expect(follow(v, t, { x: 540, y: 300 }, g)).toEqual(g);
  });
});
