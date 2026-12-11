import { describe, expect, it } from 'vitest';
import {
  arcLength,
  bed,
  chooseDoor,
  cloth,
  floor,
  height,
  invite,
  keep,
  lineY,
  peg,
  putBed,
  sagFor,
  slide,
  start,
  touches,
  walkToward,
} from '../../src/ui/infinity-galaxy/blanket-fort/drape';
describe('Penny’s draped blanket forts', () => {
  it('the same strip of cloth hangs deeper between closer chair backs at both peg heights', () => {
    for (const room of [0, 1] as const) {
      const initial = start(room),
        spread = slide(initial, 'left', 65),
        closer = slide(initial, 'left', 245);
      expect(sagFor(spread)).toBeLessThan(sagFor(initial));
      expect(sagFor(closer)).toBeGreaterThan(sagFor(initial));
      for (const s of [initial, spread, closer]) {
        const sag = sagFor(s);
        expect(arcLength(s, sag)).toBeCloseTo(cloth(room), 5);
        expect(lineY(s, 0, sag)).toBe(peg(room, 'left'));
        expect(lineY(s, 1, sag)).toBe(peg(room, 'right'));
      }
    }
  });
  it('the taller toy stops where its ears brush the hem until the doorway has enough clearance', () => {
    const s = start(1),
      stuck = invite(s);
    expect(stuck.note).toBe('brush');
    expect(stuck.guest).toBeGreaterThan(bed(s, s.seat));
    const sag = sagFor(s);
    expect(touches(s, stuck.guest, sag, s.door)).toBe(false);
    expect(touches(s, stuck.guest - 2, sag, s.door)).toBe(true);
    const roomy = slide(slide(s, 'left', 64), 'right', 521),
      inBed = invite(roomy);
    expect(inBed.phase).toBe('cosy');
    expect(inBed.guest).toBeCloseTo(bed(roomy, roomy.seat), 8);
    expect(lineY(roomy, roomy.seat, sagFor(roomy)) + 3).toBeLessThan(
      floor - height(1),
    );
  });
  it('a continuous walk cannot cross a low middle, and the cushion and opposite entry lead to the child’s real spot', () => {
    const s = start(),
      left = walkToward(s, s.right + 20),
      right = walkToward(chooseDoor(s, 'right'), s.left - 20);
    expect(left.note).toBe('brush');
    expect(right.note).toBe('brush');
    expect(left.guest).toBeLessThan(right.guest);
    const wide = slide(s, 'right', 520),
      personal = putBed(chooseDoor(wide, 'right'), bed(wide, 0.64)),
      inside = invite(personal);
    expect(inside.phase).toBe('cosy');
    expect(inside.seat).toBeCloseTo(0.64, 8);
    expect(inside.guest).toBeCloseTo(bed(wide, 0.64), 8);
  });
  it('a chair cannot stretch the blanket past its full length and both houses keep their personal roof and illuminated guest', () => {
    const far = slide(start(), 'left', -200);
    expect(far.note).toBe('tight');
    expect(far.right - far.left).toBeLessThan(cloth(0));
    const first = invite(putBed(far, bed(far, 0.32)));
    expect(first.phase).toBe('cosy');
    const second = keep(first);
    const next = invite(
      putBed(
        slide(second, 'right', 542),
        bed(slide(second, 'right', 542), 0.68),
      ),
    );
    expect(next.phase).toBe('cosy');
    const end = keep(next);
    expect(end.phase).toBe('party');
    expect(end.saved.map((h) => h.door)).toEqual(['left', 'right']);
    expect(end.saved[0]?.sag).toBe(sagFor(first));
    expect(end.saved[1]?.sag).toBe(sagFor(next));
    expect(end.saved[0]?.guest).not.toBe(end.saved[1]?.guest);
    expect(keep(end)).toBe(end);
  });
});
