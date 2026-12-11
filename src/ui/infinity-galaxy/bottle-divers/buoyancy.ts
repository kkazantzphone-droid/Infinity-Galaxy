export type Diver = 'crab' | 'turtle';
export const surface = 145,
  bottom = 325,
  interval = 0.025,
  load = 2.6;
export const toys = {
  crab: { x: 310, shelf: 225, fullAir: 52, weight: 39 },
  turtle: { x: 390, shelf: 289, fullAir: 65, weight: 44.5 },
};
export type Mark =
  'start' | 'pressure' | 'glide' | 'catch' | 'bottom' | 'surface' | 'home';
export type Frame = {
  t: number;
  y: number;
  v: number;
  s: number;
  loaded: boolean;
  mark: Mark;
};
export type Trip = { id: Diver; frames: Frame[]; running: boolean };
export const initial = (id: Diver): Trip => ({
  id,
  frames: [{ t: 0, y: surface, v: 0, s: 0, loaded: false, mark: 'start' }],
  running: false,
});
export const current = (trip: Trip) =>
  trip.frames.at(-1) ?? {
    t: 0,
    y: surface,
    v: 0,
    s: 0,
    loaded: false,
    mark: 'start' as const,
  };
export const air = (id: Diver, s: number, y: number) =>
  toys[id].fullAir / (1 + 1.05 * s + 0.0004 * (y - surface));
export const acceleration = (id: Diver, f: Frame) =>
  14 * (toys[id].weight + (f.loaded ? load : 0) - air(id, f.s, f.y)) -
  2.1 * f.v;
export function pressure(trip: Trip, amount: number): Trip {
  const f = current(trip),
    s = amount <= 0.0001 ? 0 : amount >= 0.9999 ? 1 : amount;
  if (f.mark === 'home' || s === f.s) return trip;
  const next: Frame = { ...f, s, mark: 'pressure' },
    a = acceleration(trip.id, next);
  // Compressing changes the air immediately. At a stop, water can then hold the toy stationary.
  const running = !(
    f.v === 0 &&
    ((f.y === surface && a <= 0) || (f.y === bottom && a >= 0))
  );
  return { ...trip, frames: [...trip.frames, next], running };
}
export function stepFrame(id: Diver, start: Frame): Frame {
  let f = { ...start, mark: 'glide' as Mark };
  const dt = interval / 5;
  for (let i = 0; i < 5; i++) {
    const a = acceleration(id, f),
      v = f.v + a * dt,
      y = f.y + ((f.v + v) * dt) / 2;
    const shelf = toys[id].shelf,
      cross = !f.loaded && f.y < shelf && y >= shelf;
    const hit = cross
      ? shelf
      : y >= bottom
        ? bottom
        : y <= surface
          ? surface
          : null;
    if (hit !== null) {
      const ratio =
        y === f.y ? 0 : Math.min(1, Math.max(0, (hit - f.y) / (y - f.y)));
      return {
        ...f,
        t: f.t + ratio * dt,
        y: hit,
        v: cross ? f.v + ratio * a * dt : 0,
        loaded: f.loaded || cross,
        mark: cross
          ? 'catch'
          : hit === bottom
            ? 'bottom'
            : f.loaded
              ? 'home'
              : 'surface',
      };
    }
    f = { ...f, t: f.t + dt, v, y };
  }
  return f;
}
export function advance(trip: Trip, count: number): Trip {
  let f = current(trip);
  if (f.mark === 'home') return trip;
  const force = acceleration(trip.id, f);
  if (
    f.v === 0 &&
    ((f.y === surface && force <= 0) || (f.y === bottom && force >= 0))
  )
    return trip.running ? { ...trip, running: false } : trip;
  const frames: Frame[] = [];
  for (let i = 0; i < count; i++) {
    f = stepFrame(trip.id, f);
    frames.push(f);
    if (f.mark !== 'glide') break;
  }
  return frames.length
    ? {
        ...trip,
        frames: [...trip.frames, ...frames],
        running: f.mark === 'glide',
      }
    : trip;
}
export function trace(frames: Frame[], now: number) {
  const last = frames.at(-1)?.t || 1;
  return frames
    .slice(0, now + 1)
    .map(
      (f, i) =>
        (i ? 'L' : 'M') +
        ((64 * f.t) / last).toFixed(2) +
        ' ' +
        (f.y - surface).toFixed(2),
    )
    .join(' ');
}
