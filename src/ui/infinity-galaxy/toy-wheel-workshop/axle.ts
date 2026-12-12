export type Stage = 0 | 1;
export type Washer = 'thin' | 'thick';
export type Stock = {
  stage: Stage;
  washer: Washer;
  mounted: boolean;
  turns: number;
};
export const clip = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export const make = (stage: Stage): Stock => ({
  stage,
  washer: 'thin',
  mounted: false,
  turns: 0,
});
export const thread = (s: Stage) =>
  s
    ? { length: 55, pitch: 7, wheel: 18, sign: -1 }
    : { length: 50, pitch: 8, wheel: 14, sign: 1 };
export const spacer = (v: Washer) => (v === 'thin' ? 2 : 5);
export function fit(w: Stock) {
  return w.mounted ? w : { ...w, mounted: true };
}
export const seat = (w: Stock) => spacer(w.washer) + thread(w.stage).wheel;
export const position = (w: Stock) =>
  thread(w.stage).length - w.turns * thread(w.stage).pitch;
export const clearance = (w: Stock) => position(w) - seat(w);
export function rotate(w: Stock, signedTurns: number): Stock {
  if (!w.mounted || !Number.isFinite(signedTurns)) return w;
  const t = thread(w.stage),
    v = clip(
      w.turns + t.sign * signedTurns,
      0,
      (t.length - seat(w) + 1.4) / t.pitch,
    );
  return Math.abs(v - w.turns) < 0.00001 ? w : { ...w, turns: v };
}
export type Response = 'loose' | 'rattle' | 'free' | 'tight';
export function response(w: Stock): Response {
  if (w.turns < 0.5) return 'loose';
  const g = clearance(w);
  return g < 0.55 ? 'tight' : g > 4.1 ? 'rattle' : 'free';
}
export type Trial = {
  start: number;
  push: number;
  response: Response;
  clearance: number;
  stage: Stage;
  washer: Washer;
  turns: number;
};
export function testSpin(w: Stock, start: number, push: number): Trial {
  return {
    start,
    push: clip(push, -2.5, 2.5),
    response: response(w),
    clearance: clearance(w),
    stage: w.stage,
    washer: w.washer,
    turns: w.turns,
  };
}
export function pose(t: Trial, f: number) {
  const u = clip(f, 0, 1),
    v = 1 - (1 - u) ** 2,
    free = t.response === 'free',
    loose = t.response === 'loose',
    rattle = t.response === 'rattle';
  const arc = free
    ? 355 + 30 * t.clearance
    : rattle
      ? 180
      : loose
        ? 40
        : Math.max(0, 12 * t.clearance);
  const travel = loose
    ? Math.sin((u * Math.PI) / 2) * 45
    : rattle
      ? Math.sin(4 * Math.PI * u) *
        Math.sin(Math.PI * u) *
        Math.min(t.clearance, 13)
      : 0;
  return {
    angle: t.start + t.push * arc * v,
    travel,
    dropped: loose ? u ** 2 * 37 : 0,
  };
}
export const hub = (w: Stock) => ({
  x: 157 + (spacer(w.washer) + thread(w.stage).wheel / 2) * 2.65,
  y: w.stage ? 154 : 172,
});
export const nutHub = (w: Stock) => ({
  x: 157 + position(w) * 2.65,
  y: w.stage ? 154 : 172,
});
export const tray = { x: 415, y: 151 };

type Point = { x: number; y: number };
export function turnAtFinger(
  original: Stock,
  prior: number,
  start: Point,
  finger: Point,
  scale: number,
): number {
  const first = nutHub(original),
    localX = (start.x - first.x) / scale,
    localY = start.y - first.y;
  // Follow the finger even at a hard stop. The centre stops travelling there,
  // but a hand brushing past the loose end must not tighten the nut.
  const lo = prior - 0.4,
    hi = prior + 0.4;
  function error(turn: number) {
    const theta = turn * 2 * Math.PI,
      cos = Math.cos(theta),
      sin = Math.sin(theta);
    const centre = nutHub(rotate(original, turn));
    const dx = centre.x + scale * (localX * cos - localY * sin) - finger.x;
    const dy = centre.y + localX * sin + localY * cos - finger.y;
    return dx * dx + dy * dy;
  }
  // The held wing rotates around a centre that travels on the screw. Find the
  // nearest point of that projected helix, staying on the current revolution.
  const step = (hi - lo) / 40;
  let best = prior,
    bestError = error(prior);
  for (let i = 0; i <= 40; i++) {
    const candidate = lo + i * step,
      cost = error(candidate);
    if (cost < bestError) {
      best = candidate;
      bestError = cost;
    }
  }
  let left = Math.max(lo, best - step),
    right = Math.min(hi, best + step);
  for (let i = 0; i < 24; i++) {
    const a = left + (right - left) / 3,
      b = right - (right - left) / 3;
    if (error(a) < error(b)) right = b;
    else left = a;
  }
  const middle = (left + right) / 2;
  return error(middle) < bestError ? middle : best;
}
