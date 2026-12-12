export type Bath = 'wren' | 'hedgehog';
export interface Pocket {
  id: number;
  volume: number;
}
export interface Brook {
  angle: number;
  phase: number;
  deep: boolean;
  pockets: Pocket[];
  stream: number;
  bowl: number;
  last: number;
  spilled: number;
}
export const length = 3.25,
  standAt = 2.4,
  radius = 0.32,
  pitch = 85,
  inlet = { x: 83, y: 253 },
  tilts = [18, 31, 43, 69] as const;
const tau = Math.PI * 2,
  rad = Math.PI / 180;
export const rim = (bath: Bath) => (bath === 'wren' ? 208 : 155);
export const fresh = (): Brook => ({
  angle: 18,
  phase: 0,
  deep: true,
  pockets: [],
  stream: 8,
  bowl: 0,
  spilled: 0,
  last: 0,
});
export function heightAt(u: number, phase: number, angle: number) {
  const a = angle * rad;
  return u * Math.sin(a) - radius * Math.cos(a) * Math.cos(tau * (u - phase));
}
export function spot(u: number, phase: number, angle: number) {
  const a = angle * rad,
    theta = tau * (u - phase);
  return {
    x:
      inlet.x +
      pitch *
        (u * Math.cos(a) +
          radius * Math.sin(a) * Math.cos(theta) +
          0.13 * Math.sin(theta)),
    y: inlet.y - pitch * heightAt(u, phase, angle),
  };
}
export function valley(angle: number) {
  const slope = Math.tan(angle * rad) / (tau * radius);
  return slope >= 1 ? null : Math.asin(slope) / tau;
}
/** Inside a narrow coiled tube the trapped water runs from the downhill crest
 * to a point on the rising side at exactly the same world height. */
export function capacity(angle: number) {
  const d = valley(angle);
  if (d === null) return 0;
  const low = -d,
    left = -0.5 + d,
    spill = heightAt(left, 0, angle);
  let a = low,
    b = 0.5 + d;
  for (let i = 0; i < 36; i++) {
    const m = (a + b) / 2;
    if (heightAt(m, 0, angle) < spill) a = m;
    else b = m;
  }
  return (a + b) / 2 - left;
}
export function wetEnds(s: Brook, p: Pocket) {
  const d = valley(s.angle);
  if (d === null) return null;
  const centre = s.phase + p.id - d,
    vol = Math.min(capacity(s.angle), p.volume);
  let a = Math.max(centre - vol, s.phase + p.id - 0.5 + d),
    b = centre;
  for (let i = 0; i < 38; i++) {
    const m = (a + b) / 2;
    if (heightAt(m, s.phase, s.angle) > heightAt(m + vol, s.phase, s.angle))
      a = m;
    else b = m;
  }
  const start = (a + b) / 2;
  return [start, start + vol] as const;
}
export const reaches = (angle: number, bath: Bath) => {
  const d = valley(angle);
  return d !== null && spot(length, length + d, angle).y < rim(bath) - 3;
};
export const ready = (s: Brook) => s.bowl >= 0.5;
function unload(s: Brook, volume: number, bath: Bath) {
  const into = reaches(s.angle, bath) ? Math.min(volume, 2.4 - s.bowl) : 0;
  s.bowl += into;
  s.stream += volume - into;
  s.last += into;
  s.spilled += volume - into;
}
export function turn(old: Brook, delta: number, bath: Bath): Brook {
  const d = valley(old.angle),
    phase = old.phase + delta;
  const next: Brook = { ...old, phase, pockets: [], spilled: 0, last: 0 };
  if (d === null) return next;
  for (const p of old.pockets) {
    const centre = phase + p.id - d;
    if (centre >= length) unload(next, p.volume, bath);
    else if (centre < 0) next.stream += p.volume;
    else next.pockets.push(p);
  }
  if (delta > 0) {
    const cap = capacity(old.angle) * (old.deep ? 0.94 : 0.54);
    for (let id = Math.ceil(d - phase); id < d - old.phase; id++) {
      const take = Math.min(next.stream, cap);
      if (take < 1e-8) continue;
      next.stream -= take;
      if (phase + id - d >= length) unload(next, take, bath);
      else next.pockets.push({ id, volume: take });
    }
  }
  return next;
}
export function incline(old: Brook, angle: number, bath: Bath): Brook {
  const next: Brook = { ...old, angle, pockets: [], spilled: 0, last: 0 },
    cap = capacity(angle),
    d = valley(angle);
  for (const p of old.pockets) {
    if (d === null) {
      next.stream += p.volume;
      next.spilled += p.volume;
      continue;
    }
    const centre = old.phase + p.id - d,
      amount = Math.min(cap, p.volume);
    next.stream += p.volume - amount;
    next.spilled += p.volume - amount;
    if (centre < 0) next.stream += amount;
    else if (centre >= length) unload(next, amount, bath);
    else next.pockets.push({ ...p, volume: amount });
  }
  return next;
}
