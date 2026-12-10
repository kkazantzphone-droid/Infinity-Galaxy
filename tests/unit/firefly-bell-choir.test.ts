import { describe, expect, it } from 'vitest';
import {
  first,
  perform,
  tunes,
} from '../../src/ui/infinity-galaxy/firefly-choir/performance';

describe('the firefly conductor', () => {
  it('lets a player replay the entire light cue after a wrong note without losing the partial echo', () => {
    let state = perform(first, { type: 'ring', bell: 'star' });
    state = perform(state, { type: 'ring', bell: 'moon' });
    expect(state).toMatchObject({ round: 1, matched: 1, preview: null });
    state = perform(state, { type: 'ring', bell: 'leaf' });
    expect(state).toMatchObject({ matched: 1, retry: true });

    state = perform(state, { type: 'show' });
    const cue = [];
    for (const index of [0, 1]) {
      expect(state.preview).toBe(index);
      cue.push(tunes[state.round]?.[index]);
      state = perform(state, { type: 'advance' });
    }
    expect(cue).toEqual(['moon', 'star']);
    expect(state).toMatchObject({
      round: 1,
      matched: 1,
      preview: null,
      retry: false,
    });
    expect(perform(state, { type: 'ring', bell: 'star' })).toMatchObject({
      round: 2,
      matched: 0,
      preview: 0,
    });
  });

  it('lights the three lanterns in order and starts each new visit with a fresh stage', () => {
    for (let visit = 0; visit < 2; visit++) {
      let state = first;
      for (const [round, tune] of tunes.entries()) {
        expect(state).toEqual({ round, matched: 0, preview: 0, retry: false });
        for (const bell of tune) state = perform(state, { type: 'ring', bell });
      }
      expect(state).toEqual({
        round: 3,
        matched: 0,
        preview: null,
        retry: false,
      });
      expect(perform(state, { type: 'show' })).toBe(state);
      expect(perform(state, { type: 'ring', bell: 'leaf' })).toBe(state);
    }
  });
});
