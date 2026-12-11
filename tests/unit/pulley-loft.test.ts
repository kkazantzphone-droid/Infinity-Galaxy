import { describe, it, expect } from 'vitest';
import {
  thread,
  haul,
  effort,
  travel,
  type Hoist,
} from '../../src/ui/infinity-galaxy/pulley-loft/hoist';
const crate: Hoist = { load: 8, strands: 1, line: 0 };
describe('Fern’s Pulley Loft', () => {
  it('one strand stalls; two share the weight and use twice the line', () => {
    expect(haul(crate, 4, 3)).toBe(crate);
    const rig = thread(crate, 2);
    expect(effort(rig)).toBe(4);
    expect(travel(haul(rig, 4, 3))).toBe(2);
  });
  it('four strands halve the effort and halve the rise per pull again', () => {
    const rig = thread(crate, 4);
    expect(effort(rig)).toBe(2);
    expect(travel(haul(rig, 4, 3))).toBe(1);
  });
  it('the stops catch the basket and rethreading waits until it rests', () => {
    const aloft = haul(thread(crate, 2), 100, 3);
    expect(travel(aloft)).toBe(3);
    expect(thread(aloft, 4)).toBe(aloft);
    const floor = haul(aloft, -100, 3);
    expect(travel(floor)).toBe(0);
    expect(thread(floor, 4).strands).toBe(4);
  });
});
