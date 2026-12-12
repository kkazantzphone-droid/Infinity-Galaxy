export type P = { x: number; y: number };
export type Gift = 'ladybird' | 'daisy';
export type Core = P & {
  id: number;
  a: number;
  b: number;
  angle: number;
  length: number;
  ink: string;
};
export type Log = {
  gift: Gift;
  depth: number;
  tilt: number;
  progress: number;
  phase: 'cut' | 'rods' | 'slice';
  selected: number;
  cores: Core[];
};
export const R = 42,
  TAPER = 32,
  TOP = -50,
  BOTTOM = 42;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export const colors = [
  '#44394f',
  '#f3c64b',
  '#fff1b1',
  '#bf4775',
  '#357e78',
  '#7c4c9e',
] as const;
export const leftFace = { x: 246, y: 217 },
  rightFace = { x: 469, y: 217 };
export function coreAt(l: Log, index = l.selected): Core {
  const c = l.cores[index];
  if (!c) throw new RangeError('No clay rod at this position');
  return c;
}
export function fresh(gift: Gift): Log {
  const core = (
    id: number,
    x: number,
    y: number,
    a: number,
    b: number,
    angle: number,
    length: number,
    ink: string,
  ): Core => ({ id, x, y, a, b, angle, length, ink });
  const cores =
    gift === 'ladybird'
      ? [
          core(0, -17, -12, 8.5, 8, 0, 85, colors[0]),
          core(1, 13, -17, 8, 7.5, 0, 70, colors[0]),
          core(2, -13, 15, 7.5, 7.5, 0, 77, colors[5]),
          core(3, 18, 11, 8.5, 8, 0, 87, colors[0]),
        ]
      : [
          core(0, 0, 0, 7, 7, 0, 85, colors[3]),
          ...Array.from({ length: 5 }, (_, i) => {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
            return core(
              i + 1,
              19 * Math.cos(a),
              19 * Math.sin(a),
              10.5,
              5.3,
              a,
              70 + i * 4,
              colors[2],
            );
          }),
        ];
  return {
    gift,
    depth: 54,
    tilt: 0,
    progress: TOP,
    phase: 'cut',
    selected: 0,
    cores,
  };
}
export function ray(c: Core, theta: number): P {
  const x = c.a * Math.cos(theta),
    y = c.b * Math.sin(theta);
  return {
    x: x * Math.cos(c.angle) - y * Math.sin(c.angle),
    y: x * Math.sin(c.angle) + y * Math.cos(c.angle),
  };
}
export function ring(rx: number, ry: number, n = 72): P[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n;
    return { x: rx * Math.cos(a), y: ry * Math.sin(a) };
  });
}
export function project(x: number, y: number, z: number): P {
  return {
    x: 244 + 0.93 * x + 1.54 * z,
    y: 226 + 0.03 * x + 1.38 * y - 0.22 * z,
  };
}
export const zAt = (l: Log, x: number) => l.depth + l.tilt * x;
export const plane = (l: Log, x: number, y: number) => project(x, y, zAt(l, x));
export function section(l: Log, c: Core, physical = true): P[] {
  const w = c.length - zAt(l, c.x);
  if (w <= 0) return [];
  const stretch = physical ? Math.hypot(1, l.tilt) : 1;
  return Array.from({ length: 64 }, (_, i) => {
    const d = ray(c, (i * Math.PI) / 32),
      s = clamp(w / (TAPER + l.tilt * d.x), 0, 1);
    return { x: (c.x + s * d.x) * stretch, y: c.y + s * d.y };
  });
}
export function area(p: P[]): number {
  return Math.abs(
    p.reduce((a, v, i) => {
      const n = p[(i + 1) % p.length] ?? v;
      return a + v.x * n.y - n.x * v.y;
    }, 0) / 2,
  );
}
export const clearCut = (l: Log) =>
  l.cores.filter((c) => area(section(l, c)) >= 12).length >= 2;
export const points = (ps: P[]) =>
  ps.map((p) => p.x.toFixed(3) + ',' + p.y.toFixed(3)).join(' ');
export function setPlane(l: Log, depth: number, tilt: number): Log {
  if (l.phase !== 'cut' || l.progress > TOP) return l;
  return { ...l, depth: clamp(depth, 40, 110), tilt: clamp(tilt, -0.42, 0.42) };
}
export function pull(l: Log, y: number): Log {
  if (l.phase !== 'cut') return l;
  const progress = clamp(y, TOP, BOTTOM);
  return { ...l, progress, phase: progress === BOTTOM ? 'slice' : 'cut' };
}
export const withdraw = (l: Log): Log => ({
  ...l,
  progress: TOP,
  phase: 'cut',
});
export function setCore(
  l: Log,
  patch: Partial<Pick<Core, 'x' | 'y' | 'length' | 'ink'>>,
): Log {
  const c = l.cores[l.selected];
  if (l.phase !== 'rods' || !c) return l;
  const t = {
    ...c,
    ...patch,
    length: clamp(patch.length ?? c.length, 42, 128),
  };
  // The conservative circumscribed circles keep neighbouring rods and the outside skin intact.
  // Offer the full travel preceding a contact, even when one event crosses that contact.
  if (patch.x !== undefined || patch.y !== undefined) {
    const n = Math.max(1, Math.ceil(dist(t, c) / 0.5)),
      goal = { x: t.x, y: t.y };
    t.x = c.x;
    t.y = c.y;
    for (let i = 1; i <= n; i++) {
      const p =
        i === n
          ? goal
          : {
              x: c.x + ((goal.x - c.x) * i) / n,
              y: c.y + ((goal.y - c.y) * i) / n,
            };
      if (
        Math.hypot(p.x, p.y) + Math.max(t.a, t.b) > R - 1 ||
        l.cores.some(
          (v) =>
            v.id !== t.id &&
            dist(v, p) < Math.max(v.a, v.b) + Math.max(t.a, t.b) + 0.25,
        )
      )
        break;
      t.x = p.x;
      t.y = p.y;
    }
  }
  return { ...l, cores: l.cores.map((v) => (v.id === c.id ? t : v)) };
}
export const cutter = (l: Log, side = 1) => plane(l, side * 52, l.progress);
export const alignKnob = (l: Log) => ({ x: 244 + 1.54 * l.depth, y: 326 });
export const tiltCenter = { x: 510, y: 89 };
export const tiltKnob = (l: Log) => ({
  x: tiltCenter.x + 36 * Math.cos(Math.atan(l.tilt)),
  y: tiltCenter.y - 36 * Math.sin(Math.atan(l.tilt)),
});
export const editCenter = { x: 327, y: 202 },
  editScale = 2.48;
export const coreCenter = (c: Core) => ({
  x: editCenter.x + c.x * editScale,
  y: editCenter.y + c.y * editScale,
});
export const rodScale = 1.22,
  mouthX = 382,
  wholeRod = 128,
  wafer = 8,
  logLength = 142;
export const depthKnob = (c: Core) => ({
  x: mouthX - rodScale * (wholeRod - c.length),
  y: 326,
});
