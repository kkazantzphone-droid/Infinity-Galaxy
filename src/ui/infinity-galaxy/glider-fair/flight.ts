export type Trim = { clip: number; tail: number };
export type Gate = 'flower' | 'star';
export type Sample = { x: number; height: number; pitch: number };
export type Flight = {
  trim: Trim;
  path: readonly [Sample, ...Sample[]];
  gate: Gate | null;
  stalled: boolean;
};
export const openingTrim: Trim = { clip: -2, tail: 0 };
export const gateX = 3.25;
export const gateHeight: Record<Gate, number> = { flower: 0.4, star: 0.79 };
export const gateRadius = 0.15;

export function heightAt(path: readonly Sample[], x: number) {
  if (x === 0) return path[0]?.height ?? null;
  const i = path.findIndex((point) => point.x >= x);
  const a = path[i - 1],
    b = path[i];
  if (!a || !b) return null;
  return a.height + ((b.height - a.height) * (x - a.x)) / (b.x - a.x);
}

// Toy flight in game units. Lift acts across the current airflow, drag along it.
// The clip and elevator change trim. A steep angle loses lift and adds drag.
export function fly(trim: Trim): Flight {
  let x = 0,
    height = 0.62,
    vx = 1.15,
    vy = 0.07,
    pitch = 0.12,
    rotation = 0,
    stalled = false;
  const target = 0.17 + 0.072 * trim.clip + 0.11 * trim.tail;
  const dt = 0.025;
  const path: [Sample, ...Sample[]] = [{ x, height, pitch }];
  for (let i = 0; i < 220 && x < 4.4; i++) {
    const speed = Math.hypot(vx, vy),
      course = Math.atan2(vy, vx);
    const alpha = pitch - course,
      excess = Math.max(0, Math.abs(alpha) - 0.29);
    const lift =
      speed *
      speed *
      1.65 *
      Math.sin(2 * alpha) *
      Math.max(0.18, 1 - 4.1 * excess);
    const drag = speed * speed * (0.035 + 0.34 * alpha * alpha + 1.6 * excess);
    const ax = (-lift * vy - drag * vx) / speed,
      ay = (lift * vx - drag * vy) / speed - 0.59;
    rotation += (6.5 * (course + target - pitch) - 3 * rotation) * dt;
    pitch += rotation * dt;
    vx += ax * dt;
    vy += ay * dt;
    stalled ||= excess > 0.06;
    let elapsed = dt;
    if (height + vy * dt < 0) elapsed = -height / vy;
    if (x + vx * elapsed > 4.4) elapsed = (4.4 - x) / vx;
    x += vx * elapsed;
    height = Math.max(0, height + vy * elapsed);
    path.push({ x, height, pitch });
    if (elapsed < dt) break;
  }
  const crossing = heightAt(path, gateX);
  const gate =
    (Object.keys(gateHeight) as Gate[]).find(
      (id) =>
        crossing !== null && Math.abs(crossing - gateHeight[id]) <= gateRadius,
    ) ?? null;
  return { trim: { ...trim }, path, gate, stalled };
}

export function scenePoint(point: Sample) {
  return { x: 38 + point.x * 122, y: 333 - point.height * 192 };
}
export function tracePath(flight: Flight) {
  return flight.path
    .map((sample, i) => {
      const { x, y } = scenePoint(sample);
      return (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
    })
    .join(' ');
}
