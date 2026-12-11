import { describe, it, expect } from 'vitest';
import {
  decorated,
  discharge,
  dist,
  electrodeContact,
  force,
  inFlag,
  move,
  peg,
  pose,
  settle,
  start,
  stock,
  touchOnWay,
  undo,
  woolDistance,
  type Kind,
  type State,
} from '../../src/ui/infinity-galaxy/confetti-parade/paper';
const rubbed = () =>
  move(move(start(), { x: 235, y: 112 }), { x: 112, y: 112 });
function item(s: State, k: Kind) {
  const p = s.pieces.find((v) => v.kind === k);
  if (!p) throw new Error('Missing tissue');
  return p;
}
describe('Nori’s felt, tissue and grounded leaf', () => {
  it('integrates only distance inside the wool regardless of how the hand divides the stroke', () => {
    expect(woolDistance({ x: 90, y: 112 }, { x: 260, y: 112 })).toBeCloseTo(
      130,
    );
    expect(woolDistance({ x: 120, y: 150 }, { x: 250, y: 150 })).toBe(0);
    const a = move(start(), { x: 235, y: 112 }),
      b = move(move(start(), { x: 195, y: 112 }), { x: 235, y: 112 });
    expect(a.q).toBeCloseTo(60 / 140);
    expect(a.q).toBeCloseTo(b.q);
    expect(move(a, a.b).q).toBe(a.q);
    expect(rubbed().q).toBe(1);
  });
  it('weak paper actually lifts before capture and higher charge reaches farther', () => {
    const p = item(start(), 'star'),
      floor = stock.star.p;
    const b = { x: floor.x, y: floor.y - 56 };
    expect(force(0.6, 0)).toBeCloseTo(0.36);
    expect(force(1, 46)).toBeCloseTo(0.25);
    const weak = pose(p, { ...start(), b, q: 0.55 }),
      away = pose(p, { ...start(), b: { x: b.x + 40, y: b.y }, q: 0.55 });
    expect(weak.z).toBeGreaterThan(away.z);
    const light = move({ ...start(), b: { x: b.x - 7, y: b.y }, q: 0.64 }, b),
      strong = move({ ...start(), b: { x: b.x - 7, y: b.y }, q: 0.8 }, b);
    expect(item(light, 'star').state).toBe('free');
    expect(item(strong, 'star').state).toBe('held');
  });
  it('leaves the charged balloon alone on a near miss and discharges at actual swept brass contact', () => {
    const b = { x: 402, y: 183 };
    expect(touchOnWay(b, peg, { x: 330, y: 80 })).toBeNull();
    const hit = touchOnWay(b, peg, { x: 455, y: 210 });
    if (!hit) throw new Error('No metal contact');
    expect(electrodeContact(b, hit)).toBe(true);
    expect(electrodeContact(b, { x: hit.x - 0.05, y: hit.y - 0.02 })).toBe(
      false,
    );
  });
  it('drops from the held pose, conserves its identity and allows picking it up from its true miss location', () => {
    let s = move(rubbed(), { x: 120, y: 234 });
    s = move(s, { x: 144, y: 179 });
    const held = pose(item(s, 'star'), s);
    s = discharge(s);
    expect(s.q).toBe(0);
    expect(pose(item(s, 'star'), s)).toEqual(held);
    const middle = settle(s, 0.24);
    expect(pose(item(middle, 'star'), middle).z).toBeCloseTo(
      held.z - 90 * 0.24 ** 2,
    );
    const after = settle(middle, 2),
      free = item(after, 'star');
    if (free.state !== 'free') throw new Error('Expected loose tissue');
    expect(dist(free.p, stock.star.p)).toBeGreaterThan(20);
    const again = move(
      { ...after, q: 1, b: { x: free.p.x - 10, y: free.p.y - 56 } },
      { x: free.p.x, y: free.p.y - 56 },
    );
    expect(item(again, 'star').state).toBe('held');
  });
  it('only pastes within the pointed cloth and peels the most recent paper while preserving earlier ones', () => {
    expect(inFlag({ x: 363, y: 279 }, 'sun')).toBe(false);
    expect(inFlag({ x: 406, y: 245 }, 'sun')).toBe(true);
    let s = move(rubbed(), { x: 120, y: 234 });
    s = move(s, { x: 120, y: 173 });
    s = move(s, { x: 405, y: 173 });
    s = settle(discharge(s), 2);
    expect(decorated(s)).toEqual(['sun']);
    const before = item(s, 'star');
    expect(before.state).toBe('pasted');
    s = move({ ...s, q: 1 }, { x: 205, y: 262 });
    s = move(s, { x: 205, y: 180 });
    s = move(s, { x: 525, y: 180 });
    s = settle(discharge(s), 2);
    expect(decorated(s)).toEqual(['sun', 'moon']);
    expect(item(s, 'star')).toEqual(before);
    const peeled = undo(s);
    expect(item(peeled, 'star')).toEqual(before);
    expect(peeled.pieces.filter((p) => p.state === 'pasted').length).toBe(
      s.pieces.filter((p) => p.state === 'pasted').length - 1,
    );
  });
});
