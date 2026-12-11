// The last pane is stored on the sill until the other five line up.
export const openSpace = 5;
export const complete = [0, 1, 2, 3, 4, openSpace] as const;
export const firstLayout = [3, 0, 2, openSpace, 1, 4] as const;
export function slide(
  layout: readonly number[],
  place: number,
): readonly number[] {
  const gap = layout.indexOf(openSpace);
  const distance =
    Math.abs((place % 3) - (gap % 3)) +
    Math.abs(Math.floor(place / 3) - Math.floor(gap / 3));
  const pane = layout[place];
  if (pane === undefined || distance !== 1) return layout;
  const next = [...layout];
  [next[gap], next[place]] = [pane, openSpace];
  return next;
}
// Each predecessor can undo one move to get a step closer to the picture.
function buildGuide() {
  const guide = new Map<string, number>();
  const queue: (readonly number[])[] = [complete];
  guide.set(complete.join(''), -1);
  for (const current of queue) {
    for (let place = 0; place < 6; place++) {
      const next = slide(current, place);
      const key = next.join('');
      if (!guide.has(key)) {
        guide.set(key, current.indexOf(openSpace));
        queue.push(next);
      }
    }
  }
  return guide;
}
export const guide = buildGuide();
