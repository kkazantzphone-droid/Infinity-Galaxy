import { describe, expect, it } from 'vitest';
import {
  checkpointDifficulty,
  decodeCheckpoint,
  encodeCheckpoint,
} from '../../src/domain/infinity-galaxy/checkpoint';
import { difficulties } from '../../src/domain/infinity-galaxy/expedition';
import {
  beginGullCrossing,
  dockAtIsland,
  moveOnGullChart,
  type GullCrossingState,
  type GullDirection,
} from '../../src/domain/infinity-galaxy/gull-crossing';

const directions = ['north', 'south', 'east', 'west'] as const;

function sail(state: GullCrossingState, ...steps: GullDirection[]) {
  return steps.reduce(moveOnGullChart, state);
}

describe('Follow the gulls', () => {
  it('lets the scout recover from a wrong turn and credits each buoy in order', () => {
    const start = beginGullCrossing('navigator', 1);
    expect(start.position).toBe(6);
    expect(moveOnGullChart(start, 'west')).toBe(start);
    expect(moveOnGullChart(start, 'south')).toBe(start);
    const secondTooSoon = sail(start, 'east', 'north');
    expect(secondTooSoon).toMatchObject({ position: 4, buoys: 0 });
    const islandTooSoon = sail(secondTooSoon, 'east', 'north');
    expect(islandTooSoon.position).toBe(2);
    expect(moveOnGullChart(islandTooSoon, 'east')).toBe(islandTooSoon);
    expect(moveOnGullChart(islandTooSoon, 'north')).toBe(islandTooSoon);
    expect(dockAtIsland(islandTooSoon)).toBe(islandTooSoon);

    const first = sail(islandTooSoon, 'west', 'west', 'south');
    expect(first).toMatchObject({ position: 3, buoys: 1 });
    expect(sail(first, 'south', 'north')).toEqual(first);
    const second = sail(first, 'east');
    expect(second).toMatchObject({ position: 4, buoys: 2 });
    expect(dockAtIsland(second)).toBe(second);
    const light = sail(second, 'north', 'east');
    expect(light).toMatchObject({ position: 2, buoys: 2, landed: false });
    const landed = dockAtIsland(light);
    expect(landed.landed).toBe(true);
    expect(dockAtIsland(landed)).toBe(landed);
    expect(moveOnGullChart(landed, 'west')).toBe(landed);
  });

  it('accepts precisely the positions obtainable by sailing or docking, on every originating chart', () => {
    for (const [tier, difficulty] of difficulties.entries()) {
      for (const chart of [0, 1, 2]) {
        const start = beginGullCrossing(difficulty, chart);
        const queue = [start];
        const codes = new Set<string>();
        for (const state of queue) {
          const checkpoint = { kind: 'gulls', gulls: state } as const;
          const code = encodeCheckpoint(checkpoint);
          if (codes.has(code)) continue;
          codes.add(code);
          expect(checkpointDifficulty(checkpoint)).toBe(difficulty);
          expect(decodeCheckpoint(code)).toEqual(checkpoint);
          queue.push(
            ...directions.map((direction) => moveOnGullChart(state, direction)),
            dockAtIsland(state),
          );
        }
        expect(codes.size).toBe(26);
        for (let position = 0; position < 9; position++) {
          for (const buoys of [0, 1, 2]) {
            for (const landed of [0, 1]) {
              const code = `IG4-I-${tier}-${chart}-${position}-${buoys}-${landed}`;
              expect(Boolean(decodeCheckpoint(code))).toBe(codes.has(code));
            }
          }
        }
      }
    }
  });

  it('rejects malformed, noncanonical and impossible checkpoints', () => {
    const start = beginGullCrossing('explorer', 0);
    expect(encodeCheckpoint({ kind: 'gulls', gulls: start })).toBe(
      'IG4-I-0-0-6-0-0',
    );
    for (const code of [
      'IG4-I-0-0-6-0-0\n',
      'IG4-I-0-0-06-0-0',
      'IG4-I-0-3-6-0-0',
      'IG4-I-0-0-9-0-0',
      'ig4-i-0-0-6-0-0',
      'IG4-I-0-0-6-0-2',
      'IG4-I-0-0-3-0-0',
      'IG4-I-0-0-4-1-0',
      'IG4-I-0-0-2-1-1',
    ])
      expect(decodeCheckpoint(code)).toBeNull();
    for (const gulls of [
      { ...start, position: -0 },
      { ...start, position: 0.5 },
      { ...start, buoys: -0 as const },
      { ...start, landed: true },
      { ...start, extra: true },
    ])
      expect(() => encodeCheckpoint({ kind: 'gulls', gulls })).toThrow(
        'invalid_checkpoint',
      );
  });
});
