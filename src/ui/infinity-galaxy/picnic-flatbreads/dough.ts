import { stencil } from './cutters';
export { stencil } from './cutters';
export const width = 31,
  height = 17,
  rest = { x: 15, y: 8 };
export type Point = { x: number; y: number };
export type Shape = 'leaf' | 'bird';
export type Axis = 'x' | 'y';
export interface Sheet {
  dough: number[];
  berry: number[];
}
export interface Pin extends Point {
  axis: Axis;
  turns: number;
}
export interface Cutter extends Point {
  quarter: number;
}
export interface PicnicBread {
  shape: Shape;
  sheet: Sheet;
  cut: Cutter;
  pieces: number[];
  fractions: number[];
  remaining: Sheet;
}
export const cell = (x: number, y: number) => y * width + x;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const point = (p: Point) => ({
  x: clamp(Math.round(p.x), 0, width - 1),
  y: clamp(Math.round(p.y), 0, height - 1),
});
export function lump(shape: Shape): Sheet {
  const dough: number[] = [],
    berry: number[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const dx = (x - rest.x) / (shape === 'leaf' ? 4.8 : 5.2),
        dy = (y - rest.y) / (shape === 'leaf' ? 3.9 : 3.7);
      const h = 3.5 * Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
      dough.push(h);
      const fleck = (x * 17 + y * 23 + x * y * 3) % 13;
      berry.push(h * (fleck < 3 ? 0.54 : fleck < 7 ? 0.16 : 0.015));
    }
  return { dough, berry };
}
export const firstPin = (): Pin => ({ ...rest, axis: 'x', turns: 0 });
export const firstCut = (): Cutter => ({ ...rest, quarter: 0 });
export function roll(
  sheet: Sheet,
  pin: Pin,
  destination: Point,
): { sheet: Sheet; pin: Pin } {
  const to = point(destination),
    delta = to[pin.axis] - pin[pin.axis];
  if (!delta) return { sheet, pin: { ...pin, ...to } };
  const out = { dough: [...sheet.dough], berry: [...sheet.berry] },
    len = Math.abs(delta),
    dir = Math.sign(delta);
  // The wooden cylinder presses a stripe across its width. Dough and embedded
  // fruit pressed from a cell fill the adjoining sheet on either side of it.
  function flatten(x: number, y: number) {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const source = cell(x, y),
      amount = out.dough[source] ?? 0,
      excess = amount - 0.92;
    if (excess < 0.00001) return;
    const pigment = (out.berry[source] ?? 0) / amount;
    function transfer(step: number, target: number) {
      for (let j = 1; target > 0.00001; j++) {
        const nx = x + (pin.axis === 'x' ? j * step : 0),
          ny = y + (pin.axis === 'y' ? j * step : 0);
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) break;
        const i = cell(nx, ny),
          received = Math.min(target, Math.max(0, 1.32 - (out.dough[i] ?? 0)));
        if (!received) continue;
        out.dough[i] = (out.dough[i] ?? 0) + received;
        out.berry[i] = (out.berry[i] ?? 0) + received * pigment;
        out.dough[source] = (out.dough[source] ?? 0) - received;
        out.berry[source] = (out.berry[source] ?? 0) - received * pigment;
        target -= received;
      }
      return target;
    }
    const left = transfer(dir, excess * 0.63);
    const back = transfer(-dir, excess * 0.37 + left);
    if (back > 0.00001) transfer(dir, back);
  }
  for (let i = 0; i <= len; i++) {
    const x = Math.round(pin.x + ((to.x - pin.x) * i) / len),
      y = Math.round(pin.y + ((to.y - pin.y) * i) / len);
    for (let offset = -3; offset <= 3; offset++)
      flatten(
        x + (pin.axis === 'y' ? offset : 0),
        y + (pin.axis === 'x' ? offset : 0),
      );
  }
  return { sheet: out, pin: { ...pin, ...to, turns: pin.turns + delta / 5.5 } };
}
export function fits(
  shape: Shape,
  sheet: Sheet,
  cut: Cutter,
): 'thin' | 'thick' | 'ready' {
  let high = false;
  for (const { x, y } of stencil(shape, cut)) {
    const depth = sheet.dough[cell(x, y)] ?? 0;
    if (x < 0 || x >= width || y < 0 || y >= height || depth < 0.42)
      return 'thin';
    if (depth > 1.46) high = true;
  }
  return high ? 'thick' : 'ready';
}
export function lift(
  shape: Shape,
  sheet: Sheet,
  cut: Cutter,
): PicnicBread | null {
  if (fits(shape, sheet, cut) !== 'ready') return null;
  const portions = stencil(shape, cut),
    pieces = portions.map((p) => cell(p.x, p.y)),
    fractions = portions.map((p) => p.fraction),
    remaining = { dough: [...sheet.dough], berry: [...sheet.berry] };
  for (const { x, y, fraction } of portions) {
    const i = cell(x, y);
    remaining.dough[i] = (sheet.dough[i] ?? 0) * (1 - fraction);
    remaining.berry[i] = (sheet.berry[i] ?? 0) * (1 - fraction);
  }
  return { shape, sheet, cut: { ...cut }, pieces, fractions, remaining };
}
