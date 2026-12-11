import { describe, expect, it } from 'vitest';
import {
  aimThrough,
  ballAt,
  clampAim,
  contactsFor,
  farY,
  launch,
  maxAim,
  minAim,
  opening,
  pins,
  playAlley,
} from '../../src/ui/infinity-galaxy/pinecone-alley/bowling';
import type { AlleyState } from '../../src/ui/infinity-galaxy/pinecone-alley/bowling';

function rollAt(state: AlleyState, aim: number) {
  const aimed = playAlley(state, { type: 'aim', x: aim });
  return playAlley(playAlley(aimed, { type: 'roll' }), { type: 'settle' });
}
describe('Pinecone Alley', () => {
  it('lets a child aim through each actual foot and also roll past either edge', () => {
    for (const [i, pin] of pins.entries()) {
      const aim = aimThrough(pin);
      expect(contactsFor(aim, []).map((hit) => hit.pin)).toContain(i);
      const t = (pin.y - launch.y) / (farY - launch.y);
      expect(ballAt(aim, t).x).toBeCloseTo(pin.x);
    }
    expect(contactsFor(minAim, [])).toEqual([]);
    expect(contactsFor(maxAim, [])).toEqual([]);
    expect(clampAim(-50)).toBe(minAim);
    expect(clampAim(1600)).toBe(maxAim);
    expect(ballAt(minAim, -1)).toEqual(launch);
    expect(ballAt(maxAim, 1.4)).toEqual({ x: maxAim, y: farY });
  });
  it('contacts the two staggered middle cones in travel order and passes through fallen pins', () => {
    const hits = contactsFor(280, []);
    expect(hits.map((hit) => hit.pin)).toEqual([1, 2]);
    expect(hits.map((hit) => hit.at)).toEqual(
      hits.map((hit) => hit.at).sort((a, b) => a - b),
    );
    expect(contactsFor(280, [1]).map((hit) => hit.pin)).toEqual([2]);
    expect(contactsFor(280, [1, 2])).toEqual([]);
  });
  it('retains the aim and fallen poses across an empty roll and honours voluntary launch of the fair', () => {
    for (const aims of [
      [435, 280, 213, 365],
      [213, 365, 280, 435],
    ] as const) {
      let state = opening;
      state = rollAt(state, aims[0]);
      const initial = state.fallen;
      expect(initial).toHaveLength(1);
      state = rollAt(state, maxAim);
      expect(state.phase).toBe('result');
      expect(state.hits).toHaveLength(0);
      expect(state.fallen).toEqual(initial);
      expect(playAlley(state, { type: 'bell' })).toBe(state);
      for (const aim of aims.slice(1)) state = rollAt(state, aim);
      expect(state.phase).toBe('ready');
      expect(new Set(state.fallen.map((hit) => hit.pin)).size).toBe(5);
      expect(playAlley(state, { type: 'roll' })).toBe(state);
      expect(playAlley(state, { type: 'aim', x: 200 })).toBe(state);
      const festival = playAlley(state, { type: 'bell' });
      expect(festival.phase).toBe('festival');
      expect(playAlley(festival, { type: 'replay' })).toBe(opening);
    }
  });
  it('fixes the chosen trajectory at release and registers each fall once', () => {
    const shot = playAlley(opening, { type: 'roll' });
    expect(shot.phase).toBe('rolling');
    expect(playAlley(shot, { type: 'aim', x: minAim })).toBe(shot);
    expect(playAlley(shot, { type: 'roll' })).toBe(shot);
    const done = playAlley(shot, { type: 'settle' });
    expect(done.hits).toHaveLength(1);
    expect(playAlley(done, { type: 'settle' })).toBe(done);
    const next = playAlley(done, { type: 'roll' });
    expect(next.aim).toBe(shot.aim);
    expect(next.hits).toHaveLength(0);
  });
});
