// The folded packet occupies the first thirty degrees clockwise from north.
// Unfolding alternately reflects it across each crease of a twelve-layer disk.
export type Cut = {
  readonly radius: number;
  readonly angle: number;
  readonly shape: 'diamond' | 'circle';
};
export type Paper = readonly Cut[];
export const blank: Paper = [];
export function punch(paper: Paper, cut: Cut): Paper {
  if (![30, 55, 80].includes(cut.radius) || ![0, 15, 30].includes(cut.angle))
    return paper;
  if (
    paper.some((hole) => hole.radius === cut.radius && hole.angle === cut.angle)
  )
    return paper;
  return [...paper, cut];
}
export function unfolded(paper: Paper): Cut[] {
  const openings: Cut[] = [];
  for (const cut of paper) {
    const angles = new Set<number>();
    for (let arm = 0; arm < 6; arm++) {
      angles.add(arm * 60 + cut.angle);
      angles.add((arm * 60 - cut.angle + 360) % 360);
    }
    for (const angle of angles) openings.push({ ...cut, angle });
  }
  return openings;
}
