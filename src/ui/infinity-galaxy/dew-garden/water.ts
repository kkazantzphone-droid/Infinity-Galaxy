export type Vessel = 0 | 1 | 2;
export const vessels = [0, 1, 2] as const;
export type Amounts = readonly [number, number, number];
export const capacity: Amounts = [5, 3, 2];
export const thirst: Amounts = [1, 2, 2];
export const initial: Amounts = [5, 0, 0];
export function pour(amounts: Amounts, from: Vessel, to: Vessel): Amounts {
  const count = Math.min(amounts[from], capacity[to] - amounts[to]);
  if (from === to || count === 0) return amounts;
  const next: [number, number, number] = [...amounts];
  next[from] -= count;
  next[to] += count;
  return next;
}
// Search the small set of possible fills for a shortest route to a thirsty bed.
export function hint(amounts: Amounts, watered: number) {
  type Move = { from: Vessel; to: Vessel; bed: boolean };
  const queue: { amounts: Amounts; first?: Move }[] = [{ amounts }];
  const seen = new Set([amounts.join(',')]);
  for (const step of queue) {
    for (const from of vessels) {
      for (const to of vessels) {
        if (
          from !== 0 &&
          !(watered & (1 << to)) &&
          step.amounts[from] === thirst[to]
        )
          return step.first ?? { from, to, bed: true };
      }
    }
    for (const from of vessels)
      for (const to of vessels) {
        const next = pour(step.amounts, from, to);
        const key = next.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({
          amounts: next,
          first: step.first ?? { from, to, bed: false },
        });
      }
  }
  return undefined;
}
