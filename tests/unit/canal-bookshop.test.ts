import { describe, expect, it } from 'vitest';
import {
  boatWaterLevel,
  opening,
  workLock,
} from '../../src/ui/infinity-galaxy/canal-bookshop/lock';
import type { LockState } from '../../src/ui/infinity-galaxy/canal-bookshop/lock';

describe('the floating bookshop canal lock', () => {
  it('lets the child recover from mismatched water, a closed gate and an open sluice-side gate', () => {
    let state: LockState = workLock(opening, 'high');
    expect(state).toEqual({ ...opening, cue: 'match-water' });
    state = workLock(state, 'sail');
    expect(state).toEqual({ ...opening, cue: 'open-low-gate' });
    state = workLock(state, 'lower');
    expect(state.level).toBe(0);
    state = workLock(state, 'low');
    expect(state.openGate).toBe('low');
    expect(workLock(state, 'raise')).toEqual({ ...state, cue: 'close-gate' });
    expect(workLock(state, 'high')).toEqual({ ...state, cue: 'close-gate' });
    state = workLock(state, 'sail');
    expect(state.boat).toBe('chamber');
    expect(workLock(state, 'sail')).toEqual({
      ...state,
      cue: 'open-high-gate',
    });
  });

  it('carries the boat with the chamber water and reaches the village only through the high gate', () => {
    let state = workLock(workLock(opening, 'lower'), 'low');
    state = workLock(workLock(state, 'sail'), 'low');
    expect(state).toEqual({
      level: 0,
      openGate: null,
      boat: 'chamber',
      cue: 'none',
    });
    state = workLock(state, 'raise');
    expect(boatWaterLevel(state)).toBe(1);
    expect(workLock(state, 'high').cue).toBe('match-water');
    state = workLock(state, 'raise');
    expect(boatWaterLevel(state)).toBe(2);
    expect(workLock(state, 'sail').boat).toBe('chamber');
    state = workLock(workLock(state, 'high'), 'sail');
    expect(state.boat).toBe('village');
    expect(boatWaterLevel(state)).toBe(2);
    expect(workLock(state, 'lower')).toBe(state);
    expect(workLock(state, 'replay')).toBe(opening);
  });

  it('supports exploring the water and toggling a gate before entering', () => {
    const full = workLock(opening, 'raise');
    expect(boatWaterLevel(full)).toBe(0);
    expect(workLock(full, 'raise')).toEqual({ ...full, cue: 'water-limit' });
    const highOpen = workLock(full, 'high');
    expect(workLock(highOpen, 'sail').boat).toBe('low-reach');
    expect(workLock(highOpen, 'high')).toEqual(full);
    expect(workLock(full, 'lower')).toEqual(opening);
    const empty = workLock(opening, 'lower');
    expect(workLock(empty, 'lower')).toEqual({ ...empty, cue: 'water-limit' });
  });
});
