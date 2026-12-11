export type Point = { x: number; y: number };
export const posts = ['arch', 'pine', 'shell'] as const;
export const birds = ['swallow', 'finch'] as const;
export const ledges = [
  'east',
  'southeast',
  'southwest',
  'west',
  'northwest',
  'northeast',
] as const;
export type Post = (typeof posts)[number];
export type Bird = (typeof birds)[number];
export type Ledge = (typeof ledges)[number];
const halfHeight = 61 * Math.sqrt(3),
  side = 58.5 * Math.sqrt(3);
export const shelves: Record<Ledge, Point> = {
  east: { x: 472, y: 200 },
  southeast: { x: 411, y: 200 + halfHeight },
  southwest: { x: 289, y: 200 + halfHeight },
  west: { x: 228, y: 200 },
  northwest: { x: 289, y: 200 - halfHeight },
  northeast: { x: 411, y: 200 - halfHeight },
};
export const stations: Record<Post, Point> = {
  arch: { x: 350, y: 327 },
  pine: { x: 350 + side, y: 141.5 },
  shell: { x: 350 - side, y: 141.5 },
};
const rounds: readonly Record<Bird, Ledge>[] = [
  { swallow: 'northwest', finch: 'southeast' },
  { swallow: 'east', finch: 'southwest' },
  { swallow: 'west', finch: 'northeast' },
];
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const range = (post: Post, ledge: Ledge) =>
  distance(stations[post], shelves[ledge]);
export function possible(
  echoes: readonly { post: Post; r: number }[],
): readonly Ledge[] {
  return ledges.filter((site) =>
    echoes.every((e) => Math.abs(range(e.post, site) - e.r) < 0.01),
  );
}
export type EchoState = {
  phase: 'listen' | 'echo' | 'ready' | 'chorus';
  round: number;
  bird: Bird;
  selected: Ledge;
  last: Post | null;
  progress: number;
  heard: Record<Bird, readonly Post[]>;
  found: readonly Bird[];
  visit: Ledge | null;
  result: 'start' | 'calling' | 'echo' | 'same' | 'mist' | 'empty' | 'found';
};
export const opening: EchoState = {
  phase: 'listen',
  round: 0,
  bird: 'swallow',
  selected: 'east',
  last: null,
  progress: 0,
  heard: { swallow: [], finch: [] },
  found: [],
  visit: null,
  result: 'start',
};
export const homeOf = (s: EchoState, b: Bird) =>
  rounds[s.round % rounds.length]?.[b] ?? 'east';
export const traces = (s: EchoState, b: Bird) =>
  s.heard[b].map((post) => ({ post, r: range(post, homeOf(s, b)) }));
export type Action =
  | { type: 'bird'; bird: Bird }
  | { type: 'call'; post: Post }
  | { type: 'advance'; fraction: number }
  | { type: 'select' | 'look'; site: Ledge }
  | { type: 'chorus' | 'replay' };
export function followEcho(s: EchoState, a: Action): EchoState {
  if (a.type === 'replay')
    return { ...opening, round: (s.round + 1) % rounds.length };
  if (a.type === 'chorus')
    return s.phase === 'ready' ? { ...s, phase: 'chorus' } : s;
  if (a.type === 'advance') {
    if (s.phase !== 'echo' || !s.last) return s;
    const progress = Math.max(s.progress, Math.min(1, a.fraction));
    if (progress < 1) return { ...s, progress };
    const previous = s.heard[s.bird],
      repeated = previous.includes(s.last);
    return {
      ...s,
      phase: 'listen',
      progress,
      result: repeated ? 'same' : 'echo',
      heard: {
        ...s.heard,
        [s.bird]: repeated ? previous : [...previous, s.last],
      },
    };
  }
  if (s.phase !== 'listen') return s;
  switch (a.type) {
    case 'bird':
      return s.found.includes(a.bird)
        ? s
        : {
            ...s,
            bird: a.bird,
            last: s.heard[a.bird].at(-1) ?? null,
            visit: null,
            result: s.heard[a.bird].length ? 'echo' : 'start',
          };
    case 'call':
      return {
        ...s,
        phase: 'echo',
        last: a.post,
        progress: 0.25,
        result: 'calling',
        visit: null,
      };
    case 'select':
      return { ...s, selected: a.site, visit: null };
    case 'look': {
      const possibilities = possible(traces(s, s.bird)),
        visited = { ...s, selected: a.site, visit: a.site };
      if (!possibilities.includes(a.site))
        return { ...visited, result: 'empty' };
      if (possibilities.length !== 1) return { ...visited, result: 'mist' };
      const found = [...s.found, s.bird],
        next = birds.find((id) => !found.includes(id));
      return {
        ...visited,
        found,
        bird: next ?? s.bird,
        last: next ? (s.heard[next].at(-1) ?? null) : s.last,
        result: 'found',
        phase: next ? 'listen' : 'ready',
      };
    }
  }
}
