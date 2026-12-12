import { describe, expect, it } from 'vitest';
import {
  clamps,
  cycle,
  hasBend,
  longLength,
  opening,
  position,
  shortLength,
  suspension,
  swing,
  trail,
  type Action,
  type State,
} from '../../src/ui/infinity-galaxy/sand-pendulum/oscillator';
const play = (s: State, ...steps: Action[]) => steps.reduce(swing, s);
describe('Tavi’s sand pendulum', () => {
  it('keeps both support ropes and the lower cord taut across the three length ratios', () => {
    for (const clamp of clamps) {
      const setup = {
          ...opening,
          clamp,
          pull: { x: 75, y: -57 },
          nudge: 'left' as const,
        },
        short = shortLength(clamp),
        last = cycle(clamp);
      for (let i = 0; i <= last; i += 3) {
        const { eye3, knot3 } = suspension(setup, i);
        expect(
          Math.hypot(eye3.x, eye3.y - knot3.y, eye3.z - knot3.z),
        ).toBeCloseTo(short, 8);
        for (const pin of [-72, 72])
          expect(Math.hypot(knot3.x - pin, knot3.y, knot3.z)).toBeCloseTo(
            Math.hypot(longLength - short, 72),
            8,
          );
      }
      expect(position(setup, 0).x).toBe(75);
      expect(position(setup, last).x).toBeCloseTo(75, 8);
      expect(position(setup, last).y).toBeCloseTo(-57, 8);
      const q = clamp === 'braid' ? 2 : 1,
        physicalQuarter = last / (4 * q),
        ratio = Math.sqrt(longLength / short);
      expect(position(setup, physicalQuarter).x).toBeCloseTo(
        75 * Math.cos((Math.PI * ratio) / 2) -
          54 * Math.sin((Math.PI * ratio) / 2),
        8,
      );
      expect(position(setup, physicalQuarter).y).toBeCloseTo(0, 8);
    }
  });
  it('drops sand only across intervals when the spout is open, pausing and resuming without an extra chord', () => {
    let s = play(
      opening,
      { type: 'release' },
      { type: 'advance', by: 70 },
      { type: 'spout' },
      { type: 'advance', by: 40 },
      { type: 'catch' },
    );
    expect(s.tick).toBe(110);
    expect(s.runs).toEqual([[0, 70]]);
    expect(swing(s, { type: 'advance', by: 12 })).toBe(s);
    s = play(
      s,
      { type: 'spout' },
      { type: 'release' },
      { type: 'advance', by: 130 },
    );
    expect(s.runs).toEqual([
      [0, 70],
      [110, 240],
    ]);
    const d = trail(s);
    expect(d.split('M')).toHaveLength(3);
    expect(d.match(/L/g)).toHaveLength(200);
    s = swing(s, { type: 'keep' });
    expect(s.tiles).toHaveLength(1);
    const kept = s.tiles[0];
    if (!kept) throw new Error('Missing earned tile');
    expect(trail(kept)).toBe(d);
  });
  it('recovers from a dry or straight swing and keeps two distinct personal traces for the walk', () => {
    let s = play(
      opening,
      { type: 'spout' },
      { type: 'release' },
      { type: 'advance', by: 500 },
      { type: 'keep' },
    );
    expect(s.result).toBe('dry');
    expect(s.tiles).toHaveLength(0);
    s = play(
      s,
      { type: 'spout' },
      { type: 'reset' },
      { type: 'nudge', id: 'still' },
      { type: 'clamp', id: 'loop' },
      { type: 'release' },
      { type: 'advance', by: 240 },
      { type: 'keep' },
    );
    expect(s.result).toBe('straight');
    expect(hasBend(s)).toBe(false);
    s = play(
      s,
      { type: 'reset' },
      { type: 'clamp', id: 'braid' },
      { type: 'nudge', id: 'left' },
      { type: 'release' },
      { type: 'advance', by: 480 },
      { type: 'keep' },
    );
    expect(s.tiles[0]?.clamp).toBe('braid');
    s = play(
      s,
      { type: 'clamp', id: 'braid' },
      { type: 'release' },
      { type: 'advance', by: 480 },
      { type: 'keep' },
    );
    expect(s.result).toBe('different');
    s = play(
      s,
      { type: 'reset' },
      { type: 'clamp', id: 'bow' },
      { type: 'release' },
      { type: 'advance', by: 240 },
      { type: 'keep' },
    );
    expect(s.phase).toBe('ready');
    const final = swing(s, { type: 'walk' });
    expect(final.tiles.map((t) => t.clamp)).toEqual(['braid', 'bow']);
    expect(final.tiles.map(trail)).toEqual(s.tiles.map(trail));
    expect(swing(final, { type: 'replay' })).toBe(opening);
  });
});
