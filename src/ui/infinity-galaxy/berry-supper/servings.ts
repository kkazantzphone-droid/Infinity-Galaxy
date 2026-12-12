export type Guest = 'rabbit' | 'robin';
export type Serving = { guest: Guest; amount: number };
export type Table = { remaining: number; servings: Serving[] };
export function layTable(berries: number): Table {
  return { remaining: berries, servings: [] };
}
/** The gold berry is last on the trail. Each guest takes one or two in order. */
export function serve(table: Table, amount: 1 | 2): Table {
  if (amount > table.remaining) return table;
  const guest = table.servings.length % 2 === 0 ? 'rabbit' : 'robin';
  return {
    remaining: table.remaining - amount,
    servings: [...table.servings, { guest, amount }],
  };
}
export function undoServing(table: Table): Table {
  const last = table.servings.at(-1);
  return last
    ? {
        remaining: table.remaining + last.amount,
        servings: table.servings.slice(0, -1),
      }
    : table;
}
