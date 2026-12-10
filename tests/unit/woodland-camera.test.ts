import { describe, expect, it } from 'vitest';
import {
  animals,
  friendInFrame,
  opening,
  sight,
  takePicture,
} from '../../src/ui/infinity-galaxy/woodland-camera/camera';
import type {
  CameraState,
  Direction,
} from '../../src/ui/infinity-galaxy/woodland-camera/camera';

describe('Otto’s woodland camera', () => {
  it('stores the frame the player actually chose, keeps photographs on misses, and develops all three before the portrait', () => {
    let state: CameraState = opening;
    expect(friendInFrame(state.aim)).toBeUndefined();
    expect(takePicture(state, { type: 'shutter' }).phase).toBe('miss');
    const poses = [
      { x: 27.5, y: 19.5 },
      { x: 79.5, y: 17 },
      { x: 74, y: 62.2 },
    ];
    for (const [index, point] of poses.entries()) {
      state = takePicture(state, { type: 'point', point });
      expect(friendInFrame(state.aim)).toBe(animals[index]?.name);
      const actualCrop = sight(state.aim);
      expect(state.photos).toHaveLength(index);
      state = takePicture(state, { type: 'shutter' });
      expect(state.phase).toBe('photo');
      expect(state.photos[index]).toEqual({
        friend: animals[index]?.name,
        crop: actualCrop,
      });
      expect(takePicture(state, { type: 'shutter' })).toBe(state);
      state = takePicture(state, { type: 'develop' });
      if (index < 2) {
        expect(state.phase).toBe('aim');
        const miss = takePicture(state, { type: 'shutter' });
        expect(miss.phase).toBe('miss');
        expect(miss.photos).toBe(state.photos);
        state = miss;
      }
    }
    expect(state.phase).toBe('portrait');
    expect(takePicture(state, { type: 'replay' })).toBe(opening);
  });
  it('can photograph each face with only arrow nudges and keeps the full frame inside the painting', () => {
    let state: CameraState = opening;
    function steps(direction: Direction, count: number) {
      for (let i = 0; i < count; i++)
        state = takePicture(state, { type: 'nudge', direction });
    }
    function photograph() {
      state = takePicture(state, { type: 'shutter' });
      expect(state.phase).toBe('photo');
      state = takePicture(state, { type: 'develop' });
    }
    steps('left', 3);
    steps('up', 12);
    expect(sight(state.aim).top).toBe(0);
    photograph();
    steps('right', 10);
    const rightEdge = sight(state.aim);
    expect(rightEdge.left + rightEdge.width).toBe(100);
    photograph();
    steps('left', 1);
    steps('down', 5);
    photograph();
    expect(state.phase).toBe('portrait');
  });
});
