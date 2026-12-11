export type Cup = 0 | 1 | 2;
export type Pair = 0 | 1;
export type Order = readonly [Cup, Cup, Cup];
export type Spot = { x: number; y: number };
export type Phase = 'hide' | 'swap' | 'guess' | 'review' | 'found' | 'tea';
export type Visit = {
  round: Pair;
  cup: Cup;
  start: Order;
  exchanges: Pair[];
  finish: Order;
};
export type Picnic = {
  round: Pair;
  phase: Phase;
  order: Order;
  carrier: Cup | null;
  exchanges: Pair[];
  pair: Pair | null;
  progress: number;
  shown: Cup | null;
  review: number;
  guests: Visit[];
  chosen: Pair;
};
export const slots = [0, 1, 2] as const;
export const slotX = (slot: Cup) => 112 + 188 * slot;
const limit = (n: number) => Math.min(1, Math.max(0, n));
const starting = (round: Pair): Order => (round === 0 ? [0, 1, 2] : [2, 0, 1]);
export function start(round: Pair = 0): Picnic {
  return {
    round,
    phase: 'hide',
    order: starting(round),
    carrier: null,
    exchanges: [],
    pair: null,
    progress: 0,
    shown: null,
    review: 0,
    guests: [],
    chosen: 0,
  };
}
export function exchange(order: Order, pair: Pair): Order {
  return pair === 0
    ? [order[1], order[0], order[2]]
    : [order[0], order[2], order[1]];
}
export function hide(s: Picnic, slot: Cup): Picnic {
  if (s.phase !== 'hide') return s;
  return { ...s, phase: 'swap', carrier: s.order[slot] };
}
export function pull(s: Picnic, pair: Pair, amount: number): Picnic {
  if (
    s.phase !== 'swap' ||
    (s.pair !== null && s.pair !== pair) ||
    !Number.isFinite(amount)
  )
    return s;
  const progress = limit(amount);
  if (progress < 1) return { ...s, pair: progress > 0 ? pair : null, progress };
  const exchanges = [...s.exchanges, pair];
  return {
    ...s,
    exchanges,
    order: exchange(s.order, pair),
    pair: null,
    progress: 0,
    phase: exchanges.length === 2 ? 'guess' : 'swap',
  };
}
export function lookBack(s: Picnic): Picnic {
  if (s.phase !== 'guess') return s;
  return { ...s, phase: 'review', review: 0, shown: null };
}
export function retrace(s: Picnic, amount: number): Picnic {
  if (s.phase !== 'review' || !Number.isFinite(amount)) return s;
  const review = limit(amount);
  return { ...s, review, phase: review === 1 ? 'guess' : 'review' };
}
export function lift(s: Picnic, slot: Cup): Picnic {
  if (s.phase !== 'guess' || s.carrier === null) return s;
  return {
    ...s,
    shown: s.order[slot],
    phase: s.order[slot] === s.carrier ? 'found' : 'guess',
  };
}
export function nextGuest(s: Picnic): Picnic {
  if (s.phase !== 'found' || s.carrier === null) return s;
  const guests = [
    ...s.guests,
    {
      round: s.round,
      cup: s.carrier,
      start: starting(s.round),
      exchanges: [...s.exchanges],
      finish: s.order,
    },
  ];
  return s.round === 0
    ? { ...start(1), guests }
    : { ...s, phase: 'tea', guests, chosen: 1 };
}
export function pointOf(slot: Cup, pair: Pair | null, t: number): Spot {
  const x = slotX(slot),
    y = 221;
  if (pair === null || (slot !== pair && slot !== pair + 1) || t <= 0)
    return { x, y };
  const side = slot === pair ? 1 : -1;
  return {
    x: x + (side * 188 * (1 - Math.cos(Math.PI * t))) / 2,
    y: y - side * 57 * Math.sin(Math.PI * t),
  };
}
function recorded(start: Order, swaps: readonly Pair[], position: number) {
  const at = limit(position) * swaps.length,
    turns = Math.floor(at);
  let order = start;
  for (let n = 0; n < turns; n++) {
    const pair = swaps[n];
    if (pair !== undefined) order = exchange(order, pair);
  }
  return { order, pair: swaps[turns] ?? null, t: at - turns };
}
export function tableau(s: Picnic) {
  return s.phase === 'review'
    ? recorded(starting(s.round), s.exchanges, s.review)
    : { order: s.order, pair: s.pair, t: s.progress };
}
export function toyTrail(v: Visit): Spot[] {
  return Array.from({ length: 33 }, (_, i) => {
    const { order, pair, t } = recorded(v.start, v.exchanges, i / 32);
    return pointOf(order.indexOf(v.cup) as Cup, pair, t);
  });
}
