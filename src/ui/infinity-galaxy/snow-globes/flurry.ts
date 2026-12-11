import { surfaces } from './surfaces';
export type Scene = 0 | 1;
export type P = { x: number; y: number };
export type Flake = P & {
  id: number;
  size: number;
  vx: number;
  vy: number;
  rest: 'water' | 'glass' | 'paint';
  land: number;
};
export type Winter = { scene: Scene; angle: number; snow: Flake[] };
export type Globe = Winter & {
  phase: 'play' | 'window';
  kept: Winter[];
  selected: Scene;
  shakes: number;
  steps: number;
  note:
    'first' | 'tilt' | 'fall' | 'caught' | 'more' | 'shake' | 'next' | 'window';
};
export const radius = 136,
  goal = 4;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const rad = (deg: number) => (deg * Math.PI) / 180;
export function roof(scene: Scene, x: number): number | null {
  const pts = surfaces[scene];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    if (a && b && x >= a.x && x <= b.x)
      return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
  }
  return null;
}
export function start(scene: Scene = 0): Globe {
  const side = scene === 0 ? -1 : 1;
  const snow = Array.from({ length: 48 }, (_, id) => {
    const x = side * (19 + ((id * 17) % 53)),
      ceiling = Math.sqrt((radius - 7) ** 2 - x * x);
    const y = -ceiling + 5 + ((id * 23) % 40);
    return {
      id,
      x,
      y,
      size: 2.4 + (id % 4) * 0.68,
      vx: 0,
      vy: 0,
      rest: 'water' as const,
      land: 0,
    };
  });
  return {
    scene,
    angle: 0,
    snow,
    phase: 'play',
    kept: [],
    selected: 0,
    shakes: 0,
    steps: 0,
    note: scene === 0 ? 'first' : 'next',
  };
}
export function target(scene: Scene, f: Flake) {
  return f.rest === 'paint' && (scene === 0 ? f.x > 9 : f.x < -10);
}
export const caught = (s: Winter) =>
  s.snow.filter((f) => target(s.scene, f)).length;
export function tilt(s: Globe, angle: number): Globe {
  if (s.phase !== 'play' || !Number.isFinite(angle)) return s;
  const to = clamp(angle, -62, 62);
  return { ...s, angle: to, note: 'tilt' };
}
const dt = 1 / 30;
export function tick(f: Flake, scene: Scene, angle: number): Flake {
  const a = rad(angle),
    gx = Math.sin(a),
    gy = Math.cos(a);
  if (f.rest === 'paint' && Math.abs(angle - f.land) < 34) return f;
  const distance = Math.hypot(f.x, f.y),
    nx = f.x / (distance || 1),
    ny = f.y / (distance || 1);
  if (f.rest === 'glass' && gx * nx + gy * ny > 0.95) return f;
  const weight = 47 + f.size * 14;
  let vx = (f.vx + gx * weight * dt) * 0.956,
    vy = (f.vy + gy * weight * dt) * 0.956;
  const released = f.rest === 'paint';
  if (released) {
    vx += Math.sign(angle - f.land) * 17;
    vy -= 15;
  }
  let x = f.x + vx * dt,
    y = f.y + vy * dt;
  const before = roof(scene, f.x),
    after = roof(scene, x);
  if (
    !released &&
    after !== null &&
    (before === null || f.y + f.size <= before + 0.22) &&
    y + f.size >= after &&
    vy >= 0
  ) {
    // Locate the first point at which the bottom of the flake touches the painted edge.
    let lo = 0,
      hi = 1;
    for (let n = 0; n < 11; n++) {
      const q = (lo + hi) / 2,
        edge = roof(scene, f.x + (x - f.x) * q);
      if (edge !== null && f.y + (y - f.y) * q + f.size >= edge) hi = q;
      else lo = q;
    }
    x = f.x + (x - f.x) * hi;
    return {
      ...f,
      x,
      y: (roof(scene, x) ?? after) - f.size,
      vx: 0,
      vy: 0,
      rest: 'paint',
      land: angle,
    };
  }
  const lim = radius - f.size,
    r = Math.hypot(x, y);
  if (r >= lim) {
    const ax = x / r,
      ay = y / r;
    x = ax * lim;
    y = ay * lim;
    const normal = vx * ax + vy * ay;
    if (normal > 0) {
      vx = (vx - ax * normal) * 0.89;
      vy = (vy - ay * normal) * 0.89;
    }
    if (Math.hypot(vx, vy) < 4.5 && ax * gx + ay * gy > 0.95)
      return { ...f, x, y, vx: 0, vy: 0, rest: 'glass', land: angle };
  }
  return { ...f, x, y, vx, vy, rest: 'water' };
}
export function fall(s: Globe, frames = 22): Globe {
  if (s.phase !== 'play') return s;
  let snow = s.snow;
  const count = clamp(Math.round(frames), 0, 240);
  for (let i = 0; i < count; i++)
    snow = snow.map((f) => tick(f, s.scene, s.angle));
  const v = { ...s, snow, steps: s.steps + count };
  return { ...v, note: caught(v) >= goal ? 'caught' : 'fall' };
}
export function shake(s: Globe): Globe {
  if (s.phase !== 'play') return s;
  const a = rad(s.angle),
    gx = Math.sin(a),
    gy = Math.cos(a);
  const snow = s.snow.map((f) => {
    const across = (((f.id * 37 + s.shakes * 19) % 97) - 48) * 3.2,
      lift = 305 + ((f.id * 17) % 149);
    return {
      ...f,
      vx: gy * across - gx * lift,
      vy: -gx * across - gy * lift,
      rest: 'water' as const,
    };
  });
  return { ...fall({ ...s, snow, shakes: s.shakes + 1 }, 4), note: 'shake' };
}
export function keep(s: Globe): Globe {
  if (s.phase !== 'play') return s;
  if (caught(s) < goal) return { ...s, note: 'more' };
  const kept = [...s.kept, { scene: s.scene, angle: s.angle, snow: s.snow }];
  return s.scene === 0
    ? { ...start(1), kept }
    : { ...s, phase: 'window', kept, selected: 1, note: 'window' };
}
