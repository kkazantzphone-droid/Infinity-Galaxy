import { describe, it, expect } from 'vitest';
import {
  initialSetup,
  release,
  position,
  parked,
  contactBack,
  contactFront,
  wheelRadius,
  type Setup,
} from '../../src/ui/infinity-galaxy/bumper-carts/roll';
function launch(setup: Setup) {
  const run = release(setup);
  if (!run) throw Error('Expected the spring to release');
  return run;
}
describe('Beni’s wooden bumper carts', () => {
  it('conserves momentum for all loads and elastic energy only when the bumpers spring apart', () => {
    for (const gear of ['spring', 'loop'] as const)
      for (const a of [1, 2])
        for (const b of [1, 2]) {
          const r = launch({
            gear,
            pull: 8,
            backLoaded: a === 2,
            frontLoaded: b === 2,
          });
          expect(a * r.backAfter + b * r.frontAfter).toBeCloseTo(a * r.speed);
          const outgoing = a * r.backAfter ** 2 + b * r.frontAfter ** 2;
          if (gear === 'spring') expect(outgoing).toBeCloseTo(a * r.speed ** 2);
          else {
            expect(r.backAfter).toBe(r.frontAfter);
            expect(outgoing).toBeLessThan(a * r.speed ** 2);
          }
        }
  });
  it('meets at the bumpers before moving the front cart and rotates each painted wheel by its own travel', () => {
    const r = launch({ ...initialSetup(), frontLoaded: true, pull: 9 });
    const impact = r.impact / r.stop,
      hit = position(r, impact);
    expect(hit.back).toBeCloseTo(contactBack);
    expect(hit.front).toBe(contactFront);
    expect(position(r, impact / 2).frontAngle).toBe(0);
    const end = position(r, 1);
    expect(end.back).toBeLessThan(hit.back);
    expect(
      ((end.backAngle - hit.backAngle) * Math.PI * wheelRadius) / 180,
    ).toBeCloseTo(end.back - hit.back);
    expect((end.frontAngle * Math.PI * wheelRadius) / 180).toBeCloseTo(
      end.front - contactFront,
    );
  });
  it('keeps the coupled carts in contact through braking and accepts two distinct personal arrivals in both bays', () => {
    for (const backLoaded of [false, true]) {
      for (const pull of [8.8, 9.5]) {
        const spring = launch({ ...initialSetup(), pull, backLoaded });
        const loop = launch({ ...spring, gear: 'loop' });
        expect(parked(spring, 0)).toBe(true);
        expect(parked(spring, 1)).toBe(false);
        expect(parked(loop, 1)).toBe(true);
        expect(parked(loop, 0)).toBe(false);
        for (const f of [0.8, 1])
          expect(position(loop, f).front - position(loop, f).back).toBeCloseTo(
            27,
          );
      }
    }
    expect(release({ ...initialSetup(), pull: 0 })).toBeNull();
    expect(parked(launch(initialSetup()), 0)).toBe(false);
  });
});
