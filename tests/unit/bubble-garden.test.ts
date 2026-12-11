import { describe, expect, it } from 'vitest';
import {
  atCradle,
  beginRise,
  cradles,
  crosses,
  cut,
  fresh,
  joinNearest,
  lower,
  move,
  plant,
  radius,
  riseStep,
  select,
  selected,
  settle,
} from '../../src/ui/infinity-galaxy/bubble-garden/bubbles';
import type { Garden } from '../../src/ui/infinity-galaxy/bubble-garden/bubbles';
function sweep(g: Garden) {
  const b = selected(g);
  if (!b) throw Error('missing bubble');
  const r = radius(b.volume) + 8;
  return cut(g, [
    { x: b.x - r, y: b.y },
    { x: b.x + r, y: b.y },
  ]);
}
const air = (g: Garden) => g.bubbles.reduce((n, b) => n + b.volume, 0);
describe('Fia’s bubble garden', () => {
  it('cuts a traversed sphere into parts with conserved volume, leaving tangents and repeated dabs alone', () => {
    const b = selected(fresh);
    if (!b) throw Error('missing sphere');
    expect(
      crosses(
        [
          { x: 255, y: 113 },
          { x: 340, y: 113 },
        ],
        b,
      ),
    ).toBe(false);
    expect(crosses([b, b, b], b)).toBe(false);
    const halves = sweep(fresh);
    expect(halves.bubbles.map((q) => q.volume)).toEqual([4, 4, 1, 1]);
    expect(air(halves)).toBe(10);
    expect(radius(8)).toBeCloseTo(2 * radius(1));
    expect(radius(4) ** 3 * 2).toBeCloseTo(radius(8) ** 3);
  });
  it('only merges when the moving surfaces touch, including a continuous sweep across a neighbour', () => {
    const a = move(fresh, 1, { x: 177, y: 220 });
    expect(a.bubbles).toHaveLength(3);
    const crossed = move(fresh, 1, { x: 435, y: 211 });
    expect(crossed.bubbles).toHaveLength(2);
    expect(selected(crossed)?.volume).toBe(2);
    expect(air(crossed)).toBe(10);
  });
  it('bounces the wrong size back, then fits two different lights in the actual 4+6 bubbles', () => {
    const rejected = settle(lower(fresh, 'small'));
    expect(rejected.phase).toBe('bounce');
    const back = settle(rejected);
    expect(back.bubbles).toEqual(fresh.bubbles);
    const small = plant(settle(lower(sweep(back), 'small')), 'leaf');
    let remaining = small;
    while (remaining.bubbles.filter((b) => !b.seat).length > 1)
      remaining = settle(joinNearest(remaining));
    const wide = settle(lower(remaining, 'large'));
    expect(plant(wide, 'leaf')).toBe(wide);
    const ready = plant(wide, 'sun');
    expect(ready.phase).toBe('ready');
    expect(ready.order).toEqual(['small', 'large']);
    expect(ready.bubbles.find((b) => b.seat === 'large')?.volume).toBe(6);
    let sky = beginRise(ready);
    for (let n = 0; n < 4; n++) sky = riseStep(sky);
    expect(sky.phase).toBe('canopy');
    expect(sky.bubbles).toBe(ready.bubbles);
  });
  it('allows a 3+7 arrangement with the wide nest seated first', () => {
    let g = sweep(sweep(fresh));
    const two = g.bubbles.find((b) => b.volume === 2 && b.y > 144),
      one = g.bubbles.find((b) => b.volume === 1);
    if (!two || !one) throw Error('missing parts');
    g = move(g, two.id, one);
    expect(selected(g)?.volume).toBe(3);
    const smallId = g.selected;
    const rest = g.bubbles.filter((b) => b.id !== smallId);
    // Keep the small finished sphere out of the selected group's path.
    g = move(g, smallId, { x: 150, y: 299 });
    const big = rest.find((b) => b.volume === 4);
    if (!big) throw Error('missing large piece');
    g = select(g, big.id);
    for (const piece of rest.filter((b) => b.id !== big.id))
      g = move(g, big.id, piece);
    expect(selected(g)?.volume).toBe(7);
    g = plant(settle(lower(g, 'large')), 'drop');
    g = plant(settle(lower(select(g, smallId), 'small')), 'sun');
    expect(g.order).toEqual(['large', 'small']);
    expect(air(g)).toBe(10);
    expect(atCradle('small', 3).x).toBe(cradles.small.x);
  });
});
