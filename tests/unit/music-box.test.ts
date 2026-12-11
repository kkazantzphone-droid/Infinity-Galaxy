import { describe, expect, it } from 'vitest';
import {
  at,
  bit,
  crossings,
  emptyScore,
  fits,
  music,
  opening,
  socket,
  toothBend,
  wrapTurn,
  type Dancer,
  type State,
  type Track,
} from '../../src/ui/infinity-galaxy/music-box/cylinder';
const peg = (s: State, track: Track, slot: number) =>
  music(s, { type: 'peg', track, slot });
describe('Jori’s pegged cylinder', () => {
  it('plucks the correct axial teeth and rests on the empty beats through either seam', () => {
    const score = [1, 0, 6, 0, 0, 4];
    expect(crossings(score, 359, 422)).toEqual([
      { slot: 5, mask: 4 },
      { slot: 0, mask: 1 },
    ]);
    expect(crossings(score, 422, 301)).toEqual([
      { slot: 0, mask: 1 },
      { slot: 5, mask: 4 },
    ]);
    expect(crossings(score, 60, 120)).toEqual([{ slot: 1, mask: 0 }]);
    expect(crossings(score, -1, 0)).toEqual([{ slot: 5, mask: 4 }]);
    expect(wrapTurn(-345)).toBe(15);
  });
  it('brings each peg tip to its own raised spring and lets it jump free', () => {
    const score = [0, 5, 0, 0, 0, 0];
    for (const track of ['low', 'high'] as const) {
      const p = socket(track, 1, 120);
      expect(p.tipY).toBe(244);
      expect(toothBend(score, track, 120)).toBe(7);
      expect(toothBend(score, track, 105)).toBeCloseTo(
        socket(track, 1, 105).tipY - 237,
      );
      expect(toothBend(score, track, 121)).toBe(0);
    }
    expect(toothBend(score, 'mid', 120)).toBe(0);
    expect(socket('low', 1, 120).x).not.toBe(socket('high', 1, 120).x);
    expect(socket('high', 1, 181).visible).toBe(false);
  });
  it('recognises shifted or wrapped hop and tap phrases, allowing personal chords', () => {
    for (let s = 0; s < 6; s++) {
      const bird = emptyScore(),
        rabbit = emptyScore();
      bird[s] = bit.high | bit.mid;
      bird[(s + 2) % 6] = bit.high;
      rabbit[s] = bit.low;
      rabbit[(s + 1) % 6] = bit.low | bit.mid;
      expect(fits(bird, 'bird')).toBe(true);
      expect(fits(rabbit, 'rabbit')).toBe(true);
      bird[(s + 1) % 6] = bit.low;
      expect(fits(bird, 'bird')).toBe(false);
    }
  });
  it.each(['bird', 'rabbit'] as const)(
    'keeps %s first, demands an actual audition, and replays untouched peg arrangements',
    (first) => {
      let s = music(opening(), { type: 'choose', who: first });
      expect(music(s, { type: 'keep' }).result).toBe('need');
      const order: Dancer[] = [first, first === 'bird' ? 'rabbit' : 'bird'];
      for (const who of order) {
        const t = who === 'bird' ? 'high' : 'low';
        s = peg(peg(s, t, 1), t, who === 'bird' ? 3 : 2);
        s = peg(s, 'mid', 1);
        expect(music(s, { type: 'keep' }).result).toBe('try');
        s = music(s, { type: 'turn', to: 360 });
        expect(s.seen).toBe(63);
        s = music(s, { type: 'keep' });
      }
      expect(s.kept).toEqual(order);
      const saved = s.scores;
      s = music(s, { type: 'show' });
      expect(s.active).toBe(first);
      for (const who of order) {
        s = music(s, { type: 'choose', who });
        const played = music(s, { type: 'turn', to: 120 });
        expect(played.beat?.mask).toBe(at(saved[who], 1));
        expect(peg(played, 'high', 2)).toBe(played);
      }
    },
  );
  it('editing after listening requires the changed arrangement to be heard again', () => {
    let s = music(opening(), { type: 'turn', to: 360 });
    expect(s.seen).toBe(63);
    s = peg(s, 'low', 1);
    expect(s.seen).toBe(0);
    expect(peg(s, 'low', 1).scores.bird).toEqual(emptyScore());
    expect(music(s, { type: 'turn', to: NaN })).toBe(s);
  });
});
