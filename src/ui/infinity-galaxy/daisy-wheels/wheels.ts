export type Wheel = 'clover' | 'aster';
export type Hole = 'centre' | 'middle' | 'rim';
export type Ink = 'rose' | 'blue' | 'gold';
export type Guest = 'bee' | 'butterfly';
export const guests = ['bee', 'butterfly'] as const;
export const inks: Record<Ink, string> = {
  rose: '#bd355a',
  blue: '#285ea0',
  gold: '#ae6807',
};
export const circle = 2 * Math.PI;
export const ring = 90;
export const teeth: Record<Wheel, number> = { clover: 40, aster: 36 };
export function radius(w: Wheel) {
  return (ring * teeth[w]) / 60;
}
export function period(w: Wheel) {
  return w === 'clover' ? 2 * circle : 3 * circle;
}
export const holes: Hole[] = ['centre', 'middle', 'rim'];
export function bore(r: number, h: Hole) {
  const factor = h === 'centre' ? 0 : h === 'middle' ? (ring - r) / r : 0.83,
    angle = h === 'middle' ? 1.2 : 0;
  return { x: r * factor * Math.cos(angle), y: r * factor * Math.sin(angle) };
}
export function geometry(w: Wheel, theta: number) {
  const r = radius(w),
    orbit = ring - r;
  // Internal rolling contact with a fixed outer ring: zero tangential speed at the contact point.
  return {
    r,
    x: orbit * Math.cos(theta),
    y: orbit * Math.sin(theta),
    spin: (-theta * orbit) / r,
  };
}
export function tip(w: Wheel, h: Hole, theta: number) {
  const g = geometry(w, theta),
    b = bore(g.r, h);
  return {
    x: g.x + b.x * Math.cos(g.spin) - b.y * Math.sin(g.spin),
    y: g.y + b.x * Math.sin(g.spin) + b.y * Math.cos(g.spin),
  };
}
export type Stroke = {
  wheel: Wheel;
  hole: Hole;
  ink: Ink;
  lo: number;
  hi: number;
};
export function path(st: Stroke) {
  const hi = Math.min(st.hi, st.lo + period(st.wheel));
  const n = Math.max(1, Math.ceil((hi - st.lo) / (Math.PI / 90)));
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = tip(st.wheel, st.hole, st.lo + ((hi - st.lo) * i) / n);
    return (i ? 'L' : 'M') + p.x.toFixed(2) + ' ' + p.y.toFixed(2);
  }).join(' ');
}
export type Note =
  | 'start'
  | 'line'
  | 'circle'
  | 'up'
  | 'down'
  | 'slip'
  | 'wrong'
  | 'more'
  | 'made'
  | 'next'
  | 'fair';
export type Paper = { guest: Guest; strokes: Stroke[] };
export type Studio = {
  phase: 'studio' | 'fair';
  guest: Guest;
  wheel: Wheel;
  hole: Hole;
  ink: Ink;
  pen: boolean;
  theta: number;
  join: boolean;
  strokes: Stroke[];
  papers: Paper[];
  selected: number;
  note: Note;
};
export const start = (): Studio => ({
  phase: 'studio',
  guest: 'bee',
  wheel: 'clover',
  hole: 'centre',
  ink: 'rose',
  pen: true,
  theta: 0,
  join: false,
  strokes: [],
  papers: [],
  selected: 0,
  note: 'start',
});
export const requested = (g: Guest): Wheel =>
  g === 'bee' ? 'clover' : 'aster';
export function ready(s: Studio) {
  return s.strokes.some(
    (st) =>
      st.wheel === requested(s.guest) &&
      st.hole !== 'centre' &&
      st.hi - st.lo >= period(st.wheel) - 1e-6,
  );
}
export function roll(s: Studio, by: number): Studio {
  if (s.phase !== 'studio' || !Number.isFinite(by) || Math.abs(by) < 1e-9)
    return s;
  const theta = s.theta + by;
  if (!s.pen) return { ...s, theta, join: false, note: 'up' };
  const prev = s.strokes.at(-1),
    lo = Math.min(s.theta, theta),
    hi = Math.max(s.theta, theta);
  let strokes: Stroke[];
  if (
    s.join &&
    prev &&
    prev.wheel === s.wheel &&
    prev.hole === s.hole &&
    prev.ink === s.ink
  ) {
    // Retracing a line with the same pencil leaves the same ink. A closed drawing needs only one period.
    const finished = prev.hi - prev.lo >= period(prev.wheel) - 1e-6;
    strokes = finished
      ? s.strokes
      : [
          ...s.strokes.slice(0, -1),
          { ...prev, lo: Math.min(prev.lo, lo), hi: Math.max(prev.hi, hi) },
        ];
  } else
    strokes = [
      ...s.strokes,
      { wheel: s.wheel, hole: s.hole, ink: s.ink, lo, hi },
    ];
  const next = { ...s, theta, strokes, join: true };
  return {
    ...next,
    note: ready(next) ? 'made' : s.hole === 'centre' ? 'circle' : 'line',
  };
}
export function setWheel(s: Studio, wheel: Wheel): Studio {
  return s.phase === 'studio' && s.wheel !== wheel
    ? { ...s, wheel, join: false, note: 'start' }
    : s;
}
export function setHole(s: Studio, hole: Hole): Studio {
  return s.phase === 'studio'
    ? {
        ...s,
        hole,
        pen: true,
        join: s.pen && s.hole === hole ? s.join : false,
        note: 'down',
      }
    : s;
}
export function setInk(s: Studio, ink: Ink): Studio {
  return s.phase === 'studio' && ink !== s.ink ? { ...s, ink, join: false } : s;
}
export function liftPen(s: Studio): Studio {
  return s.phase === 'studio'
    ? { ...s, pen: !s.pen, join: false, note: s.pen ? 'up' : 'down' }
    : s;
}
export function hang(s: Studio): Studio {
  if (s.phase !== 'studio') return s;
  if (!ready(s))
    return {
      ...s,
      note:
        s.wheel !== requested(s.guest)
          ? 'wrong'
          : s.hole === 'centre'
            ? 'circle'
            : 'more',
    };
  const papers = [...s.papers, { guest: s.guest, strokes: s.strokes }];
  if (papers.length === 2)
    return { ...s, papers, phase: 'fair', selected: 0, note: 'fair' };
  return { ...start(), guest: 'butterfly', papers, ink: 'blue', note: 'next' };
}
export const choose = (s: Studio, guest: Guest): Studio =>
  s.phase === 'fair' ? { ...s, selected: guest === 'bee' ? 0 : 1 } : s;
