export type Stage = 0 | 1;
export type Peg = 0 | 1 | 2 | 3;
export type Yarn = 'berry' | 'pool' | 'honey' | 'leaf';
export const pegs = [0, 1, 2, 3] as const;
export const colours: Yarn[] = ['berry', 'pool', 'honey', 'leaf'];
export const dye = {
  berry: '#bc4e78',
  pool: '#36899c',
  honey: '#dc9b3d',
  leaf: '#699043',
} as const;
export type Stitch = {
  id: number;
  peg: Peg;
  parent: number | null;
  yarn: Yarn;
};
export type Row = { yarn: Yarn; loops: Stitch[]; order: Peg[] };
export type Knit = {
  stage: Stage;
  live: Stitch[];
  rows: Row[];
  working: Row | null;
  bound: boolean;
};
export const rowGoal = (stage: Stage) => (stage ? 3 : 2);
export const create = (stage: Stage): Knit => ({
  stage,
  live: pegs.map((peg) => ({
    id: peg,
    peg,
    parent: null,
    yarn: stage ? 'honey' : 'pool',
  })),
  rows: [],
  working: null,
  bound: false,
});
export function wind(work: Knit, yarn: Yarn): Knit {
  if (work.working || work.bound || work.rows.length >= rowGoal(work.stage))
    return work;
  const round = work.rows.length + 1;
  return {
    ...work,
    working: {
      yarn,
      loops: work.live.map((old) => ({
        id: round * 4 + old.peg,
        peg: old.peg,
        parent: old.id,
        yarn,
      })),
      order: [],
    },
  };
}
export function lift(work: Knit, peg: Peg): Knit {
  const lay = work.working,
    newLoop = lay?.loops[peg];
  if (
    !lay ||
    !newLoop ||
    lay.order.includes(peg) ||
    newLoop.parent !== work.live[peg]?.id
  )
    return work;
  const live = work.live.map((stitch, i) => (i === peg ? newLoop : stitch)),
    order = [...lay.order, peg];
  if (order.length < 4) return { ...work, live, working: { ...lay, order } };
  return {
    ...work,
    live,
    working: null,
    rows: [...work.rows, { ...lay, order }],
  };
}
export function bind(work: Knit): Knit {
  if (work.bound || work.working || work.rows.length !== rowGoal(work.stage))
    return work;
  return { ...work, bound: true };
}
export const clip = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(v, hi));
export const pillars = [
  { x: 146, y: 144 },
  { x: 258, y: 116 },
  { x: 331, y: 159 },
  { x: 206, y: 192 },
] as const;
export function hookShape(peg: Peg, amount: number) {
  const p = pillars[peg],
    t = clip(amount, 0, 1);
  const y = p.y - 18 - 70 * t;
  const spread = 11 + 10 * Math.sin(t * Math.PI);
  return {
    x: p.x,
    y,
    tip: { x: p.x + spread, y },
    loop: `M${p.x - 11} ${p.y - 18}Q${p.x - spread - 6} ${y - 8} ${p.x} ${y - 7}Q${p.x + spread + 8} ${y - 7} ${p.x + spread} ${y}Q${p.x} ${y + 8} ${p.x - 11} ${p.y - 18}`,
  };
}
export const finishedRows = (w: Knit) => [
  create(w.stage).live,
  ...w.rows.map((r) => r.loops),
];
