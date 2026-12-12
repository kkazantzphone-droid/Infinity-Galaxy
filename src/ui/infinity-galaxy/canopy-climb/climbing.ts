export type Point = { x: number; y: number };
export type Hand = 'left' | 'right';
export type Holds = Record<Hand, number>;
export type Orchid = 'pink' | 'gold';
export const knots: Point[] = [
  { x: 53, y: 122 },
  { x: 115, y: 214 },
  { x: 176, y: 100 },
  { x: 207, y: 260 },
  { x: 273, y: 148 },
  { x: 304, y: 293 },
  { x: 368, y: 78 },
  { x: 393, y: 207 },
  { x: 463, y: 104 },
  { x: 465, y: 277 },
  { x: 545, y: 174 },
];
export const reach = 166;
export const grip = (id: number): Point => {
  const p = knots[id];
  if (!p) throw new RangeError('Missing canopy branch');
  return p;
};
export const other = (hand: Hand): Hand => (hand === 'left' ? 'right' : 'left');
export const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const blossom = (id: number): Orchid | null =>
  id === 8 ? 'pink' : id === 9 ? 'gold' : null;
export interface GripState {
  holds: Holds;
  orchid: Orchid | null;
  stop: number;
  resting: boolean;
}
export function beginning(): GripState {
  return {
    holds: { left: 0, right: 1 },
    orchid: null,
    stop: 1,
    resting: false,
  };
}
export type Result = 'reach' | 'far' | 'hold' | 'orchid' | 'need' | 'home';
export function handFor(holds: Holds, goal: Point): Hand {
  return length(grip(holds.left), goal) > length(grip(holds.right), goal)
    ? 'left'
    : 'right';
}
export function grasp(
  state: GripState,
  id: number,
  using?: Hand,
): { next: GripState; result: Result } {
  const { holds } = state;
  if (id === holds.left || id === holds.right) {
    if (id === 10 && state.orchid && !state.resting)
      return { next: { ...state, stop: 10, resting: true }, result: 'home' };
    return { next: state, result: id === 10 ? 'need' : 'hold' };
  }
  const goal = grip(id),
    hand = using ?? handFor(holds, goal),
    anchored = grip(holds[other(hand)]);
  if (length(anchored, goal) > reach) return { next: state, result: 'far' };
  const flower = blossom(id);
  const orchid = flower ?? state.orchid,
    resting = id === 10 && !!orchid;
  return {
    next: { holds: { ...holds, [hand]: id }, orchid, stop: id, resting },
    result: resting ? 'home' : id === 10 ? 'need' : flower ? 'orchid' : 'reach',
  };
}
export function wrist(anchor: Point, target: Point): Point {
  const distance = length(anchor, target);
  if (distance <= reach) return target;
  return {
    x: anchor.x + ((target.x - anchor.x) * reach) / distance,
    y: anchor.y + ((target.y - anchor.y) * reach) / distance,
  };
}
// The shoulder mass hangs below both grips, within each arm's usable length.
export function shoulders(a: Point, b: Point): Point {
  const x = (a.x + b.x) / 2;
  const drop = Math.sqrt(Math.max(0, (reach / 2) ** 2 - (a.x - x) ** 2));
  return { x, y: Math.min(a.y, b.y) + drop };
}
export function nearest(p: Point): number | null {
  let closest = 38,
    found: number | null = null;
  for (const [id, knot] of knots.entries()) {
    const d = length(knot, p);
    if (d <= closest) {
      closest = d;
      found = id;
    }
  }
  return found;
}
export function picturedMove(
  state: GripState,
): { id: number; hand: Hand } | null {
  const candidates = knots
    .map((goal, id) => ({ goal, id, hand: handFor(state.holds, goal) }))
    .filter(
      ({ id, hand }) =>
        id !== state.holds.left &&
        id !== state.holds.right &&
        length(grip(state.holds[other(hand)]), grip(id)) <= reach,
    );
  const dest = state.orchid
    ? 10
    : Math.abs(grip(state.holds.left).y - 104) +
          Math.abs(grip(state.holds.right).y - 104) <
        Math.abs(grip(state.holds.left).y - 277) +
          Math.abs(grip(state.holds.right).y - 277)
      ? 8
      : 9;
  const [best] = candidates
    .filter(({ id }) => !!state.orchid || id !== 10)
    .sort((a, b) => length(a.goal, grip(dest)) - length(b.goal, grip(dest)));
  return best ?? null;
}
