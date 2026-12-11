import { expect, it } from 'vitest';
import {
  guide,
  slide,
  firstLayout,
  complete,
} from '../../src/ui/infinity-galaxy/starlight-window/panes';
it('guides every reachable layout to the restored window after any detour', () => {
  expect(guide.size).toBe(360);
  expect(guide.has(firstLayout.join(''))).toBe(true);
  for (const key of guide.keys()) {
    let panes: readonly number[] = Array.from(key, Number);
    const seen = new Set<string>();
    while (panes.join('') !== complete.join('')) {
      const state = panes.join('');
      expect(seen.has(state)).toBe(false);
      seen.add(state);
      panes = slide(panes, guide.get(state) ?? -1);
    }
  }
});
it('keeps distant panes still and allows every slide to be reversed', () => {
  expect(slide(firstLayout, 2)).toBe(firstLayout);
  expect(slide(slide(firstLayout, 0), 3)).toEqual(firstLayout);
});
