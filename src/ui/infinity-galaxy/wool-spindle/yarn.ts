export const colours = ['berry', 'cream', 'lake'] as const;
export type Colour = (typeof colours)[number];
export type Tag = 'star' | 'heart';
export type Single = { length: number; turns: number; colour: Colour };
export type Rope = { singles: [Single, Single]; turns: number };
type Draft = {
  singles: Single[];
  work: Single;
  ply: number;
  finished: Rope | null;
};
export type Result =
  | 'start'
  | 'pull'
  | 'spin'
  | 'short'
  | 'slip'
  | 'curl'
  | 'handed'
  | 'second'
  | 'together'
  | 'wrong'
  | 'loose'
  | 'balanced'
  | 'next'
  | 'ready'
  | 'fair';
export type State = {
  tag: Tag;
  drafts: Record<Tag, Draft>;
  kept: Tag[];
  fair: boolean;
  result: Result;
  lean: Record<Tag, number>;
};
export const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const fresh = (colour: Colour): Single => ({ length: 64, turns: 0, colour });
const draft = (first: Colour): Draft => ({
  singles: [],
  work: fresh(first),
  ply: 0,
  finished: null,
});
export const opening = (): State => ({
  tag: 'star',
  drafts: { star: draft('berry'), heart: draft('lake') },
  kept: [],
  fair: false,
  result: 'start',
  lean: { star: 0, heart: 0 },
});
export const width = (s: Single) => 13 * Math.sqrt(80 / s.length);
export const phase = (s: State) =>
  s.fair ? 'fair' : s.drafts[s.tag].singles.length < 2 ? 'single' : 'ply';
export const twistedLength = (s: Single) =>
  s.length /
  Math.sqrt(1 + ((2 * Math.PI * width(s) * 0.27 * s.turns) / s.length) ** 2);
export function balancedAt([a, b]: [Single, Single]) {
  const l = Math.min(twistedLength(a), twistedLength(b)),
    wa = width(a) ** 2,
    wb = width(b) ** 2;
  return (
    (-l *
      ((wa * a.turns) / twistedLength(a) + (wb * b.turns) / twistedLength(b))) /
    (wa + wb)
  );
}
export function lengths([a, b]: [Single, Single], ply: number) {
  const l = Math.min(twistedLength(a), twistedLength(b)),
    r = (width(a) + width(b)) * 0.24;
  return {
    length: l / Math.sqrt(1 + ((Math.PI * 2 * r * ply) / l) ** 2),
    radius: r,
  };
}
export function singleCheck(s: Single, first?: Single): Result | null {
  if (s.length < 77) return 'short';
  const amount = Math.abs(s.turns) / s.length;
  if (amount < 1 / 105) return 'slip';
  if (amount > 1 / 43) return 'curl';
  if (first && first.turns * s.turns <= 0) return 'handed';
  return null;
}
export function plyCheck(pair: [Single, Single], ply: number): Result | null {
  const target = balancedAt(pair);
  if (target * ply < 0) return 'wrong';
  const error = Math.abs(ply) - Math.abs(target),
    room = Math.max(0.31, Math.abs(target) * 0.22);
  return error < -room ? 'loose' : error > room ? 'curl' : null;
}
export function pairOf(d: Draft): [Single, Single] | null {
  const [a, b] = d.singles;
  return a && b ? [a, b] : null;
}
type Action =
  | { type: 'choose'; tag: Tag }
  | { type: 'colour'; colour: Colour }
  | { type: 'length' | 'turn'; value: number }
  | { type: 'keep' | 'undo' | 'show' | 'reset' | 'sway' };
