export type Stage = 0 | 1;
export const foods = ['pea', 'carrot', 'mushroom'] as const;
export type Food = (typeof foods)[number];
export type Point = { x: number; y: number };
export type Portion = Point & { kind: Food };
export type Parcel = {
  stage: Stage;
  portions: Portion[];
  folded: boolean;
  pinches: number[];
};
export const clip = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
export const fresh = (stage: Stage): Parcel => ({
  stage,
  portions: [],
  folded: false,
  pinches: [],
});
export function wrapper(stage: Stage) {
  return { x: 233, y: 203, rx: stage ? 139 : 119, ry: stage ? 97 : 85 };
}
export const servings = (s: Stage) => s + 1;
export const halfPinch = (s: Stage) => (s ? 0.115 : 0.145);
export function tuck(w: Parcel, kind: Food, spot: Point): Parcel {
  if (w.folded) return w;
  const { x, y, rx, ry } = wrapper(w.stage);
  const region =
    ((spot.x - x) / (rx * 0.69)) ** 2 +
    ((spot.y - y + ry * 0.34) / (ry * 0.32)) ** 2;
  if (region > 1) return w;
  const other = w.portions.filter((p) => p.kind !== kind);
  if (
    other.length >= servings(w.stage) ||
    other.some((p) => Math.hypot(p.x - spot.x, p.y - spot.y) < 27)
  )
    return w;
  return { ...w, portions: [...other, { ...spot, kind }] };
}
export function automaticSpot(w: Parcel, kind: Food): Point {
  const { x, y, ry } = wrapper(w.stage);
  const existing = w.portions.find((p) => p.kind === kind);
  if (existing) return existing;
  const center = { x, y: y - ry * 0.34 };
  if (!w.stage) return center;
  for (const shift of [-45, 45, 0, -65, 65]) {
    const here = { ...center, x: x + shift };
    if (w.portions.every((p) => Math.hypot(p.x - here.x, p.y - here.y) >= 27))
      return here;
  }
  return center;
}
export const fold = (w: Parcel): Parcel =>
  !w.folded && w.portions.length === servings(w.stage)
    ? { ...w, folded: true }
    : w;
export function holes(w: Parcel): [number, number][] {
  const h = halfPinch(w.stage),
    ends = 0.05,
    open: [number, number][] = [];
  let edge = ends;
  for (const k of [...w.pinches].sort((a, b) => a - b)) {
    const lo = Math.max(ends, k - h),
      hi = Math.min(1 - ends, k + h);
    if (lo > edge + 0.0001) open.push([edge, lo]);
    edge = Math.max(edge, hi);
  }
  if (edge < 1 - ends - 0.0001) open.push([edge, 1 - ends]);
  return open;
}
export function nearestOpen(w: Parcel) {
  const gap = holes(w).sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
  return gap ? (gap[0] + gap[1]) / 2 : null;
}
export function pinch(w: Parcel, at: number): Parcel {
  if (!w.folded || !Number.isFinite(at)) return w;
  const q = clip(at, 0.05, 0.95);
  if (
    w.pinches.some((p) => Math.abs(p - q) < 0.022) ||
    !holes(w).some(
      ([a, b]) =>
        Math.min(q + halfPinch(w.stage), b) >
        Math.max(q - halfPinch(w.stage), a) + 0.004,
    )
  )
    return w;
  return { ...w, pinches: [...w.pinches, q] };
}
export const ready = (w: Parcel) => w.folded && holes(w).length === 0;
export function rim(w: Parcel, q: number, f: number): Point {
  const { x, y, rx, ry } = wrapper(w.stage),
    t = Math.PI * clip(q, 0, 1),
    h = Math.sin(t),
    a = Math.PI * clip(f, 0, 1);
  const sealed =
    w.pinches.some((p) => Math.abs(p - q) <= halfPinch(w.stage)) ||
    q <= 0.05 ||
    q >= 0.95;
  const slack = sealed ? 0 : (6 + 5 * h) * h;
  return {
    x: x - rx * Math.cos(t),
    y: y + ry * h * Math.cos(a) - ry * h * 0.32 * Math.sin(a) + slack * f,
  };
}
export function edgeAt(s: Stage, p: Point): number {
  const { x, y, rx, ry } = wrapper(s);
  return clip(Math.atan2((y - p.y) / ry, (x - p.x) / rx) / Math.PI, 0, 1);
}
export const rack: Record<Food, Point> = {
  pea: { x: 459, y: 61 },
  carrot: { x: 459, y: 153 },
  mushroom: { x: 459, y: 245 },
};
