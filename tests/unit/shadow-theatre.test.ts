import { describe, expect, it } from 'vitest';
import {
  nextCue,
  opening,
  stageAction,
} from '../../src/ui/infinity-galaxy/shadow-theatre/performance';

describe('Pip’s Shadow Theatre', () => {
  it('lets the child grow and shrink the shadow without committing a scene and keeps the lantern at a missed match', () => {
    let stage = stageAction(opening, 'farther');
    expect(stage).toMatchObject({ scene: 'rabbit', distance: 3 });
    expect(stageAction(stage, 'farther')).toBe(stage);
    stage = stageAction(stage, 'match');
    expect(stage).toEqual({ scene: 'rabbit', distance: 3, retry: true });
    expect(nextCue(stage)).toBe('nearer');
    stage = stageAction(stageAction(stage, 'nearer'), 'nearer');
    expect(stage).toEqual({ scene: 'rabbit', distance: 1, retry: false });
    expect(nextCue(stage)).toBe('match');
    expect(stageAction(stage, 'nearer')).toBe(stage);
    expect(stageAction(stage, 'pull')).toBe(stage);
  });

  it('requires three separate matches and a deliberate curtain pull for every visit', () => {
    for (let visit = 0; visit < 2; visit++) {
      let stage = opening;
      for (const [scene, move] of [
        ['rabbit', 'nearer'],
        ['leaf', 'farther'],
        ['bird', 'nearer'],
      ] as const) {
        expect(stage.scene).toBe(scene);
        expect(nextCue(stage)).toBe(move);
        stage = stageAction(stage, move);
        expect(stage.scene).toBe(scene);
        expect(nextCue(stage)).toBe('match');
        stage = stageAction(stage, 'match');
      }
      expect(stage.scene).toBe('curtain');
      expect(nextCue(stage)).toBe('pull');
      expect(stageAction(stage, 'match')).toBe(stage);
      stage = stageAction(stage, 'pull');
      expect(stage.scene).toBe('applause');
      expect(nextCue(stage)).toBeNull();
      expect(stageAction(stage, 'nearer')).toBe(stage);
    }
  });
});
