export type Pond = 0 | 1;
export type P = { x: number; y: number };
export type Hop = {
  from: number;
  over: number;
  to: number;
  jumper: number;
  guest: number;
};
export type RecordPond = { pond: Pond; hops: Hop[] };
export type JumpGame = {
  pond: Pond;
  phase: 'pond' | 'picnic';
  hops: Hop[];
  chosen: number;
  target: number;
  kept: RecordPond[];
  view: Pond | null;
  frame: number;
  note:
    | 'first'
    | 'pick'
    | 'land'
    | 'short'
    | 'water'
    | 'splash'
    | 'rest'
    | 'undo'
    | 'ready'
    | 'second'
    | 'picnic'
    | 'film';
};
const grids = [
  ['00', '10', '20', '30', '11', '21', '12', '22'],
  ['10', '20', '01', '11', '21', '31', '02', '12', '22', '32'],
] as const;
const starts = [
  [4, 5, 6, 7],
  [0, 4, 5, 6, 7],
] as const;
export const pads = (pond: Pond): P[] =>
  grids[pond].map((s) => ({
    x: 89 + Number(s[0]) * 140,
    y: 89 + Number(s[1]) * 107,
  }));
export function initial(pond: Pond) {
  const slots: number[] = Array.from({ length: grids[pond].length }, () => -1);
  starts[pond].forEach((pad, frog) => {
    slots[pad] = frog;
  });
  return slots;
}
export function seats(pond: Pond, hops: readonly Hop[], count = hops.length) {
  const board = initial(pond);
  for (const move of hops.slice(0, count)) {
    board[move.from] = -1;
    board[move.over] = -1;
    board[move.to] = move.jumper;
  }
  return board;
}
export function legal(pond: Pond, board: readonly number[]): Hop[] {
  const coords: readonly string[] = grids[pond],
    moves: Hop[] = [];
  for (const [from, a] of coords.entries()) {
    const jumper = board[from] ?? -1;
    if (jumper < 0) continue;
    const x = Number(a[0]),
      y = Number(a[1]);
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const) {
      const mx = x + dx,
        my = y + dy,
        tx = x + 2 * dx,
        ty = y + 2 * dy;
      if (mx < 0 || my < 0 || tx < 0 || ty < 0) continue;
      const over = coords.indexOf(String(mx) + my),
        to = coords.indexOf(String(tx) + ty);
      const guest = board[over] ?? -1;
      if (over >= 0 && to >= 0 && guest >= 0 && board[to] === -1)
        moves.push({ from, over, to, jumper, guest });
    }
  }
  return moves;
}
export function start(pond: Pond = 0): JumpGame {
  const first = legal(pond, initial(pond))[0];
  if (!first) throw new Error('A frog pond needs an opening jump.');
  return {
    pond,
    phase: 'pond',
    hops: [],
    chosen: first.from,
    target: first.to,
    kept: [],
    view: null,
    frame: 0,
    note: pond === 0 ? 'first' : 'second',
  };
}
export function pick(s: JumpGame, from: number): JumpGame {
  if (s.phase !== 'pond') return s;
  const board = seats(s.pond, s.hops);
  if ((board[from] ?? -1) < 0) return s;
  const next = legal(s.pond, board).find((m) => m.from === from);
  return {
    ...s,
    chosen: from,
    target: next?.to ?? -1,
    note: next ? 'land' : s.note === 'ready' ? 'ready' : 'pick',
  };
}
export function jump(s: JumpGame, from: number, to: number): JumpGame {
  if (s.phase !== 'pond') return s;
  const board = seats(s.pond, s.hops),
    m = legal(s.pond, board).find((v) => v.from === from && v.to === to);
  if (!m) return { ...s, note: to < 0 ? 'water' : 'short' };
  const hops = [...s.hops, m],
    after = seats(s.pond, hops),
    options = legal(s.pond, after),
    lead = options.find((v) => v.from === to) ?? options[0];
  return {
    ...s,
    hops,
    chosen: lead?.from ?? to,
    target: lead?.to ?? -1,
    note:
      hops.length === starts[s.pond].length - 1
        ? 'ready'
        : lead
          ? 'splash'
          : 'rest',
  };
}
export function undo(s: JumpGame): JumpGame {
  const last = s.hops.at(-1);
  if (s.phase !== 'pond' || !last) return s;
  return {
    ...s,
    hops: s.hops.slice(0, -1),
    chosen: last.from,
    target: last.to,
    note: 'undo',
  };
}
export function cycle(s: JumpGame, what: 'frog' | 'pad'): JumpGame {
  const options = legal(s.pond, seats(s.pond, s.hops));
  if (s.phase !== 'pond' || !options.length) return s;
  if (what === 'frog') {
    const from = [...new Set(options.map((v) => v.from))];
    return pick(
      s,
      from[(from.indexOf(s.chosen) + 1) % from.length] ?? s.chosen,
    );
  }
  const to = options.filter((v) => v.from === s.chosen).map((v) => v.to);
  if (!to.length) return s;
  return {
    ...s,
    target: to[(to.indexOf(s.target) + 1) % to.length] ?? s.target,
    note: 'land',
  };
}
export function nearestPad(pond: Pond, p: P) {
  const tiles = pads(pond);
  let best = -1,
    min = 1;
  tiles.forEach((v, i) => {
    const d = ((p.x - v.x) / 62) ** 2 + ((p.y - v.y) / 52) ** 2;
    if (d <= min) {
      best = i;
      min = d;
    }
  });
  return best;
}
export const ready = (s: JumpGame) =>
  s.hops.length === starts[s.pond].length - 1;
export function keep(s: JumpGame): JumpGame {
  if (s.phase !== 'pond' || !ready(s)) return s;
  const kept = [...s.kept, { pond: s.pond, hops: s.hops }];
  return s.pond === 0
    ? { ...start(1), kept }
    : { ...s, phase: 'picnic', view: null, kept, note: 'picnic' };
}
export function watch(s: JumpGame, view: Pond | null): JumpGame {
  if (s.phase !== 'picnic') return s;
  return { ...s, view, frame: 0, note: view === null ? 'picnic' : 'film' };
}
export function frame(s: JumpGame, n: number): JumpGame {
  const recording = s.view === null ? undefined : s.kept[s.view];
  if (s.phase !== 'picnic' || !recording || !Number.isFinite(n)) return s;
  return {
    ...s,
    frame: Math.max(0, Math.min(recording.hops.length, Math.trunc(n))),
  };
}
