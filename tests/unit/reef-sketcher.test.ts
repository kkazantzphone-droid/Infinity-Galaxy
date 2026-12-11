import { describe, expect, it } from 'vitest';
import {
  advance,
  blank,
  drawing,
  nib,
  receipts,
  routeLengths,
  start,
  swim,
  unwind,
} from '../../src/ui/infinity-galaxy/reef-sketcher/drawing';
describe('the reef sketcher', () => {
  it('moves one independent axis per wheel and rewinds a complete gesture', () => {
    let s = advance(blank, 'y', -40, 1);
    s = advance(s, 'y', -56, 1);
    expect(drawing(s)).toEqual([start, { x: 99, y: 113 }]);
    s = advance(s, 'x', 96, 2);
    expect(receipts(s)).toEqual(['fan']);
    expect(drawing(unwind(s))).toEqual([start, { x: 99, y: 113 }]);
    expect(receipts(unwind(s))).toEqual([]);
  });
  it('lights the crossed arch even when a single turn passes beyond it, and clips the tip at the frame', () => {
    let s = advance(blank, 'x', 500, 1);
    expect(nib(s)).toEqual({ x: 408, y: 209 });
    expect(s.bumped).toBe('x');
    expect(receipts(s)).toEqual(['pearl']);
    s = advance(s, 'x', -201, 2);
    s = advance(s, 'y', -140, 3);
    expect(receipts(s)).toEqual(['pearl', 'fan']);
    expect(nib(unwind(s))).toEqual({ x: 207, y: 209 });
    expect(receipts(unwind(s))).toEqual(['pearl']);
  });
  it('follows the length of the actual drawn route, including a reversed wheel and overlapping gestures', () => {
    let s = advance(blank, 'x', 48, 1);
    s = advance(s, 'x', -24, 1);
    s = advance(s, 'y', -48, 1);
    const points = drawing(s),
      lengths = routeLengths(points);
    expect(lengths).toEqual([0, 48, 72, 120]);
    expect(swim(points, lengths, 60)).toEqual({ x: 135, y: 209, facing: -1 });
    expect(swim(points, lengths, 96)).toEqual({ x: 123, y: 185, facing: 1 });
    expect(swim(points, lengths, 999)).toEqual({ x: 123, y: 161, facing: 1 });
    expect(drawing(unwind(s))).toEqual([start]);
  });
});
