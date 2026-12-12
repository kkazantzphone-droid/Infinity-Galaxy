export type Lead = 'frog' | 'bird';
export type Cue = Lead | 'both';
export type Voice = Cue | 'rest';
export type Point = { x: number; y: number };
export const names = ['frog', 'bird'] as const;
export const floor = 280;
export const resting = { x: 320, y: 300 };
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const cueAt = (x: number): Cue =>
  x < 270 ? 'frog' : x > 370 ? 'bird' : 'both';
export const cueX: Record<Cue, number> = { frog: 222, bird: 435, both: 320 };
export const period = (
  now: number,
  previous: number | null,
  fallback: number,
) =>
  previous === null ? fallback : Math.round(clamp(now - previous, 350, 2000));
export type Beat = {
  voice: Voice;
  amplitude: number;
  interval: number;
  x: number;
  peakY: number;
};
export type Stroke = {
  base: Point;
  point: Point;
  peak: Point;
  prepared: boolean;
  fired: boolean;
};
export const begin = (p: Point): Stroke => ({
  base: p,
  point: p,
  peak: p,
  prepared: false,
  fired: false,
});
export function travel(s: Stroke, raw: Point) {
  const p = { x: clamp(raw.x, 140, 505), y: clamp(raw.y, 148, 326) };
  const peak =
      !s.fired && p.y <= s.peak.y + 4
        ? { x: p.x, y: Math.min(p.y, s.peak.y) }
        : s.peak,
    prepared = s.prepared || (s.base.y - peak.y >= 25 && peak.y <= 252);
  const hit = !s.fired && prepared && s.point.y < floor && p.y >= floor;
  const next = { ...s, point: p, peak, prepared, fired: s.fired || hit };
  return {
    next,
    hit: hit
      ? {
          voice: cueAt(peak.x),
          amplitude: floor - peak.y,
          x: peak.x,
          peakY: peak.y,
        }
      : null,
  };
}
export const audible = (b: Beat, l: Lead) =>
  b.voice === l || b.voice === 'both';
export type Drafts = Record<Lead, Beat[]>;
export const empty = (): Drafts => ({ frog: [], bird: [] });
export function qualifies(score: Beat[], lead: Lead) {
  return (
    score[0]?.voice === lead &&
    score.filter((b) => b.voice !== 'rest').length >= 2 &&
    score.some((b) => b.voice === 'rest')
  );
}
export function append(score: Beat[], lead: Lead, event: Beat): Beat[] {
  if (score.length >= 5 || (!score.length && event.voice !== lead))
    return score;
  return [...score, event];
}
export function helper(
  voice: Voice,
  amplitude: number,
  interval: number,
): Beat {
  return {
    voice,
    amplitude: voice === 'rest' ? 0 : amplitude,
    interval,
    x: voice === 'rest' ? 320 : cueX[voice],
    peakY: voice === 'rest' ? floor : floor - amplitude,
  };
}
