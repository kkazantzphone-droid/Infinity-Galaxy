export type Stage = 0 | 1;
export type Branch = 'fixed' | 'slide';
export type P = { x: number; y: number };
export const split = { x: 245, y: 95 },
  join = { x: 245, y: 195 },
  radius = (join.y - split.y) / 2,
  fixed = 128,
  min = 293,
  max = 415,
  speed = 260;
export const wavelengths = [90, 72] as const;
export const startSlide = (stage: Stage) => (stage ? 362 : 340);
export const clip = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
export const length = (centre: number) =>
  2 * Math.abs(centre - split.x) + Math.PI * radius;
export function route(side: Branch, slide: number, distance: number) {
  const bend = side === 'fixed' ? fixed : slide,
    sign = side === 'fixed' ? -1 : 1,
    straight = Math.abs(bend - split.x),
    arc = Math.PI * radius,
    s = clip(distance, 0, 2 * straight + arc);
  if (s <= straight)
    return { x: split.x + sign * s, y: split.y, tx: sign, ty: 0 };
  if (s <= straight + arc) {
    const t = (s - straight) / radius;
    return {
      x: bend + sign * radius * Math.sin(t),
      y: split.y + radius * (1 - Math.cos(t)),
      tx: sign * Math.cos(t),
      ty: Math.sin(t),
    };
  }
  return { x: bend - sign * (s - straight - arc), y: join.y, tx: -sign, ty: 0 };
}
export function pipe(side: Branch, slide: number) {
  const c = side === 'fixed' ? fixed : slide;
  return `M${split.x} ${split.y}H${c}A${radius} ${radius} 0 0 ${side === 'fixed' ? 0 : 1} ${c} ${join.y}H${join.x}`;
}
export const amplitude = (stage: Stage, slide: number) =>
  Math.abs(
    Math.cos((Math.PI * (length(slide) - length(fixed))) / wavelengths[stage]),
  );
export function pressure(stage: Stage, distance: number, time: number) {
  const t = time - distance / speed;
  if (t <= 0) return 0;
  return (
    Math.min(1, t / 0.12) *
    Math.sin((2 * Math.PI * speed * t) / wavelengths[stage])
  );
}
export function combined(stage: Stage, slide: number, time: number) {
  return (
    (pressure(stage, length(fixed), time) +
      pressure(stage, length(slide), time)) /
    2
  );
}
export function listen(stage: Stage, slide: number) {
  const l = length(fixed),
    r = length(slide),
    period = wavelengths[stage] / speed,
    start = Math.max(l, r) / speed + 0.15;
  let square = 0;
  const samples = Array.from({ length: 48 }, (_, i) => {
    const t = start + (i * period) / 48,
      v = combined(stage, slide, t);
    square += v * v;
    return v;
  });
  const volume = Math.sqrt((2 * square) / samples.length);
  return {
    stage,
    slide,
    left: l,
    right: r,
    wavelength: wavelengths[stage],
    volume,
    samples,
    ready: stage ? volume <= 0.23 : volume >= 0.9,
  };
}
export type Note = ReturnType<typeof listen>;
