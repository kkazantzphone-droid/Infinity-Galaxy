import { describe, expect, it } from 'vitest';
import {
  availableOrchardActions,
  orchardStage,
  applyOrchardTool,
  type OrchardAction,
  type OrchardHistory,
} from '../../src/domain/infinity-galaxy/comet-orchard';

describe('Comet Orchard', () => {
  it('only credits actions that can actually help the current plant', () => {
    const empty: OrchardHistory = [];
    for (const action of ['pick', 'water', 'sun', 'bee'] as const) {
      expect(applyOrchardTool(empty, action)).toBe(empty);
    }
    const seed = applyOrchardTool(empty, 'seed');
    expect(availableOrchardActions(seed).sort()).toEqual(['sun', 'water']);
    expect(applyOrchardTool(seed, 'seed')).toBe(seed);
    expect(applyOrchardTool(seed, 'bee')).toBe(seed);
    expect(empty).toEqual([]);
  });

  it('finds exactly two complete growth stories and restores every previous picture on undo', () => {
    const endings: string[] = [];
    const expectedPictures = [
      'empty',
      'planted',
      'sprout',
      'bloom',
      'fruit',
      'harbour',
    ];
    function walk(history: OrchardHistory) {
      expect(orchardStage(history)).toBe(expectedPictures[history.length]);
      const actions = availableOrchardActions(history);
      if (actions.length === 0) endings.push(history.join(' '));
      for (const tool of actions) {
        const next = applyOrchardTool(history, tool);
        expect(next.slice(0, -1)).toEqual(history);
        walk(next);
      }
    }
    walk([]);
    expect(endings.sort()).toEqual([
      'seed sun water bee pick',
      'seed water sun bee pick',
    ]);
  });

  it('requires both sunlight and water for pollination and keeps Undo reversible after a wrong pick', () => {
    for (const first of ['water', 'sun'] as const) {
      const history: OrchardHistory = ['seed', first];
      for (const action of [first, 'bee', 'pick'] as OrchardAction[]) {
        expect(applyOrchardTool(history, action)).toBe(history);
      }
      const second = first === 'water' ? 'sun' : 'water';
      expect(availableOrchardActions(history)).toEqual([second]);
      expect(orchardStage(applyOrchardTool(history, second))).toBe('bloom');
    }
  });
});
