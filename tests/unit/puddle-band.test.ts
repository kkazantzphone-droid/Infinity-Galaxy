import { describe, expect, it } from 'vitest';
import {
  append,
  audible,
  begin,
  cueAt,
  empty,
  floor,
  helper,
  period,
  qualifies,
  resting,
  travel,
  type Beat,
  type Point,
  type Stroke,
} from '../../src/ui/infinity-galaxy/puddle-band/conduct';
function sweep(pts: Point[]) {
  let s: Stroke = begin(resting);
  const hits = [];
  for (const p of pts) {
    const r = travel(s, p);
    s = r.next;
    if (r.hit) hits.push(r.hit);
  }
  return { s, hits };
}
describe('Pia’s conducting stroke', () => {
  it('ignores a sideways swipe and a downward swing without preparation', () => {
    for (const ps of [
      [
        { x: 210, y: 300 },
        { x: 450, y: 302 },
      ],
      [{ x: 318, y: 326 }],
      [
        { x: 220, y: 260 },
        { x: 220, y: 290 },
      ],
    ])
      expect(sweep(ps).hits).toEqual([]);
  });
  it.each([
    [220, 231, 'frog'],
    [320, 184, 'both'],
    [435, 157, 'bird'],
  ] as const)(
    'at x=%s a completed lifted stroke physically crosses the beat line once',
    (x, y, voice) => {
      const a = sweep([
        { x, y },
        { x, y: floor - 1 },
      ]);
      expect(a.s.prepared).toBe(true);
      expect(a.hits).toHaveLength(0);
      const down = travel(a.s, { x, y: 283 });
      expect(down.hit).toEqual({ voice, amplitude: floor - y, x, peakY: y });
      for (const pt of [
        { x, y: 290 },
        { x, y: 226 },
        { x, y: 291 },
      ])
        expect(travel(down.next, pt).hit).toBeNull();
    },
  );
  it('permits a musician cue at the top and freezes it during the falling stroke', () => {
    const r = sweep([
      { x: 325, y: 181 },
      { x: 420, y: 182 },
      { x: 320, y: 220 },
      { x: 254, y: 289 },
    ]);
    expect(r.hits[0]).toEqual({
      voice: 'bird',
      amplitude: 99,
      x: 420,
      peakY: 181,
    });
    expect(cueAt(270)).toBe('both');
    expect(cueAt(370)).toBe('both');
  });
  it('keeps elapsed time and gently bounds very fast or slow input', () => {
    expect(period(1800, 920, 550)).toBe(880);
    expect(period(1020, 1000, 550)).toBe(350);
    expect(period(5000, 1000, 550)).toBe(2000);
    expect(period(5000, null, 1200)).toBe(1200);
  });
  it('preserves both pictures, rests, timing and marked amplitude in two independent drafts', () => {
    const tunes = empty(),
      rest = helper('rest', 104, 1200);
    for (const lead of ['frog', 'bird'] as const) {
      expect(append([], lead, rest)).toEqual([]);
      const solo = helper(lead, 44, 550),
        duet = { ...helper('both', 104, 860), x: 337, peakY: 176 };
      for (const b of [solo, rest, duet])
        tunes[lead] = append(tunes[lead], lead, b);
      expect(qualifies(tunes[lead], lead)).toBe(true);
      expect(qualifies([solo, duet], lead)).toBe(false);
      expect(qualifies([solo, rest], lead)).toBe(false);
      expect(tunes[lead][2]).toBe(duet);
      expect(tunes[lead].map((beat) => beat.interval)).toEqual([
        550, 1200, 860,
      ]);
      expect(audible(rest, lead)).toBe(false);
      expect(audible(duet, lead)).toBe(true);
    }
    expect(tunes.frog[0]?.voice).not.toBe(tunes.bird[0]?.voice);
    const full: Beat[] = [...tunes.frog, rest, rest];
    expect(append(full, 'frog', rest)).toBe(full);
  });
});
