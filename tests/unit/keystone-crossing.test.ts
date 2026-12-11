import { describe, expect, it } from 'vitest';
import {
  arch,
  base,
  catchY,
  compression,
  dimensions,
  face,
  fitsVisitor,
  openHeight,
  opening,
  parts,
  pieceNumber,
  racks,
  seat,
  shape,
  stonePose,
  type Cap,
  type Part,
  type State,
  type Visitor,
} from '../../src/ui/infinity-galaxy/keystone-crossing/arch';
const place = (s: State, p: Part) =>
  arch(s, { type: 'place', p, point: seat(s.active, pieceNumber[p]) });
describe('Marnie’s voussoirs and stream visitors', () => {
  it.each(['ducks', 'heron'] as const)(
    'has edge-to-edge bearings and an internal compressive route on the %s arch',
    (v) => {
      for (const cap of ['sun', 'fern'] as Cap[]) {
        let s = arch(arch(opening(), { type: 'choose', v }), {
          type: 'cap',
          cap,
        });
        s = place(place(place(s, 'right'), 'left'), 'key');
        const b = s.builds[v],
          line = compression(v, b);
        expect(line?.length).toBe(6);
        for (let i = 0; i < 6; i++) {
          const [a, z] = face(v, i),
            p = line?.[i];
          expect(p).toBeDefined();
          if (!p) throw Error('missing contact');
          const dx = z.x - a.x,
            dy = z.y - a.y,
            along = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx ** 2 + dy ** 2);
          expect(along).toBeGreaterThanOrEqual(0);
          expect(along).toBeLessThanOrEqual(1);
          expect(Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx)).toBeLessThan(
            0.001,
          );
        }
        const q = seat(v, 2);
        expect(
          compression(v, {
            ...b,
            at: { ...b.at, key: { x: q.x + 4, y: q.y } },
          }),
        ).toBeNull();
        for (const p of parts)
          expect(stonePose(v, b, p, 1, true)).toEqual(
            stonePose(v, b, p, 0, true),
          );
      }
    },
  );
  it('tips a disconnected shoulder onto the ledge and raises the same stone for another try', () => {
    const s = place(opening(), 'left'),
      b = s.builds.ducks,
      t = seat('ducks', 1),
      p = stonePose('ducks', b, 'left', 1, false),
      a = (p.tilt * Math.PI) / 180;
    const under = Math.max(
      ...shape('ducks', 1, b.cap).map(
        (q) => p.y + (q.x - t.x) * Math.sin(a) + (q.y - t.y) * Math.cos(a),
      ),
    );
    expect(under).toBeCloseTo(catchY);
    expect(p.tilt).toBeGreaterThan(0);
    const failed = arch(s, { type: 'drop', amount: 1 });
    expect(failed.result).toBe('slip');
    expect(failed.builds.ducks.at.left).toEqual(t);
    const raised = arch(failed, { type: 'drop', amount: 0 });
    expect(raised.builds).toBe(s.builds);
    expect(
      arch(raised, { type: 'place', p: 'left', point: racks.left }).builds.ducks
        .at.left,
    ).toBeNull();
  });
  it('distinguishes actual crown height and family width', () => {
    expect(openHeight('ducks', 0)).toBeCloseTo(55);
    expect(openHeight('heron', 0)).toBeCloseTo(100);
    expect(dimensions('ducks').cy).toBeGreaterThan(base);
    expect(fitsVisitor('ducks', 'ducks')).toBe(true);
    expect(fitsVisitor('ducks', 'heron')).toBe(false);
    expect(fitsVisitor('heron', 'heron')).toBe(true);
    expect(fitsVisitor('heron', 'ducks')).toBe(false);
    expect(openHeight('heron', 90)).toBe(0);
  });
  it.each(['ducks', 'heron'] as const)(
    'keeps %s first and retains distinct caps and independently operated visitors',
    (first) => {
      let s = arch(opening(), { type: 'choose', v: first });
      const order: Visitor[] = [first, first === 'ducks' ? 'heron' : 'ducks'];
      for (const [index, v] of order.entries()) {
        expect(s.active).toBe(v);
        s = arch(s, { type: 'cap', cap: index ? 'sun' : 'fern' });
        for (const p of parts) s = place(s, p);
        expect(arch(s, { type: 'keep' }).result).toBe('try');
        s = arch(arch(s, { type: 'drop', amount: 1 }), { type: 'keep' });
      }
      expect(s.held).toEqual(order);
      const saved = s.builds;
      s = arch(s, { type: 'visit' });
      s = arch(s, { type: 'travel', step: 0.75 });
      s = arch(s, { type: 'choose', v: order[1] ?? 'heron' });
      s = arch(s, { type: 'travel', step: 0.25 });
      expect(s.visits[first]).toBe(0.75);
      expect(s.builds).toBe(saved);
      expect(s.builds[first].cap).toBe('fern');
      expect(arch(s, { type: 'reset' }).held).toEqual([]);
    },
  );
});