export function spin(s: State, a: Action): State {
  const tag = s.tag,
    d = s.drafts[tag],
    pair = pairOf(d);
  const change = (next: Draft, result: Result, kept = s.kept): State => ({
    ...s,
    drafts: { ...s.drafts, [tag]: next },
    result,
    kept,
  });
  switch (a.type) {
    case 'reset':
      return opening();
    case 'choose':
      return {
        ...s,
        tag: a.tag,
        result: s.fair
          ? 'fair'
          : s.drafts[a.tag].finished
            ? 'ready'
            : s.drafts[a.tag].singles.length === 2
              ? 'together'
              : s.drafts[a.tag].singles.length === 1
                ? 'second'
                : 'start',
      };
    case 'show':
      return s.kept.length === 2
        ? { ...s, fair: true, result: 'fair', tag: s.kept[0] ?? tag }
        : s;
    case 'sway':
      return s.fair
        ? {
            ...s,
            lean: {
              ...s.lean,
              [tag]: s.lean[tag] === 0 ? 16 : s.lean[tag] > 0 ? -16 : 0,
            },
          }
        : s;
    case 'undo': {
      if (s.fair) return s;
      if (d.finished)
        return change(
          { ...d, finished: null },
          'together',
          s.kept.filter((t) => t !== tag),
        );
      const last = d.singles.at(-1);
      return last
        ? change(
            {
              ...d,
              singles: d.singles.slice(0, -1),
              work: { ...last },
              ply: 0,
            },
            'spin',
          )
        : change({ ...d, work: fresh(d.work.colour) }, 'start');
    }
    case 'colour':
      return !s.fair && !d.finished && !pair
        ? change({ ...d, work: { ...d.work, colour: a.colour } }, s.result)
        : s;
    case 'length':
      if (s.fair || d.finished || pair || !Number.isFinite(a.value)) return s;
      return change(
        { ...d, work: { ...d.work, length: clamp(a.value, 58, 144) } },
        'pull',
      );
    case 'turn': {
      if (s.fair || d.finished || !Number.isFinite(a.value)) return s;
      const turns = clamp(a.value, -6, 6);
      if (pair)
        return change(
          { ...d, ply: turns },
          plyCheck(pair, turns) ?? 'balanced',
        );
      const work = { ...d.work, turns };
      return change({ ...d, work }, singleCheck(work, d.singles[0]) ?? 'spin');
    }
    case 'keep': {
      if (s.fair || d.finished) return s;
      if (!pair) {
        const problem = singleCheck(d.work, d.singles[0]);
        if (problem) return { ...s, result: problem };
        const singles = [...d.singles, { ...d.work }];
        return change(
          {
            ...d,
            singles,
            ply: 0,
            work: fresh(d.work.colour === 'cream' ? 'lake' : 'cream'),
          },
          singles.length === 2 ? 'together' : 'second',
        );
      }
      const problem = plyCheck(pair, d.ply);
      if (problem) return { ...s, result: problem };
      const kept = [...s.kept, tag],
        next = change(
          { ...d, finished: { singles: pair, turns: d.ply } },
          kept.length === 2 ? 'ready' : 'next',
          kept,
        );
      return kept.length < 2
        ? { ...next, tag: tag === 'star' ? 'heart' : 'star' }
        : next;
    }
  }
}
export const inks: Record<Colour, [string, string]> = {
  berry: ['#bd4563', '#ffaba4'],
  cream: ['#edc668', '#fff0ad'],
  lake: ['#39a6a6', '#a8f3d9'],
};
export const px = (n: number) => Math.round(n * 100) / 100;
export function fiberPath(
  s: Single,
  f: number,
  loose: boolean,
  curled: boolean,
) {
  const L = s.length,
    n = 96,
    slack = loose ? 12 : 0;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      w = width(s),
      a = 2 * Math.PI * (s.turns * t + f / 3);
    const bow = curled
      ? Math.sin(t * 5 * Math.PI) * 10 * Math.sin(t * Math.PI)
      : 0;
    return (
      (i ? 'L' : 'M') +
      px(
        bow +
          (0.32 * w + slack * t) * Math.sin(a) +
          (loose ? 2 * t * Math.sin(t * 12 + f) : 0),
      ) +
      ' ' +
      px(t * L - (loose ? f * 3 * t : 0))
    );
  });
  return pts.join(' ');
}
export function pairedSections(rope: Rope) {
  const { length, radius } = lengths(rope.singles, rope.turns),
    error = rope.turns - balancedAt(rope.singles);
  const bend = clamp(Math.abs(error) - 0.65, 0, 2.4) * 7;
  const overlap = Math.min(...rope.singles.map(twistedLength));
  const point = (t: number, n: number, fibre: boolean) => {
    const a = 2 * Math.PI * rope.turns * t + n * Math.PI;
    const x =
      bend * Math.sin(Math.PI * t) * Math.sin(4 * Math.PI * t) +
      radius * Math.cos(a);
    if (!fibre) return [px(x), px(length * t)];
    const s = rope.singles[n === 0 ? 0 : 1];
    const spinAngle = (2 * Math.PI * s.turns * t * overlap) / twistedLength(s);
    const offset = width(s) * 0.22 * Math.sin(spinAngle + n * Math.PI);
    const dx =
      bend *
        Math.PI *
        (Math.cos(Math.PI * t) * Math.sin(4 * Math.PI * t) +
          4 * Math.sin(Math.PI * t) * Math.cos(4 * Math.PI * t)) -
      radius * 2 * Math.PI * rope.turns * Math.sin(a);
    const tangent = Math.hypot(dx, length);
    return [
      px(x + (offset * length) / tangent),
      px(length * t - (offset * dx) / tangent),
    ];
  };
  const groups = Math.max(8, Math.ceil(Math.abs(rope.turns) * 12));
  return Array.from({ length: groups }, (_, i) => {
    const mid = (i + 0.5) / groups,
      back = Math.sin(2 * Math.PI * rope.turns * mid) >= 0 ? 1 : 0;
    return [back, 1 - back].map((n) => {
      const curve = (fibre: boolean) =>
        Array.from(
          { length: 5 },
          (_, k) =>
            (k ? 'L' : 'M') + point((i + k / 4) / groups, n, fibre).join(' '),
        ).join(' ');
      return { n, path: curve(false), spun: curve(true) };
    });
  }).flat();
}
