export const pages = ['bird', 'bear'] as const,
  slots = ['moon', 'sun'] as const,
  eyes = ['near', 'middle', 'far'] as const;
export type Page = (typeof pages)[number];
export type Slot = (typeof slots)[number];
export type Eye = (typeof eyes)[number];
export type Point = { x: number; y: number };
export type Rig = {
  slot: Slot | null;
  eye: Eye | null;
  t: number;
  tested: boolean;
  kept: boolean;
};
const empty = (): Rig => ({
  slot: null,
  eye: null,
  t: 0,
  tested: false,
  kept: false,
});
export const armLength: Record<Eye, number> = { near: 28, middle: 48, far: 68 };
export const dir = (p: Page) => (p === 'bird' ? 1 : -1);
const radians = (x: number) => (x * Math.PI) / 180;
const rest = (page: Page) => radians(page === 'bird' ? 144 : 36);
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export function tab(page: Page, slot: Slot, t: number): Point {
  const x =
    page === 'bird' ? (slot === 'moon' ? -65 : -39) : slot === 'moon' ? 39 : 65;
  return { x: x + dir(page) * 80 * t, y: 75 };
}
export const handle = (page: Page, t: number): Point => ({
  x: dir(page) * (22 + 80 * t),
  y: 75,
});
export function eyeAt(page: Page, eye: Eye, turn: number): Point {
  const angle = rest(page) + radians(turn);
  return {
    x: Math.cos(angle) * armLength[eye],
    y: Math.sin(angle) * armLength[eye],
  };
}
export function looseStrip(page: Page, rig: Rig) {
  const hand = dir(page);
  if (rig.slot && rig.eye) return null;
  if (rig.slot)
    return { a: tab(page, rig.slot, 0), b: { x: -7 * hand, y: 33 } };
  if (rig.eye)
    return { a: eyeAt(page, rig.eye, 0), b: { x: -15 * hand, y: 70 } };
  return { a: { x: -86 * hand, y: 111 }, b: { x: -38 * hand, y: 110 } };
}
export function mechanism(page: Page, rig: Rig) {
  const { slot, eye, t } = rig;
  if (!slot || !eye) return { turn: 0, length: 0, a: null, b: null };
  const first = tab(page, slot, 0),
    joint = eyeAt(page, eye, 0),
    length = distance(first, joint),
    a = tab(page, slot, t),
    r = armLength[eye],
    d = Math.hypot(a.x, a.y);
  // The arm eye and the driving pin are the two ends of a rigid strip.
  // Keep the original intersection branch of the arm and strip circles.
  const side = Math.sign(first.x * joint.y - first.y * joint.x);
  const cos = (d * d + r * r - length * length) / (2 * d * r);
  const angle =
    Math.atan2(a.y, a.x) + side * Math.acos(Math.max(-1, Math.min(1, cos)));
  const delta = angle - rest(page),
    turn = (Math.atan2(Math.sin(delta), Math.cos(delta)) * 180) / Math.PI;
  return { turn, length, a, b: eyeAt(page, eye, turn) };
}
export function works(p: Page, r: Rig) {
  return (
    r.slot !== null && r.eye !== null && -dir(p) * mechanism(p, r).turn >= 30
  );
}
export type Book = {
  phase: 'build' | 'ready' | 'show';
  page: Page;
  rigs: Record<Page, Rig>;
  result:
    | 'choose'
    | 'attach'
    | 'linked'
    | 'loose'
    | 'moving'
    | 'twitch'
    | 'works'
    | 'kept'
    | 'both'
    | 'show';
};
export const opening: Book = {
  phase: 'build',
  page: 'bird',
  rigs: { bird: empty(), bear: empty() },
  result: 'choose',
};
export type Action =
  | { type: 'page'; page: Page }
  | { type: 'slot'; page: Page; slot: Slot }
  | { type: 'eye'; page: Page; eye: Eye }
  | { type: 'link'; page: Page; slot: Slot; eye: Eye }
  | { type: 'slide'; page: Page; t: number }
  | { type: 'miss'; page: Page }
  | { type: 'remove' | 'keep' | 'open' | 'replay' };
export function bind(s: Book, a: Action): Book {
  if (a.type === 'replay') return opening;
  if (a.type === 'open')
    return s.phase === 'ready'
      ? {
          ...s,
          phase: 'show',
          result: 'show',
          rigs: {
            bird: { ...s.rigs.bird, t: 0 },
            bear: { ...s.rigs.bear, t: 0 },
          },
        }
      : s;
  const page = 'page' in a ? a.page : s.page,
    r = s.rigs[page],
    other = page === 'bird' ? 'bear' : 'bird';
  const update = (rig: Rig, result: Book['result']): Book => ({
    ...s,
    page,
    rigs: { ...s.rigs, [page]: rig },
    result,
  });
  if (a.type === 'page')
    return {
      ...s,
      page,
      result:
        s.phase === 'show'
          ? 'show'
          : s.phase === 'ready'
            ? 'both'
            : r.kept
              ? 'kept'
              : r.slot && r.eye
                ? 'linked'
                : r.slot || r.eye
                  ? 'attach'
                  : 'choose',
    };
  if (a.type === 'slide') {
    if (!r.slot || !r.eye) return s;
    const next = { ...r, t: Math.max(0, Math.min(1, a.t)) },
      full = next.t >= 0.945;
    next.tested = r.tested || (full && works(page, next));
    return update(
      next,
      s.phase === 'show'
        ? 'show'
        : s.phase === 'ready'
          ? 'both'
          : full
            ? next.tested
              ? 'works'
              : 'twitch'
            : 'moving',
    );
  }
  if (s.phase === 'show') return s;
  if (a.type === 'remove')
    return { ...update(empty(), 'choose'), phase: 'build' };
  if (a.type === 'keep') {
    if (!r.tested) return { ...s, result: r.t >= 0.945 ? 'twitch' : 'linked' };
    const complete = { ...s.rigs, [page]: { ...r, kept: true } };
    return {
      ...s,
      rigs: complete,
      page: s.rigs[other].kept ? page : other,
      phase: s.rigs[other].kept ? 'ready' : 'build',
      result: s.rigs[other].kept ? 'both' : 'kept',
    };
  }
  if (r.kept) return s;
  if (a.type === 'miss') return { ...s, page, result: 'loose' };
  const slot = a.type === 'slot' || a.type === 'link' ? a.slot : r.slot,
    eye = a.type === 'eye' || a.type === 'link' ? a.eye : r.eye;
  return update(
    { ...r, slot, eye, t: 0, tested: false },
    slot && eye ? 'linked' : 'attach',
  );
}
