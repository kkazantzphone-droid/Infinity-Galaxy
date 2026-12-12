import { margins } from './margins';

export type Species = 'maple' | 'beech';
export type Wax = 'plum' | 'teal';
export type P = { x: number; y: number };
export type Tool = 'side' | 'tip';
type Zone = 'stem' | 'left' | 'right';
type Ridge = { a: P; b: P; zone: Zone; margin: boolean };
type Grain = { plum: number; teal: number };
export type Note =
  | 'place'
  | 'miss'
  | 'rub'
  | 'bare'
  | 'tip'
  | 'trail'
  | 'peek'
  | 'enough'
  | 'more'
  | 'second'
  | 'book';
export type Sheet = {
  leaf: Species;
  centre: P;
  marks: Grain[];
  flats: { d: string; end: P; wax: Wax; side: boolean }[];
};
export type Field = {
  phase: 'place' | 'rub' | 'book';
  sheet: Sheet;
  pages: Sheet[];
  wax: Wax;
  tool: Tool;
  lifted: boolean;
  strip: number;
  selected: number;
  note: Note;
};
const pt = (x: number, y: number): P => ({ x, y });
function carve(leaf: Species) {
  const ridges: Ridge[] = [];
  const vein = (zone: Zone, points: P[], margin = false) => {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      if (!a || !b) continue;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
      let from = a;
      for (let j = 1; j <= n; j++) {
        const t = j / n,
          to = pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
        ridges.push({ a: from, b: to, zone, margin });
        from = to;
      }
    }
  };
  if (leaf === 'maple') {
    const base = pt(92, 118);
    vein('stem', [pt(75, 166), base, pt(106, 73), pt(109, 40), pt(118, 5)]);
    const lobes: [Zone, P, P, P][] = [
      ['left', base, pt(54, 91), pt(20, 66)],
      ['left', base, pt(43, 117), pt(5, 94)],
      ['left', base, pt(58, 126), pt(33, 143)],
      ['left', pt(103, 77), pt(82, 52), pt(61, 21)],
      ['left', pt(109, 47), pt(102, 34), pt(96, 20)],
      ['right', base, pt(134, 94), pt(177, 50)],
      ['right', base, pt(144, 112), pt(195, 102)],
      ['right', base, pt(137, 123), pt(161, 142)],
      ['right', pt(105, 77), pt(133, 58), pt(150, 29)],
      ['right', pt(108, 50), pt(126, 37), pt(135, 22)],
    ];
    for (const [z, a, m, b] of lobes) {
      vein(z, [a, m, b]);
      const dx = b.x - m.x,
        dy = b.y - m.y;
      vein(z, [
        m,
        pt(m.x + dx * 0.49 - dy * 0.31, m.y + dy * 0.49 + dx * 0.31),
      ]);
      vein(z, [
        pt((a.x + m.x) / 2, (a.y + m.y) / 2),
        pt(m.x + dy * 0.3, m.y - dx * 0.3),
      ]);
    }
  } else {
    const path = [
      pt(3, 165),
      pt(25, 141),
      pt(52, 117),
      pt(78, 94),
      pt(105, 72),
      pt(133, 50),
      pt(159, 29),
      pt(193, 4),
    ];
    vein('stem', path);
    for (const [i, base] of path.slice(1, -1).entries()) {
      const wave = Math.sin(((i + 1) * Math.PI) / 7);
      const upper = pt(base.x + 4 * wave, base.y - 62 * wave),
        lower = pt(base.x + 58 * wave, base.y + 1 * wave);
      for (const [z, edge] of [
        ['left', upper],
        ['right', lower],
      ] as const) {
        const mid = pt(
          base.x + (edge.x - base.x) * 0.58 + 3,
          base.y + (edge.y - base.y) * 0.58 - 3,
        );
        vein(z, [base, mid, edge]);
        vein(z, [
          mid,
          pt(
            mid.x + (edge.x - mid.x) * 0.55 + 5,
            mid.y + (edge.y - mid.y) * 0.55 - 6,
          ),
        ]);
      }
    }
  }
  const outline = margins[leaf].map(([x, y]) => pt(x, y));
  const first = outline[0];
  if (first) vein('stem', [...outline, first], true);
  return ridges;
}
export const relief = { maple: carve('maple'), beech: carve('beech') };
export const paper = { left: 68, right: 514, top: 84, bottom: 350 };
export function onPaper(p: P) {
  return (
    p.x >= paper.left &&
    p.x <= paper.right &&
    p.y >= paper.top &&
    p.y <= paper.bottom
  );
}
export function newSheet(leaf: Species): Sheet {
  return {
    leaf,
    centre: pt(285, 216),
    marks: relief[leaf].map(() => ({ plum: 0, teal: 0 })),
    flats: [],
  };
}
export function start(): Field {
  return {
    phase: 'place',
    sheet: newSheet('maple'),
    pages: [],
    wax: 'plum',
    tool: 'side',
    lifted: false,
    strip: 0,
    selected: 0,
    note: 'place',
  };
}
export function tuck(s: Field, where: P): Field {
  if (s.phase !== 'place') return s;
  if (!onPaper(where)) return { ...s, note: 'miss' };
  const centre = pt(
    Math.max(paper.left + 101, Math.min(paper.right - 101, where.x)),
    Math.max(paper.top + 86, Math.min(paper.bottom - 86, where.y)),
  );
  return { ...s, phase: 'rub', sheet: { ...s.sheet, centre }, note: 'rub' };
}
function distance(p: P, a: P, b: P) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1),
    ),
  );
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
export function rubbed(s: Sheet) {
  const zones: Record<Zone, { hit: number; total: number }> = {
    stem: { hit: 0, total: 0 },
    left: { hit: 0, total: 0 },
    right: { hit: 0, total: 0 },
  };
  relief[s.leaf].forEach((r, i) => {
    if (r.margin) return;
    const m = s.marks[i];
    const z = zones[r.zone];
    z.total++;
    if (m && m.plum + m.teal >= 0.27) z.hit++;
  });
  return Object.values(zones).every(({ hit, total }) => hit / total >= 0.54);
}
export function sweep(s: Field, a: P, b: P): Field {
  if (s.phase !== 'rub' || s.lifted || !onPaper(a) || !onPaper(b)) return s;
  const width = s.tool === 'side' ? 22 : 3.1,
    strength = s.tool === 'side' ? 0.76 : 0.5;
  let contact = false;
  const marks = relief[s.sheet.leaf].map((r, i) => {
    const m = s.sheet.marks[i] ?? { plum: 0, teal: 0 },
      point = pt(
        s.sheet.centre.x - 100 + (r.a.x + r.b.x) / 2,
        s.sheet.centre.y - 85 + (r.a.y + r.b.y) / 2,
      );
    const reach = distance(point, a, b);
    if (reach >= width) return m;
    contact = true;
    const amount = strength * Math.sqrt(1 - reach / width);
    return { ...m, [s.wax]: Math.min(1, m[s.wax] + amount) };
  });
  const flats = s.sheet.flats.slice();
  const last = flats.at(-1),
    side = s.tool === 'side';
  const end = 'L' + b.x.toFixed(2) + ' ' + b.y.toFixed(2);
  if (
    last &&
    last.wax === s.wax &&
    last.side === side &&
    last.end.x === a.x &&
    last.end.y === a.y &&
    (a.x !== b.x || a.y !== b.y)
  ) {
    flats[flats.length - 1] = { ...last, d: last.d + end, end: b };
  } else {
    flats.push({
      d: 'M' + a.x.toFixed(2) + ' ' + a.y.toFixed(2) + end,
      end: b,
      wax: s.wax,
      side,
    });
  }
  const sheet = { ...s.sheet, marks, flats };
  return {
    ...s,
    sheet,
    note: rubbed(sheet)
      ? 'enough'
      : !contact
        ? 'bare'
        : s.tool === 'tip'
          ? 'tip'
          : 'trail',
  };
}
export function across(s: Field) {
  if (s.phase !== 'rub' || s.lifted) return s;
  const y = s.sheet.centre.y + ([-56, -22, 12, 46, 72][s.strip] ?? 0);
  return {
    ...sweep(s, pt(s.sheet.centre.x - 101, y), pt(s.sheet.centre.x + 101, y)),
    strip: (s.strip + 1) % 5,
  };
}
export function peek(s: Field): Field {
  if (s.phase !== 'rub') return s;
  return { ...s, lifted: !s.lifted, note: s.lifted ? 'rub' : 'peek' };
}
export function file(s: Field): Field {
  if (s.phase !== 'rub') return s;
  if (!rubbed(s.sheet)) return { ...s, note: 'more' };
  const pages = [...s.pages, s.sheet];
  if (pages.length === 2)
    return {
      ...s,
      pages,
      phase: 'book',
      lifted: false,
      selected: 1,
      note: 'book',
    };
  return {
    ...s,
    pages,
    phase: 'place',
    sheet: newSheet('beech'),
    lifted: false,
    strip: 0,
    note: 'second',
  };
}
export function pigment(m: Grain) {
  const p = m.plum,
    t = m.teal,
    total = p + t;
  if (!total) return 'none';
  const rgb = [
    Math.round((135 * p + 20 * t) / total),
    Math.round((46 * p + 111 * t) / total),
    Math.round((96 * p + 112 * t) / total),
  ];
  return 'rgb(' + rgb.join(',') + ')';
}
