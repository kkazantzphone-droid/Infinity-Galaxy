import { describe, it, expect } from 'vitest';
import {
  aim,
  beds,
  bloom,
  grow,
  growToward,
  hoopRadius,
  keep,
  ringHit,
  shelfHit,
  start,
  tip,
  undo,
  type Garden,
  type Page,
} from '../../src/ui/infinity-galaxy/window-sprouts/growth';
const guided = (s: Garden, x: number) => {
  let plant = aim(s, x);
  for (let i = 0; i < 16 && plant.phase === 'grow'; i++) plant = grow(plant);
  return plant;
};
describe('Lotte steers the new growth of each window plant', () => {
  it('changes only the new node; earlier nodes keep their exact tilt and light', () => {
    const first = grow(aim(start(), 120)),
      before = structuredClone(first.nodes),
      lit = aim(first, 505),
      next = grow(lit);
    expect(next.nodes.slice(0, -1)).toEqual(before);
    expect(first.nodes).toEqual(before);
    expect(tip(next).tilt).toBeGreaterThan(tip(first).tilt);
    expect(tip(next).light).toBe(505);
    expect(
      Math.hypot(tip(next).x - tip(first).x, tip(next).y - tip(first).y),
    ).toBeCloseTo(32, 9);
  });
  it('limits each new bend and keeps a stationary stem when only the sunlight moves', () => {
    const s = start(),
      a = aim(s, -900);
    expect(a.sun).toBe(68);
    expect(aim(s, 900).sun).toBe(532);
    expect(aim(s, NaN)).toBe(s);
    expect(a.nodes).toBe(s.nodes);
    expect(growToward(tip(s), 68).tilt).toBeCloseTo(-0.35, 8);
  });
  it.each([0, 1] as Page[])(
    'touches the real shelf, stops and can undo the blocked piece in bed %s',
    (page) => {
      const s = start(page),
        stuck = guided(s, s.sun);
      expect(stuck.note).toBe('shelf');
      expect(tip(stuck).y).toBeCloseTo(beds[page].shelf.bottom + 3, 6);
      expect(grow(stuck).nodes).toBe(stuck.nodes);
      let back = stuck;
      while (back.nodes.length > 1) back = undo(back);
      expect(back.nodes).toEqual(s.nodes);
      expect(guided(back, beds[page].hoop.x).phase).toBe('bud');
    },
  );
  it('checks a whole day’s segment for shelf and hoop contact', () => {
    expect(shelfHit(0, { x: 333, y: 240 }, { x: 333, y: 165 })).toBeCloseTo(
      29 / 75,
    );
    expect(shelfHit(0, { x: 300, y: 240 }, { x: 290, y: 165 })).toBe(Infinity);
    expect(
      ringHit({ x: 100, y: 100 }, { x: 170, y: 100 }, { x: 145, y: 100 }),
    ).toBeCloseTo(13 / 70);
    expect(
      ringHit({ x: 100, y: 20 }, { x: 170, y: 20 }, { x: 145, y: 100 }),
    ).toBe(Infinity);
  });
  it('keeps the first contact and both personally shaped flowering stems', () => {
    const bud = guided(start(), 200),
      alt = guided(start(), 174);
    expect(bud.phase).toBe('bud');
    expect(alt.phase).toBe('bud');
    expect(alt.nodes).not.toEqual(bud.nodes);
    const end = tip(bud),
      goal = beds[0].hoop;
    expect(Math.hypot(end.x - goal.x, end.y - goal.y)).toBeCloseTo(
      hoopRadius,
      7,
    );
    const second = keep(bloom(bud, 'gold'));
    expect(second.page).toBe(1);
    const next = guided(second, 417),
      window = keep(bloom(next, 'poppy'));
    expect(window.phase).toBe('window');
    expect(window.plants.map((p) => p.flower)).toEqual(['gold', 'poppy']);
    expect(window.plants[0]?.nodes).toEqual(bud.nodes);
    expect(window.plants[1]?.nodes).toEqual(next.nodes);
    expect(undo(bud).nodes).toEqual(bud.nodes.slice(0, -1));
    expect(grow(window)).toBe(window);
  });
});
