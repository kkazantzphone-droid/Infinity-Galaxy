export type Lane = 'scallop' | 'spiral';
export type Skin = 'slate' | 'amber';
export type Settings = {
  lane: Lane;
  skin: Skin;
  length: number;
  pitch: number;
};
export type Point = { x: number; y: number };
export type Hop = Point & {
  vx: number;
  vy: number;
  start: number;
  duration: number;
  water: boolean;
};
export type Contact = { x: number; time: number; speed: number; down: number };
export const water = 265,
  gravity = 240,
  shore = 572;
export const shells = {
  scallop: { x: 345, reach: 16 },
  spiral: { x: 488, reach: 18 },
};
export const start = { x: 125, y: 220 };
export const dial = { x: 192, y: 343, r: 37 };
export const limit = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
export const initial = (lane: Lane = 'scallop'): Settings => ({
  lane,
  skin: 'slate',
  length: 60,
  pitch: 12,
});
export const drawn = (length: number): Point => ({
  x: start.x + length,
  y: start.y + 0.12 * length,
});
export const knob = (pitch: number): Point => ({
  x: dial.x + dial.r * Math.cos((pitch * Math.PI) / 180),
  y: dial.y - dial.r * Math.sin((pitch * Math.PI) / 180),
});
export function position(h: Hop, time: number): Point {
  const dt = limit(time - h.start, 0, h.duration);
  return { x: h.x + h.vx * dt, y: h.y + h.vy * dt + (gravity * dt * dt) / 2 };
}
export function skim(settings: Settings) {
  const length = limit(settings.length, 0, 108),
    pitch = limit(settings.pitch, 4, 52);
  let { x, y } = drawn(length);
  let vx = 48 + 1.65 * length,
    vy = 9 + 0.24 * pitch,
    time = 0;
  const hops: Hop[] = [],
    contacts: Contact[] = [];
  const error = Math.abs(pitch - 12);
  let ring: number | null = null,
    struck = -1;
  for (let i = 0; i < 8; i++) {
    const fall =
      (-vy + Math.sqrt(vy * vy + 2 * gravity * (water - y))) / gravity;
    const duration = Math.min(fall, (shore - x) / vx);
    const h: Hop = {
      x,
      y,
      vx,
      vy,
      start: time,
      duration,
      water: fall <= duration,
    };
    hops.push(h);
    time += duration;
    const end = position(h, time);
    x = end.x;
    if (!h.water) break;
    const down = vy + gravity * duration;
    contacts.push({ x, time, speed: vx, down });
    const gap = Math.abs(x - shells[settings.lane].x);
    if (i > 0 && gap <= shells[settings.lane].reach && ring === null) {
      struck = i;
      ring = time + gap / 55;
    }
    if (
      (Math.atan2(down, vx) * 180) / Math.PI + 0.6 * error > 57 ||
      pitch >= 41 ||
      vx < 53
    )
      break;
    vy = -down * (0.71 - 0.004 * error);
    vx *= 0.82 - 0.001 * error;
    if ((vy * vy) / (2 * gravity) < 1.5) break;
    y = water;
  }
  const first = hops[0],
    last = hops.at(-1);
  if (!first || !last) throw new Error('Missing first skim');
  const duration = Math.max(time + 0.42, (ring ?? 0) + 0.65);
  return {
    settings: { ...settings, pitch, length },
    first,
    last,
    hops,
    contacts,
    ring,
    struck,
    duration,
  };
}
export type Run = ReturnType<typeof skim>;
export function path(run: Run, time: number) {
  let d = 'M ' + run.first.x + ' ' + run.first.y;
  for (const h of run.hops) {
    if (time <= h.start) break;
    const dt = limit(time - h.start, 0, h.duration),
      end = position(h, time);
    d +=
      ' Q ' +
      (h.x + (h.vx * dt) / 2) +
      ' ' +
      (h.y + (h.vy * dt) / 2) +
      ' ' +
      end.x +
      ' ' +
      end.y;
  }
  return d;
}
export function sample(run: Run, time: number) {
  const hop = run.hops.find((h) => time <= h.start + h.duration) ?? run.last;
  return position(hop, time);
}
export function nextStep(run: Run, time: number) {
  const times = run.hops.flatMap((h) => [
    h.start + h.duration / 2,
    h.start + h.duration,
  ]);
  if (run.ring !== null) times.push(run.ring + 0.08);
  times.push(run.duration);
  return (
    times.sort((a, b) => a - b).find((t) => t > time + 0.0001) ?? run.duration
  );
}
