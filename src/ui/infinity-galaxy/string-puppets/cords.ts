export type Scene = 0 | 1;
export type Joint = 0 | 1 | 2 | 3;
export type Knot = 0 | 1 | 2;
export type Ties = [Knot, Knot, Knot, Knot];
export type P = { x: number; y: number };
export type Beat = { pull: number; ties: Ties };
export type Show = { scene: Scene; beats: Beat[] };
export type Play = {
  scene: Scene;
  phase: 'bench' | 'theatre';
  joint: Joint;
  ties: Ties;
  pull: number;
  beats: Beat[];
  raised: boolean;
  danced: boolean;
  kept: Show[];
  selected: Scene;
  at: number;
};
export const joints: readonly Joint[] = [0, 1, 2, 3];
export const limit = 26;
const radians = (x: number) => (x * Math.PI) / 180;
const deg = (x: number) => (x * 180) / Math.PI;
const clamp = (x: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, x));
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export const side = (joint: Joint) => (joint % 2 === 0 ? -1 : 1);
export function hinge(scene: Scene, joint: Joint): P {
  const arm = joint < 2;
  return {
    x:
      (scene === 0 ? 225 : 221) +
      side(joint) * (arm ? (scene === 0 ? 22 : 14) : 18),
    y: arm ? (scene === 0 ? 103 : 100) : 157,
  };
}
export function guide(scene: Scene, joint: Joint): P {
  const h = hinge(scene, joint),
    arm = joint < 2;
  return { x: h.x + side(joint) * (arm ? 53 : 46), y: h.y - (arm ? 32 : 17) };
}
const baseAngle = (scene: Scene, joint: Joint) =>
  joint < 2 ? (scene === 0 ? 25 : 31) : scene === 0 ? 17 : 9;
const notch = (joint: Joint, k: 1 | 2) =>
  joint < 2 ? (k === 1 ? 25 : 36) : k === 1 ? 23 : 33;
export function hole(scene: Scene, joint: Joint, k: 1 | 2, lift: number): P {
  const pivot = hinge(scene, joint),
    theta = radians(baseAngle(scene, joint) + lift),
    r = notch(joint, k);
  return {
    x: pivot.x + side(joint) * Math.sin(theta) * r,
    y: pivot.y + Math.cos(theta) * r,
  };
}
const eyeY = 221;
export const ring = (pull: number): P => ({ x: 225, y: eyeY + 32 + pull });
export function linkage(scene: Scene, joint: Joint, knot: Knot, pull: number) {
  const pivot = hinge(scene, joint),
    pulley = guide(scene, joint),
    eye = { x: pulley.x, y: eyeY + pull };
  const holeId = knot || 1,
    rest = hole(scene, joint, holeId, 0),
    slack = knot === 2 ? 9 : 4;
  const freeLength = dist(pulley, rest) + eyeY - pulley.y + slack;
  let angle = 0;
  if (knot !== 0 && pull > slack) {
    const remaining = freeLength - (eye.y - pulley.y);
    const reach = dist(pulley, pivot),
      r = notch(joint, holeId);
    const bearing = Math.atan2(
      Math.abs(pulley.x - pivot.x),
      pulley.y - pivot.y,
    );
    const cosine = clamp(
      (reach * reach + r * r - remaining * remaining) / (2 * reach * r),
      -1,
      1,
    );
    angle = Math.max(
      0,
      deg(bearing - Math.acos(cosine)) - baseAngle(scene, joint),
    );
  }
  const pin = hole(scene, joint, holeId, angle);
  const end = knot
    ? pin
    : { x: pulley.x + side(joint) * 8, y: pulley.y + 40 - pull };
  const loose = knot
    ? Math.max(0, freeLength - dist(pulley, pin) - dist(pulley, eye))
    : 0;
  return {
    pivot,
    pulley,
    eye,
    pin,
    end,
    angle,
    length: freeLength,
    loose,
    tight: knot !== 0 && pull > slack,
  };
}
const copy = (ties: Ties): Ties => [...ties];
export function begin(scene: Scene = 0, kept: Show[] = []): Play {
  const ties: Ties = scene === 0 ? [0, 1, 1, 2] : [2, 1, 2, 0];
  return {
    scene,
    phase: 'bench',
    joint: scene === 0 ? 0 : 3,
    ties,
    pull: 0,
    beats: [{ pull: 0, ties: copy(ties) }],
    raised: false,
    danced: false,
    kept,
    selected: 0,
    at: 0,
  };
}
const same = (a: Ties, b: Ties) => a.every((v, i) => v === b[i]);
function record(s: Play, pull: number, ties: Ties): Beat[] {
  const out = s.beats.slice(),
    last = out.at(-1),
    earlier = out.at(-2);
  if (last && same(last.ties, ties) && Math.abs(last.pull - pull) < 0.01)
    return out;
  // A single continuous pull is one motion. Keep its actual turning points.
  if (
    last &&
    earlier &&
    same(earlier.ties, ties) &&
    same(last.ties, ties) &&
    (pull - last.pull) * (last.pull - earlier.pull) > 0
  )
    out.pop();
  out.push({ pull, ties: copy(ties) });
  return out;
}
export function tug(s: Play, value: number): Play {
  if (s.phase !== 'bench') return s;
  const pull = clamp(value, 0, limit);
  const all = joints.every(
    (j) => linkage(s.scene, j, s.ties[j], pull).angle >= 15,
  );
  const raised = s.raised || all;
  return {
    ...s,
    pull,
    beats: record(s, pull, s.ties),
    raised,
    danced: s.danced || (raised && pull < 1),
  };
}
export function tie(s: Play, j: Joint, k: Knot): Play {
  if (s.phase !== 'bench') return s;
  const ties = copy(s.ties);
  ties[j] = k;
  if (s.ties[j] === k) return { ...s, joint: j };
  return {
    ...s,
    joint: j,
    ties,
    beats: record(s, s.pull, ties),
    raised: false,
    danced: false,
  };
}
export function keep(s: Play): Play {
  if (!s.danced || s.phase !== 'bench') return s;
  const kept = [
    ...s.kept,
    {
      scene: s.scene,
      beats: s.beats.map((b) => ({ ...b, ties: copy(b.ties) })),
    },
  ];
  return s.scene === 0
    ? begin(1, kept)
    : { ...s, phase: 'theatre', kept, selected: 0, at: 0 };
}
export function sample(show: Show, time: number): Beat {
  const x = clamp(time, 0, Math.max(0, show.beats.length - 1)),
    i = Math.floor(x);
  const a = show.beats[i] ?? { pull: 0, ties: [0, 0, 0, 0] as Ties },
    b = show.beats[i + 1];
  return b && same(a.ties, b.ties)
    ? { ties: a.ties, pull: a.pull + (b.pull - a.pull) * (x - i) }
    : a;
}
