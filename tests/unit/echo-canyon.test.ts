import { describe, expect, it } from 'vitest';
import {
  birds,
  followEcho,
  homeOf,
  ledges,
  opening,
  possible,
  posts,
  range,
  traces,
  type EchoState,
  type Post,
} from '../../src/ui/infinity-galaxy/echo-canyon/ranges';
function call(s: EchoState, post: Post) {
  const sending = followEcho(s, { type: 'call', post });
  return followEcho(sending, { type: 'advance', fraction: 1 });
}
describe('Pipit’s echo ranges', () => {
  it('gives two real possible shelves from every single post, and one after a second independent range', () => {
    for (const shelf of ledges)
      for (const one of posts) {
        const first = [{ post: one, r: range(one, shelf) }];
        expect(possible(first)).toHaveLength(2);
        expect(possible(first)).toContain(shelf);
        for (const two of posts.filter((p) => p !== one))
          expect(
            possible([...first, { post: two, r: range(two, shelf) }]),
          ).toEqual([shelf]);
      }
  });
  it('preserves independent clues, rejects an ambiguous or empty search, and remembers either discovery order', () => {
    for (const order of [birds, [...birds].reverse()]) {
      let s = opening;
      for (const bird of order) {
        s = followEcho(s, { type: 'bird', bird });
        s = call(s, 'pine');
        s = call(s, 'pine');
        expect(s.result).toBe('same');
        const actual = homeOf(s, bird);
        s = followEcho(s, { type: 'look', site: actual });
        expect(s.result).toBe('mist');
        expect(traces(s, bird)).toHaveLength(1);
        s = call(s, 'arch');
        const wrong = ledges.find((v) => v !== actual) ?? 'east';
        s = followEcho(s, { type: 'look', site: wrong });
        expect(s.result).toBe('empty');
        s = followEcho(s, { type: 'look', site: actual });
        expect(s.found).toContain(bird);
      }
      expect(s.phase).toBe('ready');
      s = followEcho(s, { type: 'chorus' });
      expect(s.found).toEqual(order);
      const reset = followEcho(s, { type: 'replay' });
      expect(homeOf(reset, 'finch')).not.toBe(homeOf(s, 'finch'));
      expect(reset.found).toEqual([]);
    }
  });
  it('keeps the first bird’s measured circle when listening for the other', () => {
    let s = call(opening, 'shell');
    s = followEcho(s, { type: 'bird', bird: 'finch' });
    s = call(s, 'pine');
    expect(s.heard.swallow).toEqual(['shell']);
    expect(s.heard.finch).toEqual(['pine']);
  });
});
