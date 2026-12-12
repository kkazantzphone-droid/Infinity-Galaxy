import { describe, expect, it } from 'vitest';
import {
  canCouple,
  canRelease,
  closestDistance,
  dock,
  endOfTravel,
  fresh,
  hitch,
  position,
  shunt,
  sidings,
  station,
  wheelbase,
} from '../../src/ui/infinity-galaxy/picnic-railway/rails';
import type {
  Siding,
  Yard,
} from '../../src/ui/infinity-galaxy/picnic-railway/rails';
function drive(s: Yard, dir: 'back' | 'forward') {
  return shunt(shunt(s, { type: dir }), { type: 'settle' });
}
function collect(s: Yard, side: Siding) {
  return shunt(drive(shunt(s, { type: 'switch', side }), 'back'), {
    type: 'couple',
  });
}
describe('Ivo’s picnic shunter', () => {
  it('lets the engine stop mid-track and refuses a remote or uncoupled pickup', () => {
    const partial = shunt(fresh, { type: 'place', distance: 125 });
    expect(partial.at).toBe('line');
    expect(shunt(partial, { type: 'switch', side: 'tea' })).toBe(partial);
    expect(shunt(partial, { type: 'couple' }).parked).toBe(fresh.parked);
    expect(drive(partial, 'forward').distance).toBe(station);
    const alongside = drive(fresh, 'back');
    expect(canCouple(alongside)).toBe(true);
    expect(drive(alongside, 'forward').parked).toBe(fresh.parked);
    expect(drive(alongside, 'forward').order).toEqual([]);
  });
  it.each(sidings)(
    'uses the transformed physical hitches on the %s track and preserves each chosen order',
    (first) => {
      const other = first === 'berries' ? 'tea' : 'berries',
        attached = collect(fresh, first);
      expect(canRelease(attached)).toBe(true);
      const dropped = shunt(attached, { type: 'release' });
      expect(dropped.order).toEqual([]);
      expect(dropped.parked[first]).toBe(first);
      const home = drive(shunt(dropped, { type: 'couple' }), 'forward');
      expect(shunt(home, { type: 'release' }).order).toBe(home.order);
      const contact = drive(
        shunt(home, { type: 'switch', side: other }),
        'back',
      );
      const a = hitch(position(other, contact.distance + wheelbase), 'rear'),
        b = hitch(position(other, dock(other)), 'front');
      expect(a.x).toBeCloseTo(b.x);
      expect(a.y).toBeCloseTo(b.y);
      const train = drive(shunt(contact, { type: 'couple' }), 'forward');
      expect(train.phase).toBe('ready');
      expect(train.order).toEqual([first, other]);
      let trip = shunt(train, { type: 'depart' });
      for (let i = 0; i < 3; i++) trip = shunt(trip, { type: 'next' });
      expect(trip.phase).toBe('picnic');
      expect(trip.order).toBe(train.order);
      expect(shunt(trip, { type: 'replay' })).toEqual(fresh);
    },
  );
  it('can leave the last wagon in the other empty siding and collect its real load again', () => {
    const two = drive(
      collect(drive(collect(fresh, 'berries'), 'forward'), 'tea'),
      'forward',
    );
    const bay = drive(shunt(two, { type: 'switch', side: 'berries' }), 'back'),
      left = shunt(bay, { type: 'release' });
    expect(left.parked.berries).toBe('tea');
    expect(left.parked.tea).toBe(null);
    expect(left.order).toEqual(['berries']);
    expect(shunt(left, { type: 'couple' }).order).toEqual(['berries', 'tea']);
  });
  it('projects freehand pointer positions back onto the drawn rail, including either turnout', () => {
    for (const s of sidings)
      for (const d of [
        station,
        100,
        215,
        252,
        282,
        312,
        endOfTravel({ ...fresh, side: s }),
      ]) {
        const p = position(s, d);
        expect(closestDistance(s, p)).toBeCloseTo(d);
      }
  });
});
