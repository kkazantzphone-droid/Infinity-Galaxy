import { describe, it, expect } from 'vitest';
import {
  across,
  file,
  peek,
  relief,
  rubbed,
  start,
  sweep,
  tuck,
  type Field,
} from '../../src/ui/infinity-galaxy/leaf-rubbings/field';
const placed = () => tuck(start(), { x: 285, y: 216 });
function drawn(s: Field) {
  let n = s;
  for (let i = 0; i < 5; i++) n = across(n);
  return n;
}
describe('leaf relief and wax', () => {
  it('keeps the first wax mark through a long continuous rubbing and puts it in the book', () => {
    let s = sweep(placed(), { x: 76, y: 98 }, { x: 106, y: 98 });
    const first = s.sheet.flats[0];
    for (let i = 0; i < 120; i++)
      s = sweep(s, { x: 180 + i, y: 207 }, { x: 181 + i, y: 207 });
    expect(s.sheet.flats).toHaveLength(2);
    expect(s.sheet.flats[0]).toEqual(first);
    expect(file(drawn(s)).pages[0]?.flats[0]).toEqual(first);
  });
  it('uses the child’s real placement and holds each whole leaf on the paper', () => {
    expect(tuck(start(), { x: 0, y: 0 }).phase).toBe('place');
    expect(tuck(start(), { x: 75, y: 90 }).sheet.centre).toEqual({
      x: 169,
      y: 170,
    });
    expect(tuck(start(), { x: 371, y: 238 }).sheet.centre).toEqual({
      x: 371,
      y: 238,
    });
  });
  it('a sweep on flat paper leaves just a wax trail, and lifting the corner leaves the work intact', () => {
    const s = placed(),
      b = sweep(s, { x: 76, y: 99 }, { x: 117, y: 99 });
    expect(b.note).toBe('bare');
    expect(b.sheet.marks).toEqual(s.sheet.marks);
    expect(b.sheet.flats).toHaveLength(1);
    const a = peek(b);
    expect(sweep(a, { x: 241, y: 210 }, { x: 350, y: 248 })).toBe(a);
    expect(peek(a).sheet).toBe(b.sheet);
  });
  it('shading width and repeated pressure change the deposited pigment only along crossed veins', () => {
    const s = placed(),
      a = { x: 184, y: 208 },
      b = { x: 386, y: 208 };
    const side = sweep(s, a, b),
      tip = sweep({ ...s, tool: 'tip' }, a, b);
    const touched = (st: Field) =>
      st.sheet.marks.filter((g) => g.plum > 0).length;
    expect(touched(side)).toBeGreaterThan(touched(tip) * 3);
    const both = sweep({ ...side, wax: 'teal' }, a, b);
    expect(both.sheet.marks.some((m) => m.plum > 0 && m.teal > 0)).toBe(true);
    expect(both.sheet.marks.filter((m) => m.plum > 0)).toHaveLength(
      touched(side),
    );
    expect(file(side).phase).toBe('rub');
  });
  it('files the two actual coloured impressions and rejects colouring only one local patch', () => {
    let stuck = placed();
    for (let i = 0; i < 12; i++)
      stuck = sweep(stuck, { x: 285, y: 201 }, { x: 284, y: 203 });
    expect(rubbed(stuck.sheet)).toBe(false);
    const a = drawn(placed()),
      b = file(a);
    expect(b.phase).toBe('place');
    expect(b.pages[0]).toBe(a.sheet);
    const c = drawn({ ...tuck(b, { x: 348, y: 229 }), wax: 'teal' }),
      end = file(c);
    expect(end.phase).toBe('book');
    expect(end.pages[1]).toBe(c.sheet);
    expect(end.pages.map((p) => p.leaf)).toEqual(['maple', 'beech']);
    expect(relief.beech.length).not.toBe(relief.maple.length);
  });
});
