// Bells are indexed from smallest to largest. Each value names its current stand.
export type Stand = 0 | 1 | 2;
export const stands = [0, 1, 2] as const;
export type Tower = readonly [Stand, Stand, Stand];
export const atHome: Tower = [0, 0, 0];
export const atFestival = (bells: Tower) => bells.every((stand) => stand === 2);
export function carry(bells: Tower, from: Stand, to: Stand): Tower {
  const lifted = bells.indexOf(from);
  const restingOn = bells.indexOf(to);
  if (from === to || lifted < 0 || (restingOn >= 0 && lifted > restingOn))
    return bells;
  const next: [Stand, Stand, Stand] = [...bells];
  next[lifted] = to;
  return next;
}
// Search the small legal state graph so a child can recover after any detour.
export function nextCarry(bells: Tower): readonly [Stand, Stand] | null {
  if (atFestival(bells)) return null;
  type Step = { bells: Tower; first: readonly [Stand, Stand] | null };
  const queue: Step[] = [{ bells, first: null }];
  const visited = new Set([bells.join('')]);
  for (const current of queue) {
    for (const from of stands) {
      for (const to of stands) {
        const moved = carry(current.bells, from, to);
        const key = moved.join('');
        if (visited.has(key)) continue;
        const first = current.first ?? ([from, to] as const);
        if (atFestival(moved)) return first;
        visited.add(key);
        queue.push({ bells: moved, first });
      }
    }
  }
  return null;
}
