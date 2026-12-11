import { describe, it, expect } from 'vitest';
import {
  backUp,
  collision,
  current,
  direction,
  frameAt,
  halfAxle,
  lead,
  load,
  nearestLoad,
  opening,
  patches,
  picnic,
  postRadius,
  posts,
  track,
  wheel,
  type Pose,
  type Produce,
} from '../../src/ui/infinity-galaxy/pumpkin-wagon/trail';
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);
function wheelGap(p: Pose, side: number, post: { x: number; y: number }) {
  const c = wheel(p, side),
    u = direction(p.axle, p.hip),
    dx = post.x - c.x,
    dy = post.y - c.y;
  return (
    Math.hypot(
      Math.max(0, Math.abs(dx * u.x + dy * u.y) - 9),
      Math.max(0, Math.abs(-dx * u.y + dy * u.x) - 3),
    ) - postRadius
  );
}
describe('Pippa’s articulated harvest wagon', () => {
  it('keeps both shafts and axle span rigid while the inner and outer wheels cover different distances', () => {
    let s = lead(opening(), { x: 308, y: 78 });
    s = lead(s, { x: 160, y: 78 });
    for (const f of s.route) {
      const p = f.pose;
      expect(distance(p.nose, p.hip)).toBeCloseTo(36, 8);
      expect(distance(p.hip, p.axle)).toBeCloseTo(48, 8);
      expect(distance(wheel(p, -1), wheel(p, 1))).toBeCloseTo(2 * halfAxle, 8);
      expect(collision(p)).toBeNull();
    }
    const end = current(s);
    expect(end.odom[0]).toBeLessThan(end.odom[1] - 15);
    expect(end.axle.y).toBeGreaterThan(end.nose.y + 3);
  });
  it('stops the actual left tyre flush against a post even after the pony is through', () => {
    const s = lead(lead(opening(), { x: 308, y: 126 }), { x: 200, y: 126 }),
      p = current(s),
      post = posts[0];
    if (!post) throw Error('missing gate');
    expect(s.caught?.part).toBe('wheel');
    expect(s.caught?.side).toBe(-1);
    expect(s.caught?.post).toBe(0);
    expect(wheelGap(p, -1, post)).toBeGreaterThanOrEqual(-0.001);
    expect(wheelGap(p, -1, post)).toBeLessThan(0.003);
    expect(distance(p.hip, post)).toBeGreaterThan(30);
    expect(p.nose.x).toBeLessThan(post.x - 24);
    const backed = backUp(s);
    expect(backed.route.length).toBeGreaterThan(s.route.length);
    expect(current(backed)).toEqual(backed.back.at(-1));
    expect(s.back).toContain(current(backed));
    expect(current(backed).nose.x - p.nose.x).toBeGreaterThan(37);
    const wide = lead(lead(backed, { x: current(backed).nose.x, y: 54 }), {
      x: 68,
      y: 54,
    });
    expect(wide.caught).toBeNull();
    expect(nearestLoad(wide)).toBe('apple');
  });
  it.each(['apple', 'pumpkin'] as const)(
    'loads %s first and retains every wheel track and historical crate at the picnic',
    (first) => {
      const second: Produce = first === 'apple' ? 'pumpkin' : 'apple',
        x = first === 'apple' ? 68 : 548,
        other = x === 68 ? 548 : 68;
      let s = opening();
      expect(load(s).result).toBe('far');
      expect(picnic(s)).toBe(s);
      s = lead(s, { x: 308, y: 78 });
      s = lead(s, { x, y: 78 });
      expect(nearestLoad(s)).toBe(first);
      s = load(s);
      const checkpoint = s.route.length - 1;
      expect(s.loads).toEqual([first]);
      s = lead(s, { x, y: 138 });
      s = backUp(s);
      expect(s.loads).toEqual([first]);
      s = lead(s, { x, y: 65 });
      s = lead(s, { x: other, y: 65 });
      expect(nearestLoad(s)).toBe(second);
      s = load(s);
      const end = picnic(s);
      expect(end.phase).toBe('picnic');
      expect(frameAt(end, 0).loads).toEqual([]);
      expect(frameAt(end, checkpoint / (end.route.length - 1)).loads).toEqual([
        first,
      ]);
      expect(frameAt(end, 1).loads).toEqual([first, second]);
      for (const side of [-1, 1])
        expect(track(end.route, side)).toEqual(track(s.route, side));
      expect(lead(end, patches.apple)).toBe(end);
    },
  );
  it('never sends the trailing wagon off the ground during a long straight reverse', () => {
    const s = lead(opening(), { x: 308, y: 390 });
    expect(s.result).toBe('edge');
    expect(current(s).axle.y).toBeLessThanOrEqual(388);
    expect(lead(s, { x: NaN, y: 0 })).toBe(s);
  });
});
