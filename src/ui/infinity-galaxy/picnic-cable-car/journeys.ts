export type Stage = 0 | 1;
export type Bank = 0 | 1;
export type Passenger =
  'puppy' | 'rabbit' | 'carrots' | 'kitten' | 'yarn' | 'bone';
export const guests: readonly (readonly Passenger[])[] = [
  ['puppy', 'rabbit', 'carrots'],
  ['kitten', 'yarn', 'puppy', 'bone'],
];
export const busyPairs: readonly (readonly (readonly [
  Passenger,
  Passenger,
])[])[] = [
  [
    ['puppy', 'rabbit'],
    ['rabbit', 'carrots'],
  ],
  [
    ['kitten', 'yarn'],
    ['puppy', 'kitten'],
    ['puppy', 'bone'],
  ],
];
export const seats = (stage: Stage) => stage + 1;
export type Stop = { bank: Bank; places: Record<Passenger, Bank> };
export type Crossing = { from: Bank; guests: Passenger[]; end: Stop };
export const start = (): Stop => ({
  bank: 0,
  places: { puppy: 0, rabbit: 0, carrots: 0, kitten: 0, yarn: 0, bone: 0 },
});
export const other = (bank: Bank): Bank => (bank === 0 ? 1 : 0);
export function waiting(stage: Stage, stop: Stop, bank: Bank) {
  return (guests[stage] ?? []).filter((g) => stop.places[g] === bank);
}
export function pick(
  stage: Stage,
  stop: Stop,
  loaded: readonly Passenger[],
  next: Passenger,
): Passenger[] {
  if (!guests[stage]?.includes(next) || stop.places[next] !== stop.bank)
    return [...loaded];
  if (loaded.includes(next)) return loaded.filter((g) => g !== next);
  return loaded.length < seats(stage) ? [...loaded, next] : [...loaded];
}
export function risk(stage: Stage, stop: Stop, loaded: readonly Passenger[]) {
  const unattended = waiting(stage, stop, stop.bank).filter(
    (g) => !loaded.includes(g),
  );
  return (busyPairs[stage] ?? []).find(
    ([a, b]) => unattended.includes(a) && unattended.includes(b),
  );
}
export function cross(
  stage: Stage,
  stop: Stop,
  loaded: readonly Passenger[],
): Crossing | null {
  const travellers = [...new Set(loaded)];
  if (
    travellers.length !== loaded.length ||
    travellers.length > seats(stage) ||
    travellers.some((g) => !waiting(stage, stop, stop.bank).includes(g)) ||
    risk(stage, stop, travellers)
  )
    return null;
  const bank = other(stop.bank),
    places = { ...stop.places };
  for (const g of travellers) places[g] = bank;
  return { from: stop.bank, guests: travellers, end: { bank, places } };
}
export const finished = (stage: Stage, stop: Stop) =>
  stop.bank === 1 && waiting(stage, stop, 0).length === 0;
export function lastArrivals(
  stage: Stage,
  rows: readonly Crossing[],
): Passenger[] {
  const order: Passenger[] = [];
  for (const row of rows) {
    for (const g of row.guests) {
      const i = order.indexOf(g);
      if (i >= 0) order.splice(i, 1);
      if (row.end.bank === 1) order.push(g);
    }
  }
  return order.filter((g) => guests[stage]?.includes(g));
}
export function car(bank: Bank, progress: number) {
  const t = bank ? 1 - progress : progress;
  return { x: 171 + 198 * t, y: 169 + 19 * 4 * t * (1 - t) };
}
export function visit(stage: Stage, stop: Stop) {
  return (
    String(stop.bank) +
    (guests[stage] ?? []).map((g) => stop.places[g]).join('')
  );
}
export function possible(stage: Stage, stop: Stop): Passenger[][] {
  const here = waiting(stage, stop, stop.bank),
    sets: Passenger[][] = [[]];
  for (const g of here) {
    for (const row of sets.slice())
      if (row.length < seats(stage)) sets.push([...row, g]);
  }
  return sets;
}
export function suggest(stage: Stage, stop: Stop): Passenger[] | null {
  if (finished(stage, stop)) return null;
  const seen = new Set([visit(stage, stop)]),
    queue: { at: Stop; first: Passenger[] | null }[] = [
      { at: stop, first: null },
    ];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (!node) continue;
    for (const party of possible(stage, node.at)) {
      const next = cross(stage, node.at, party);
      if (!next) continue;
      const key = visit(stage, next.end);
      if (seen.has(key)) continue;
      seen.add(key);
      const first = node.first ?? party;
      if (finished(stage, next.end)) return first;
      queue.push({ at: next.end, first });
    }
  }
  return null;
}
