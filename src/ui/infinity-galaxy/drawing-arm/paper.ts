import type { Point } from './linkage';
type Ratio = 1.5 | 2;
export type Stroke = { ratio: Ratio; points: Point[] };
export type Paper = {
  tip: Point;
  ratio: Ratio;
  down: boolean;
  strokes: Stroke[];
};
export const fresh = (): Paper => ({
  tip: { x: 10, y: 0 },
  ratio: 2,
  down: false,
  strokes: [],
});
export function lower(p: Paper): Paper {
  if (p.down) return p;
  return {
    ...p,
    down: true,
    strokes: [...p.strokes, { ratio: p.ratio, points: [p.tip] }],
  };
}
export function move(p: Paper, x: number, y: number): Paper {
  const tip = {
    x: Math.min(17, Math.max(9, x)),
    y: Math.min(5, Math.max(-5, y)),
  };
  if (Math.hypot(tip.x - p.tip.x, tip.y - p.tip.y) < 0.06) return p;
  const last = p.strokes.at(-1);
  return {
    ...p,
    tip,
    strokes:
      p.down && last
        ? [
            ...p.strokes.slice(0, -1),
            { ...last, points: [...last.points, tip] },
          ]
        : p.strokes,
  };
}
export function stars(round: number) {
  return [
    { x: 10, y: 0 },
    { x: 13, y: round ? 3 : -3 },
    { x: 16, y: 0 },
  ];
}
export function inkNear(strokes: Stroke[], star: Point) {
  return strokes.some(({ points }) =>
    points.some((end, i) => {
      const start = points[Math.max(0, i - 1)] ?? end,
        dx = end.x - start.x,
        dy = end.y - start.y;
      const t = Math.max(
        0,
        Math.min(
          1,
          ((star.x - start.x) * dx + (star.y - start.y) * dy) /
            (dx * dx + dy * dy || 1),
        ),
      );
      return (
        Math.hypot(star.x - start.x - t * dx, star.y - start.y - t * dy) < 0.72
      );
    }),
  );
}
