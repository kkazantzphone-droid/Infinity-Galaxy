export const parts = ['roof', 'fork', 'perch'] as const;
export type Part = (typeof parts)[number];
export type Bird = 'gold' | 'blue';
export type WindowSide = 'sun' | 'moon';
export type Rig = Record<Part, number>;
export type Rect = readonly [number, number, number, number];
export type Point = { x: number; y: number };
export const grips: Record<Part, Point> = {
  roof: { x: 350, y: 67 },
  fork: { x: 350, y: 198 },
  perch: { x: 350, y: 269 },
};
export type Contact = {
  moving: Part;
  other: Part;
  a: Point;
  b: Point;
  direction: number;
  vertical: boolean;
};
export const startRig: Rig = { roof: 0, fork: 0, perch: 0 };
export const limits: Record<Part, readonly [number, number]> = {
  roof: [-60, 60],
  fork: [0, 55],
  perch: [-103, 103],
};
export const tines = (bird: Bird) =>
  bird === 'gold' ? ([240, 260] as const) : ([260, 240] as const);
export function shapes(bird: Bird, part: Part): Rect[] {
  if (part === 'roof')
    return [
      [205, 54, 495, 82],
      [205, 82, 266, 132],
      [266, 82, 316, 104],
      [316, 82, 384, 132],
      [437, 82, 495, 132],
    ];
  if (part === 'perch')
    return [
      [302, 263, 398, 276],
      [338, 218, 362, 263],
      [345, 276, 355, 309],
      [323, 309, 377, 317],
    ];
  const [left, right] = tines(bird);
  return [
    [341, 132, 359, 190],
    [304, 190, 396, 206],
    [304, 206, 322, left],
    [378, 206, 396, right],
  ];
}
export function solids(bird: Bird, part: Part, rig: Rig): Rect[] {
  const dx = part === 'fork' ? 0 : rig[part],
    dy = part === 'fork' ? -rig.fork : 0;
  return shapes(bird, part).map(([l, t, r, b]) => [
    l + dx,
    t + dy,
    r + dx,
    b + dy,
  ]);
}
export function slide(
  bird: Bird,
  rig: Rig,
  part: Part,
  to: number,
): { rig: Rig; contact: Contact | null } {
  const vertical = part === 'fork',
    sign = vertical ? -1 : 1,
    axis = vertical ? 1 : 0,
    cross = vertical ? 0 : 1;
  const [lo, hi] = limits[part],
    goal = Math.min(hi, Math.max(lo, to));
  const delta = (goal - rig[part]) * sign,
    dir = Math.sign(delta);
  if (!dir) return { rig, contact: null };
  let distance = Math.abs(delta),
    contact: Contact | null = null;
  for (const other of parts) {
    if (other === part) continue;
    const obstacles = solids(bird, other, rig);
    for (const a of solids(bird, part, rig))
      for (const b of obstacles) {
        const low = Math.max(a[cross], b[cross]),
          high = Math.min(a[cross + 2] ?? 0, b[cross + 2] ?? 0);
        if (high - low <= 1e-8) continue;
        const face = dir > 0 ? b[axis] : (b[axis + 2] ?? 0);
        const gap = (face - (dir > 0 ? (a[axis + 2] ?? 0) : a[axis])) * dir;
        if (gap < -1e-8 || gap >= distance - 1e-8) continue;
        distance = Math.max(0, gap);
        contact = {
          moving: part,
          other,
          vertical,
          direction: dir,
          a: vertical ? { x: low, y: face } : { x: face, y: low },
          b: vertical ? { x: high, y: face } : { x: face, y: high },
        };
      }
  }
  return {
    rig: { ...rig, [part]: rig[part] + distance * dir * sign },
    contact,
  };
}
export function windowFor(rig: Rig): WindowSide | null {
  return rig.perch <= -90 ? 'sun' : rig.perch >= 90 ? 'moon' : null;
}
export type State = {
  phase: 'work' | 'ready' | 'house';
  bird: Bird;
  part: Part;
  rigs: Record<Bird, Rig>;
  order: Bird[];
  contact: Contact | null;
  sung: Bird | null;
  result:
    | 'start'
    | 'adjust'
    | 'blocked'
    | 'early'
    | 'next'
    | 'ready'
    | 'house'
    | 'song';
};
export const opening: State = {
  phase: 'work',
  bird: 'gold',
  part: 'roof',
  rigs: { gold: startRig, blue: startRig },
  order: [],
  contact: null,
  sung: null,
  result: 'start',
};
export type Action =
  | { type: 'part'; part: Part }
  | { type: 'move'; part: Part; to: number }
  | { type: 'bird'; bird: Bird }
  | { type: 'restore'; rig: Rig }
  | { type: 'encore'; bird: Bird }
  | { type: 'sing' | 'show' | 'replay' };
export function workshop(s: State, a: Action): State {
  if (a.type === 'replay') return opening;
  if (a.type === 'encore')
    return s.phase === 'house' ? { ...s, sung: a.bird, result: 'song' } : s;
  if (a.type === 'show')
    return s.phase === 'ready'
      ? { ...s, phase: 'house', result: 'house', sung: null }
      : s;
  if (s.phase !== 'work') return s;
  if (a.type === 'bird')
    return s.order.includes(a.bird)
      ? s
      : { ...s, bird: a.bird, part: 'roof', result: 'start', contact: null };
  if (a.type === 'part') return { ...s, part: a.part };
  if (a.type === 'restore')
    return {
      ...s,
      rigs: { ...s.rigs, [s.bird]: a.rig },
      contact: null,
      result: 'adjust',
    };
  const rig = s.rigs[s.bird];
  if (a.type === 'move') {
    const moved = slide(s.bird, rig, a.part, a.to);
    return {
      ...s,
      part: a.part,
      rigs: { ...s.rigs, [s.bird]: moved.rig },
      contact: moved.contact,
      result: moved.contact ? 'blocked' : 'adjust',
    };
  }
  if (!windowFor(rig)) return { ...s, result: 'early' };
  const order = [...s.order, s.bird],
    last = order.length === 2,
    other = s.bird === 'gold' ? 'blue' : 'gold';
  return {
    ...s,
    order,
    bird: last ? s.bird : other,
    phase: last ? 'ready' : 'work',
    part: 'roof',
    result: last ? 'ready' : 'next',
    contact: null,
  };
}
