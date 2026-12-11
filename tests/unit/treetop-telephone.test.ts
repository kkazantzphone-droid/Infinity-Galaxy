import { describe, expect, it } from 'vitest';
import {
  along,
  distance,
  opening,
  route,
  sender,
  tail,
  type Neighbour,
} from '../../src/ui/infinity-galaxy/treetop-telephone/cord';
import {
  initial,
  workshop,
} from '../../src/ui/infinity-galaxy/treetop-telephone/workshop';
describe('Pax’s tin-can lines', () => {
  it.each(['robin', 'mouse'] as const)(
    'uses the child’s real hanging length and contact for %s',
    (who) => {
      const line = opening(who),
        loose = route(line, who);
      expect(loose.travelled).toBeCloseTo(line.length, 0);
      expect(loose.outcome).toBe('slack');
      expect(loose.sag).toBeGreaterThan(45);
      expect(loose.stop).toBeLessThan(0.5);
      const wound = { ...line, length: 339 },
        caught = route(wound, who);
      expect(caught.outcome).toBe('twig');
      expect(caught.stop).toBeGreaterThan(0.38);
      expect(caught.stop).toBeLessThan(0.6);
      for (const x of [443, 482]) {
        const moved = { ...wound, end: { x, y: who === 'robin' ? 102 : 250 } },
          clear = route(moved, who);
        expect(clear.outcome).toBe('heard');
        expect(clear.stop).toBe(1);
        expect(along(clear, 0)).toEqual(sender);
        expect(distance(along(clear, 1), moved.end)).toBeLessThan(0.001);
        expect(tail({ ...moved, beats: 3 }, clear)).toBeCloseTo(1.34);
      }
    },
  );
  it('keeps independently chosen pitches and greetings for both neighbours and replays the right line', () => {
    let s = initial();
    for (const who of ['robin', 'mouse'] as Neighbour[]) {
      s = workshop(s, {
        type: 'place',
        p: who === 'robin' ? { x: 444, y: 112 } : { x: 481, y: 248 },
      });
      s = workshop(s, { type: 'turn', turns: -3 });
      s = workshop(s, { type: 'beats', value: who === 'robin' ? 3 : 2 });
      s = workshop(s, { type: 'send' });
      s = workshop(s, { type: 'step', by: 0.48 });
      expect(s.phase).toBe('sending');
      s = workshop(s, { type: 'step', by: 2 });
      expect(s.phase).toBe('heard');
      s = workshop(s, { type: who === 'robin' ? 'next' : 'show' });
    }
    expect(s.saved.robin).toEqual({
      end: { x: 444, y: 112 },
      length: 339,
      beats: 3,
    });
    expect(s.saved.mouse).toEqual({
      end: { x: 481, y: 248 },
      length: 339,
      beats: 2,
    });
    s = workshop(s, { type: 'play', who: 'robin' });
    s = workshop(s, { type: 'step', by: 1.2 });
    expect(s.playing).toBe('robin');
    s = workshop(s, { type: 'step', by: 0.2 });
    expect(s.playing).toBe(null);
    expect(workshop(s, { type: 'replay' })).toEqual(initial());
  });
  it('gives a child the same line back after an unsuccessful knock', () => {
    const rig = initial(),
      after = workshop(workshop(rig, { type: 'send' }), {
        type: 'step',
        by: 1,
      });
    expect(after.result).toBe('slack');
    expect(after.phase).toBe('rig');
    expect(after.line).toEqual(rig.line);
    expect(after.saved).toEqual({});
  });
});
