export type Who = 0 | 1;
export type Place = readonly [number, number];
export type Direction = 'left' | 'right' | 'up' | 'down';
export type Colour = 'peach' | 'mint' | 'violet';
export const colours = {
  peach: '#ff9678',
  mint: '#48c9ab',
  violet: '#a58fe0',
} as const;
export type Pond = { start: Place; goals: Place; rocks: readonly number[] };
export const ponds: readonly [Pond, Pond] = [
  { start: [5, 18], goals: [7, 9], rocks: [3, 11] },
  { start: [15, 8], goals: [6, 15], rocks: [1, 13] },
];
export const step: Record<Direction, Place> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
};
export const directions = ['left', 'right', 'up', 'down'] as const;
export const other = (i: Who): Who => (i === 0 ? 1 : 0);
export type Track = {
  who: Who;
  dir: Direction;
  from: number;
  to: number;
  length: number;
  stop: 'friend' | 'edge' | 'snow';
  colour: Colour;
};
export const cell = (p: number) => ({
  x: 100 + (p % 5) * 85,
  y: 66 + Math.floor(p / 5) * 85,
});
export function glide(
  p: Pond,
  where: Place,
  who: Who,
  dir: Direction,
  colour: Colour,
): Track {
  const start = where[who],
    [dx, dy] = step[dir];
  let x = start % 5,
    y = Math.floor(start / 5),
    length = 0;
  let stop: Track['stop'] = 'edge';
  for (;;) {
    const X = x + dx,
      Y = y + dy,
      n = Y * 5 + X;
    if (X < 0 || X >= 5 || Y < 0 || Y >= 4) break;
    if (p.rocks.includes(n)) {
      stop = 'snow';
      break;
    }
    if (n === where[other(who)]) {
      stop = 'friend';
      break;
    }
    x = X;
    y = Y;
    length++;
  }
  return { who, dir, from: start, to: y * 5 + x, length, stop, colour };
}
export function after(pos: Place, t: Track): Place {
  return t.who === 0 ? [t.to, pos[1]] : [pos[0], t.to];
}
export const locate = (p: Pond, tracks: readonly Track[]) =>
  tracks.reduce<Place>(after, p.start);
export const home = (p: Pond, pos: Place) =>
  pos[0] === p.goals[0] && pos[1] === p.goals[1];
export function clue(p: Pond, start: Place): Track | null {
  if (home(p, start)) return null;
  const queue: { pos: Place; first: Track | null }[] = [
      { pos: start, first: null },
    ],
    seen = new Set([start.join()]);
  for (const item of queue)
    for (const who of [0, 1] as const)
      for (const d of directions) {
        const t = glide(p, item.pos, who, d, 'peach');
        if (!t.length) continue;
        const pos = after(item.pos, t),
          first = item.first ?? t;
        if (home(p, pos)) return first;
        if (!seen.has(pos.join())) {
          seen.add(pos.join());
          queue.push({ pos, first });
        }
      }
  return null;
}
export function travel(t: Track, f: number) {
  const a = cell(t.from),
    b = cell(t.to),
    u = Math.max(0, Math.min(1, f));
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
}
export function towards(dx: number, dy: number): Direction {
  return Math.abs(dx) > Math.abs(dy)
    ? dx < 0
      ? 'left'
      : 'right'
    : dy < 0
      ? 'up'
      : 'down';
}
