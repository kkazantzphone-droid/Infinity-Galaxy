export type Stage = 0 | 1;
export type Pin = 'a' | 'b' | 'sun' | 'moon' | 'leaf' | 'shell' | 'hook';
export type Colour = 'berry' | 'sky' | 'honey';
export type P = { x: number; y: number };
export type Edge = [Pin, Pin];
export const pins: Pin[] = ['a', 'b', 'sun', 'moon', 'leaf', 'shell', 'hook'];
export const targets = ['sun', 'moon', 'leaf', 'shell'] as const;
export const dye = {
  berry: '#bc4773',
  sky: '#287f91',
  honey: '#c68723',
} as const;
const kite: Record<Pin, P> = {
  a: { x: 105, y: 152 },
  b: { x: 414, y: 152 },
  sun: { x: 188, y: 55 },
  moon: { x: 291, y: 58 },
  leaf: { x: 195, y: 246 },
  shell: { x: 297, y: 249 },
  hook: { x: 250, y: 140 },
};
const flag: Record<Pin, P> = {
  a: { x: 121, y: 72 },
  b: { x: 121, y: 245 },
  sun: { x: 314, y: 63 },
  moon: { x: 409, y: 83 },
  leaf: { x: 315, y: 249 },
  shell: { x: 409, y: 228 },
  hook: { x: 230, y: 153 },
};
export const sites = (s: Stage) => (s ? flag : kite);
export type Band = {
  stage: Stage;
  colour: Colour;
  corners: Pin[];
  latched: boolean;
  armed: boolean;
};
export const fresh = (stage: Stage): Band => ({
  stage,
  colour: stage ? 'sky' : 'berry',
  corners: ['a', 'b'],
  latched: false,
  armed: false,
});
export const cross = (a: P, b: P, c: P) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
function hull(s: Stage, list: Pin[]) {
  const pts = sites(s),
    sorted = [...new Set(list)].sort(
      (a, b) => pts[a].x - pts[b].x || pts[a].y - pts[b].y,
    );
  function half(seq: Pin[]) {
    const out: Pin[] = [];
    for (const c of seq) {
      while (out.length >= 2) {
        const a = out.at(-2),
          b = out.at(-1);
        if (!a || !b || cross(pts[a], pts[b], pts[c]) > 0) break;
        out.pop();
      }
      out.push(c);
    }
    return out.slice(0, -1);
  }
  return [...half(sorted), ...half([...sorted].reverse())];
}
export const isTop = (p: Pin) => p === 'sun' || p === 'moon';
export const isBottom = (p: Pin) => p === 'leaf' || p === 'shell';
export function corners(w: Band): Pin[] {
  if (!w.latched) return w.corners;
  const i = w.corners.findIndex(
    (p, j) =>
      isTop(p) && isBottom(w.corners[(j + 1) % w.corners.length] ?? 'a'),
  );
  return i < 0
    ? w.corners
    : [...w.corners.slice(0, i + 1), 'hook', ...w.corners.slice(i + 1)];
}
export function edges(w: Band): Edge[] {
  const seq = corners(w);
  return seq.map((p, i) => [p, seq[(i + 1) % seq.length] ?? 'a']);
}
export const perimeter = (w: Band) =>
  edges(w).reduce((sum, [a, b]) => {
    const p = sites(w.stage);
    return sum + Math.hypot(p[a].x - p[b].x, p[a].y - p[b].y);
  }, 0);
export const ready = (w: Band) =>
  w.corners.some(isTop) && w.corners.some(isBottom) && (!w.stage || w.latched);
export function suggest(w: Band, pin: Pin): Edge {
  const pts = sites(w.stage),
    list = edges(w);
  if (pin === 'hook' && w.stage) {
    const right = list.find(([a, b]) => isTop(a) && isBottom(b));
    if (right) return right;
  }
  const score = ([a, b]: Edge) =>
    cross(pts[a], pts[b], pts[pin]) /
    Math.max(1, Math.hypot(pts[b].x - pts[a].x, pts[b].y - pts[a].y));
  return [...list].sort((a, b) => score(a) - score(b))[0] ?? ['a', 'b'];
}
export function catchBand(w: Band, edge: Edge, pin: Pin): Band {
  const pts = sites(w.stage);
  if (
    !edges(w).some(([a, b]) => a === edge[0] && b === edge[1]) ||
    w.latched ||
    pin === 'a' ||
    pin === 'b'
  )
    return w;
  if (pin === 'hook') {
    return w.stage && w.armed && isTop(edge[0]) && isBottom(edge[1])
      ? { ...w, latched: true }
      : w;
  }
  if (
    w.corners.includes(pin) ||
    cross(pts[edge[0]], pts[edge[1]], pts[pin]) >= 0
  )
    return w;
  const next = hull(w.stage, [...w.corners, pin]);
  return next.includes(pin) ? { ...w, corners: next } : w;
}
export function latch(w: Band): Band {
  return w.stage ? { ...w, latched: false, armed: !w.armed } : w;
}
export function strand(w: Band, [a, b]: Edge): [P, P] {
  const pts = sites(w.stage),
    dx = pts[b].x - pts[a].x,
    dy = pts[b].y - pts[a].y,
    len = Math.hypot(dx, dy);
  const shifted = (key: Pin) =>
    key === 'hook'
      ? pts[key]
      : { x: pts[key].x + (9 * dy) / len, y: pts[key].y - (9 * dx) / len };
  return [shifted(a), shifted(b)];
}
export function nearestFibre(w: Band, edge: Edge, p: P): P {
  const [a, b] = strand(w, edge),
    dx = b.x - a.x,
    dy = b.y - a.y;
  const f = Math.max(
    0,
    Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)),
  );
  return { x: a.x + f * dx, y: a.y + f * dy };
}
export function midpoint(w: Band, [a, b]: Edge) {
  const pts = sites(w.stage),
    dx = pts[b].x - pts[a].x,
    dy = pts[b].y - pts[a].y,
    len = Math.hypot(dx, dy),
    off = w.corners.length === 2 ? 9 : 0;
  return {
    x: (pts[a].x + pts[b].x) / 2 + (off * dy) / len,
    y: (pts[a].y + pts[b].y) / 2 - (off * dx) / len,
  };
}
