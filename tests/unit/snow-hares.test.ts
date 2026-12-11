import { describe, expect, it } from 'vitest';
import {
  collar,
  keep,
  joins,
  nudge,
  powder,
  radius,
  roll,
  scarf,
  start,
  style,
} from '../../src/ui/infinity-galaxy/snow-hares/snow';
describe('Alma rolls two snow hares', () => {
  it('the ball picks up only the powder its contact surface reaches, accounting for every patch once', () => {
    const initial = start(),
      s = roll(initial, { x: 490, y: 190 });
    const sites = powder(0);
    expect(s.snow).toBeGreaterThan(0);
    expect(s.harvest.length).toBeGreaterThan(6);
    expect(s.snow).toBe(
      sites
        .filter((p) => s.harvest.includes(p.id))
        .reduce((n, p) => n + p.volume, 0),
    );
    expect(new Set(s.harvest).size).toBe(s.harvest.length);
    expect(radius(s.snow) ** 3 - 19 ** 3).toBeCloseTo(s.snow, 6);
    expect(s.turn).toBeGreaterThan(5);
    expect(s.snow).toBeLessThan(sites.reduce((v, p) => v + p.volume, 0));
  });
  it('a continuous straight pull picks up the same material under sparse and dense pointer events', () => {
    let split = start();
    const s = split,
      end = { x: 514, y: 129 };
    for (let n = 1; n <= 114; n++)
      split = roll(split, {
        x: s.p.x + ((end.x - s.p.x) * n) / 114,
        y: s.p.y + ((end.y - s.p.y) * n) / 114,
      });
    const direct = roll(s, end);
    expect(split.harvest).toEqual(direct.harvest);
    expect(split.snow).toBe(direct.snow);
    expect(split.turn).toBeCloseTo(direct.turn, 8);
    expect(split.p).toEqual(direct.p);
  });
  it('retracing a cleared patch leaves it bare while a new lane gathers fresh powder', () => {
    const startAt = { x: 170, y: 172 },
      end = { x: 465, y: 172 };
    let s = roll(roll(start(), startAt), end);
    // The return pass can gather fresh snow beside the now wider ball.
    // Clear the whole contact width before measuring a truly bare return.
    for (let i = 0; i < 5; i++) s = roll(roll(s, startAt), end);
    const empty = roll(s, startAt);
    expect(empty.snow).toBe(s.snow);
    expect(empty.note).toBe('bare');
    const fresh = roll(empty, { x: 210, y: 325 });
    expect(fresh.snow).toBeGreaterThan(s.snow);
  });
  it('a too-small sphere keeps its snow, the scarves fit different circumferences and both hares retain personal traces', () => {
    const first = scarf(start());
    expect(first.note).toBe('small');
    expect(first.phase).toBe('roll');
    expect(first.p).toEqual(joins[0]);
    const grow = scarf(roll(first, { x: 485, y: 138 }));
    expect(radius(grow.snow)).toBeGreaterThanOrEqual(collar(0));
    expect(grow.phase).toBe('ears');
    const next = keep(style(grow, 'leaves'));
    expect(next.garden).toBe(1);
    expect(next.snow).toBe(0);
    const two = scarf(roll(roll(next, { x: 102, y: 159 }), { x: 196, y: 329 }));
    expect(two.phase).toBe('ears');
    const end = keep(style(two, 'twigs'));
    expect(end.phase).toBe('party');
    expect(end.hares.map((h) => h.ears)).toEqual(['leaves', 'twigs']);
    expect(end.hares[0]?.trail).toBe(grow.trail);
    expect(end.hares[1]?.harvest).toBe(two.harvest);
    expect(end.hares[0]?.snow).not.toBe(end.hares[1]?.snow);
    expect(nudge(end, 'left')).toBe(end);
    expect(keep(end)).toBe(end);
  });
});
