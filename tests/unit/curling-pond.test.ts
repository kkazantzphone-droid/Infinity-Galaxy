import { describe, it, expect } from 'vitest';
import {
  advance,
  begin,
  configure,
  distance,
  houses,
  inHouse,
  inspect,
  keep,
  launch,
  polish,
  polishAt,
  position,
  retry,
  sweepHere,
  type Ice,
  type Lane,
} from '../../src/ui/infinity-galaxy/curling-pond/ice';
const finish = (s: Ice) => advance(launch(s), 150);
describe('Demi’s two frozen lanes', () => {
  it('the same push stops short on rough ice; the chosen swept patch reduces friction only on contact', () => {
    const base = begin(),
      rough = finish(base),
      side = finish(polish(base, { x: 120, y: 226 }, { x: 195, y: 226 })),
      swept = finish(sweepHere(base));
    expect(side.trail).toEqual(rough.trail);
    expect(distance(position(rough), houses[0])).toBeGreaterThan(50);
    expect(position(swept).x - position(rough).x).toBeGreaterThan(60);
    expect(swept.trail.some((f) => f.polish === 1)).toBe(true);
    const i = swept.trail.findIndex((f) => f.polish > 0);
    expect(swept.trail.slice(0, i)).toEqual(rough.trail.slice(0, i));
    expect(swept.trail[i]?.speed).toBeGreaterThan(rough.trail[i]?.speed ?? 10);
    expect(inHouse(swept)).toBe(true);
  });
  it('delivers either stone without a timed action; between glides the ice and momentum are unchanged until the next step', () => {
    for (const lane of [0, 1] as const) {
      const first = advance(launch(begin(lane)), 6);
      const paused = sweepHere(first);
      expect(position(paused)).toEqual(position(first));
      const later = advance(paused, 100),
        early = finish(sweepHere(begin(lane)));
      expect(later.trail).toEqual(early.trail);
      expect(inHouse(later)).toBe(true);
      expect(later.trail.at(-1)?.speed).toBe(0);
      expect(advance(later, 10)).toBe(later);
      expect(Math.sign(position(later).spin)).toBe(lane === 0 ? 1 : -1);
    }
  });
  it('has a soft brush edge and a swept segment including both rounded ends', () => {
    const strokes = [{ a: { x: 50, y: 90 }, b: { x: 100, y: 90 } }];
    expect(polishAt({ x: 83, y: 90 }, strokes)).toBe(1);
    expect(polishAt({ x: 83, y: 110 }, strokes)).toBeCloseTo(0.5);
    expect(polishAt({ x: 116, y: 90 }, strokes)).toBeCloseTo(0.9);
    expect(polishAt({ x: 126, y: 90 }, strokes)).toBe(0);
  });
  it('retains the missed path while a different push produces a distinct successful trail', () => {
    const rough = finish(begin()),
      reset = retry(rough),
      s = configure(reset, -11, 8);
    expect(keep(rough)).toBe(rough);
    expect(reset.previous).toEqual(rough.trail);
    expect(reset.strokes).toEqual([]);
    expect(inHouse(finish(sweepHere(s)))).toBe(true);
    expect(position(finish(sweepHere(s)))).not.toEqual(
      position(finish(sweepHere(begin()))),
    );
  });
  it('keeps the two personal curves, actual swept patches, angle and power for postcard replay', () => {
    const r0 = finish(sweepHere(begin())),
      next = keep(r0),
      r1 = finish(sweepHere(next)),
      album = keep(r1);
    expect(album.phase).toBe('lodge');
    for (const lane of [0, 1] as Lane[]) {
      const r = lane ? r1 : r0,
        card = album.kept[lane];
      expect(card).toEqual({
        lane,
        trail: r.trail,
        strokes: r.strokes,
        angle: r.angle,
        power: r.power,
      });
      expect(inspect(album, lane, 1).at).toBe(1);
      expect(inspect(album, lane, 999).at).toBe(r.trail.length);
    }
    expect(album.kept[0]?.trail).not.toEqual(album.kept[1]?.trail);
    expect(begin().kept).toEqual([]);
  });
});
