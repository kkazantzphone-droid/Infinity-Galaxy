import { carvingRows } from './carvings';
export type Shape = 'shell' | 'leaf';
export type P = { x: number; y: number };
export type Pose = P & { angle: number };
export type Relief = { shape: Shape; heights: number[]; pose: Pose };
export type Work = Relief & {
  phase: 'place' | 'peek' | 'gallery';
  side: boolean;
  smoothing: boolean;
  cursor: P;
  pressure: number;
  previous: number[] | null;
  kept: Relief[];
  choice: 0 | 1;
  note:
    | 'first'
    | 'place'
    | 'turn'
    | 'press'
    | 'flat'
    | 'peek'
    | 'side'
    | 'smooth'
    | 'undo'
    | 'more'
    | 'next'
    | 'gallery';
};
export const cols = 27,
  rows = 15,
  pitch = 11;
export const centres = Array.from({ length: cols * rows }, (_, i) => ({
  x: ((i % cols) - (cols - 1) / 2) * pitch,
  y: (Math.floor(i / cols) - (rows - 1) / 2) * pitch,
}));
export const size = {
  shell: { w: 150, h: 132 },
  leaf: { w: 107, h: 146 },
} as const;
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
export function start(shape: Shape = 'shell'): Work {
  const pose = { x: shape === 'shell' ? -31 : 28, y: 1, angle: 0 };
  return {
    shape,
    pose,
    heights: centres.map(() => 0),
    phase: 'place',
    side: false,
    smoothing: false,
    cursor: { x: 0, y: 0 },
    pressure: 0,
    previous: null,
    kept: [],
    choice: 0,
    note: shape === 'shell' ? 'first' : 'next',
  };
}
const keepPoint = (p: P): P => ({
  x: clamp(p.x, -181, 181),
  y: clamp(p.y, -101, 101),
});
export function move(s: Work, p: P): Work {
  if (s.phase === 'place')
    return {
      ...s,
      pose: { ...keepPoint(p), angle: s.pose.angle },
      note: 'place',
    };
  return s.phase === 'peek' ? { ...s, cursor: keepPoint(p) } : s;
}
export function rotate(s: Work, angle: number): Work {
  return s.phase === 'place' && Number.isFinite(angle)
    ? {
        ...s,
        pose: { ...s.pose, angle: ((((angle + 180) % 360) + 360) % 360) - 180 },
        note: 'turn',
      }
    : s;
}
export function reliefAt(shape: Shape, pose: Pose, p: P) {
  const a = (pose.angle * Math.PI) / 180,
    dx = p.x - pose.x,
    dy = p.y - pose.y;
  const u = (dx * Math.cos(a) + dy * Math.sin(a)) / size[shape].w + 0.5,
    v = (-dx * Math.sin(a) + dy * Math.cos(a)) / size[shape].h + 0.5;
  if (u <= 0 || v <= 0 || u >= 1 || v >= 1) return 0;
  const samples = carvingRows[shape],
    nx = samples[0].length - 1,
    ny = samples.length - 1;
  const gx = u * nx,
    gy = v * ny,
    i = Math.floor(gx),
    j = Math.floor(gy),
    tx = gx - i,
    ty = gy - j;
  const z = (x: number, y: number) =>
    (parseInt(samples[y]?.[x] ?? '0', 36) / 35) * 31;
  return (
    (1 - ty) * ((1 - tx) * z(i, j) + tx * z(i + 1, j)) +
    ty * ((1 - tx) * z(i, j + 1) + tx * z(i + 1, j + 1))
  );
}
export function press(s: Work, amount: number, before = s.heights): Work {
  if (s.phase !== 'place' || !Number.isFinite(amount)) return s;
  const pressure = clamp(amount, 0, 1);
  let changed = false;
  const heights = centres.map((p, i) => {
    const contact =
      Math.round(
        10 * Math.max(0, reliefAt(s.shape, s.pose, p) - 31 * (1 - pressure)),
      ) / 10;
    const prior = s.heights[i] ?? 0;
    if (contact > prior) changed = true;
    return Math.max(prior, contact);
  });
  return {
    ...s,
    pressure,
    heights: changed ? heights : s.heights,
    previous: changed ? before : s.previous,
    note: heights.some((z) => z > 1) ? 'press' : 'flat',
  };
}
export const release = (s: Work): Work => ({ ...s, pressure: 0 });
export function peek(s: Work): Work {
  if (s.phase === 'gallery') return s;
  const place = s.phase === 'peek';
  return {
    ...s,
    phase: place ? 'place' : 'peek',
    pressure: 0,
    side: false,
    smoothing: false,
    note: place ? 'place' : 'peek',
  };
}
export function turnFrame(s: Work): Work {
  return s.phase === 'place'
    ? s
    : {
        ...s,
        side: !s.side,
        smoothing: false,
        note: s.phase === 'gallery' ? 'gallery' : s.side ? 'peek' : 'side',
      };
}
export function smoothTool(s: Work): Work {
  return s.phase === 'peek'
    ? {
        ...s,
        side: false,
        smoothing: !s.smoothing,
        note: s.smoothing ? 'peek' : 'smooth',
      }
    : s;
}
export function wipe(s: Work, from: P, to: P, before = s.heights): Work {
  if (s.phase !== 'peek' || !s.smoothing) return s;
  const dx = to.x - from.x,
    dy = to.y - from.y,
    len = dx * dx + dy * dy;
  let changed = false;
  const heights = centres.map((p, i) => {
    const t = len
      ? clamp(((p.x - from.x) * dx + (p.y - from.y) * dy) / len, 0, 1)
      : 0;
    const z = s.heights[i] ?? 0;
    if (z && Math.hypot(p.x - from.x - t * dx, p.y - from.y - t * dy) <= 22) {
      changed = true;
      return 0;
    }
    return z;
  });
  return {
    ...s,
    cursor: keepPoint(to),
    heights: changed ? heights : s.heights,
    previous: changed ? before : s.previous,
    note: 'smooth',
  };
}
export function undo(s: Work): Work {
  return s.phase !== 'gallery' && s.previous
    ? { ...s, heights: s.previous, previous: null, pressure: 0, note: 'undo' }
    : s;
}
export function printable(s: Relief) {
  return (
    s.heights.filter((z) => z >= 5).length >= 19 &&
    s.heights.some((z) => z >= 15)
  );
}
export function keep(s: Work): Work {
  if (s.phase !== 'peek') return s;
  if (!printable(s)) return { ...s, note: 'more' };
  const kept = [
    ...s.kept,
    { shape: s.shape, heights: s.heights, pose: s.pose },
  ];
  return s.shape === 'shell'
    ? { ...start('leaf'), kept }
    : {
        ...s,
        phase: 'gallery',
        side: false,
        smoothing: false,
        kept,
        choice: 1,
        note: 'gallery',
      };
}
export function project(p: P, z: number, side: boolean): P {
  return {
    x: p.x + (side ? 0.19 * p.y : 0),
    y: p.y * (side ? 0.57 : 1) - z * (side ? 0.96 : 0.17),
  };
}
