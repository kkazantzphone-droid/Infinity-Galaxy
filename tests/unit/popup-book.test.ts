import { describe, expect, it } from 'vitest';
import {
  armLength,
  bind,
  dir,
  distance,
  eyes,
  mechanism,
  opening,
  pages,
  slots,
  works,
  type Action,
  type Book,
  type Eye,
  type Page,
  type Slot,
} from '../../src/ui/infinity-galaxy/popup-book/linkage';

function linked(s: Book, page: Page, slot: Slot, eye: Eye) {
  return bind(s, { type: 'link', page, slot, eye });
}
const sequence = (s: Book, ...actions: Action[]) => actions.reduce(bind, s);
describe('Beto’s paper crank and sliding tab', () => {
  it('keeps the physical strip length, pivot-to-hole length and sliding pin line for every assembly throughout the pull', () => {
    for (const page of pages)
      for (const slot of slots)
        for (const eye of eyes) {
          const rig = linked(opening, page, slot, eye).rigs[page],
            home = mechanism(page, rig);
          expect(home.turn).toBeCloseTo(0, 8);
          if (!home.a) throw new Error('Missing pin on a connected page');
          for (let i = 0; i <= 100; i++) {
            const t = i / 100,
              g = mechanism(page, { ...rig, t });
            if (!g.a || !g.b) throw new Error('Missing end of the strip');
            expect(distance(g.a, g.b)).toBeCloseTo(home.length, 8);
            expect(Math.hypot(g.b.x, g.b.y)).toBeCloseTo(armLength[eye], 8);
            expect(g.a.y).toBe(home.a.y);
            expect(g.a.x - home.a.x).toBeCloseTo(dir(page) * 80 * t, 8);
          }
        }
  });
  it('leaves weak linkages playable and permits different successful throws on both animals', () => {
    for (const page of pages) {
      const short = page === 'bird' ? 'moon' : 'sun',
        long = page === 'bird' ? 'sun' : 'moon';
      const pulled = (slot: Slot, eye: Eye) =>
        bind(linked(opening, page, slot, eye), { type: 'slide', page, t: 1 });
      const weak = pulled(short, 'near'),
        wide = pulled(long, 'middle'),
        other = pulled(short, 'far');
      expect(weak.result).toBe('twitch');
      expect(bind(weak, { type: 'keep' }).rigs[page].kept).toBe(false);
      expect(bind(weak, { type: 'remove' }).rigs[page]).toEqual(
        opening.rigs[page],
      );
      for (const s of [wide, other])
        expect(works(page, s.rigs[page])).toBe(true);
      expect(
        Math.abs(
          mechanism(page, wide.rigs[page]).turn -
            mechanism(page, other.rigs[page]).turn,
        ),
      ).toBeGreaterThan(15);
    }
  });
  it('retains independently chosen pins and moves either saved page without changing the other', () => {
    let s = bind(opening, { type: 'eye', page: 'bear', eye: 'far' });
    expect(s.result).toBe('attach');
    s = bind(s, { type: 'miss', page: 'bear' });
    expect(s.rigs.bear.eye).toBe('far');
    s = sequence(
      s,
      { type: 'slot', page: 'bear', slot: 'sun' },
      { type: 'slide', page: 'bear', t: 1 },
      { type: 'keep' },
    );
    expect(s.page).toBe('bird');
    s = sequence(
      s,
      { type: 'link', page: 'bird', slot: 'sun', eye: 'middle' },
      { type: 'slide', page: 'bird', t: 1 },
      { type: 'keep' },
    );
    expect(s.phase).toBe('ready');
    const show = bind(s, { type: 'open' });
    expect(show.rigs.bear).toEqual({
      eye: 'far',
      slot: 'sun',
      t: 0,
      tested: true,
      kept: true,
    });
    expect(show.rigs.bird).toEqual({
      eye: 'middle',
      slot: 'sun',
      t: 0,
      tested: true,
      kept: true,
    });
    const moved = bind(show, { type: 'slide', page: 'bear', t: 0.63 });
    expect(moved.rigs.bear.t).toBe(0.63);
    expect(moved.rigs.bird).toBe(show.rigs.bird);
    expect(bind(moved, { type: 'remove' })).toBe(moved);
    expect(bind(moved, { type: 'replay' })).toBe(opening);
  });
});
