export type Face = 0 | 1;
export type Piece = 0 | 1;
export type Cut = 'petal' | 'leaf' | 'wing';
export type Sectors = 6 | 8;
export type Point = { x: number; y: number };
export type Shard = Point & { cut: Cut; tilt: number };
export type Pattern = { sectors: Sectors; glass: [Shard, Shard] };
export type Kit = {
  face: Face;
  pattern: Pattern;
  active: Piece;
  kept: Pattern[];
  hint: 'start' | 'move' | 'gap' | 'joined' | 'collar' | 'turn';
};
export const pieces: Piece[] = [0, 1];
const shape = {
  petal: { aspect: 155 / 250, tip: 0.378 },
  leaf: { aspect: 139 / 250, tip: 0.429 },
  wing: { aspect: 147 / 250, tip: 0.344 },
};
export const clip = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const rad = (deg: number) => (Math.PI * deg) / 180;
export function dimensions(shard: Shard, i: Piece) {
  const w = i === 0 ? 30 : 20;
  return { w, h: w * shape[shard.cut].aspect };
}
export function rotate(p: Point, a: number): Point {
  return {
    x: Math.cos(a) * p.x - Math.sin(a) * p.y,
    y: Math.sin(a) * p.x + Math.cos(a) * p.y,
  };
}
export function sizeAngle(n: Sectors) {
  return (2 * Math.PI) / n;
}
export function reflect(p: Point, k: number, n: Sectors): Point {
  return rotate({ x: p.x, y: k % 2 ? -p.y : p.y }, k * sizeAngle(n));
}
export function unreflect(p: Point, k: number, n: Sectors): Point {
  const local = rotate(p, -k * sizeAngle(n));
  return { x: local.x, y: k % 2 ? -local.y : local.y };
}
export function tipOffset(shard: Shard, i: Piece) {
  const { w, h } = dimensions(shard, i);
  return rotate(
    { x: w * 0.492, y: h * (shape[shard.cut].tip - 0.5) },
    rad(shard.tilt),
  );
}
export function tip(shard: Shard, i: Piece) {
  const d = tipOffset(shard, i);
  return { x: shard.x + d.x, y: shard.y + d.y };
}
export function fit(shard: Shard, i: Piece, sectors: Sectors): Shard {
  const x = clip(shard.x, i ? 18 : 32, i ? 50 : 53),
    slope = Math.tan(sizeAngle(sectors) / 2);
  const t = tipOffset(shard, i),
    limit = (x + t.x) * slope;
  const lo = Math.max(-x * slope + 1, -limit - t.y),
    hi = Math.min(x * slope - 1, limit - t.y);
  return { ...shard, x, y: clip(shard.y, lo, hi) };
}
export function seam(p: Pattern) {
  const t = tip(p.glass[0], 0),
    half = sizeAngle(p.sectors) / 2;
  const side = t.y <= 0 ? -1 : 1,
    adjacent = side < 0 ? p.sectors - 1 : 1;
  const twin = reflect(t, adjacent, p.sectors);
  const normalDistance = t.x * Math.sin(half) - Math.abs(t.y) * Math.cos(half);
  return {
    tip: t,
    twin,
    side,
    gap: Math.max(0, 2 * normalDistance),
    joined: normalDistance <= 0.85,
  };
}
export function fresh(face: Face = 0, kept: Pattern[] = []): Kit {
  const sectors = face ? 8 : 6;
  return {
    face,
    active: 0,
    kept,
    hint: 'start',
    pattern: {
      sectors,
      glass: [
        fit(
          {
            x: 43,
            y: face ? -3 : 3,
            cut: face ? 'wing' : 'petal',
            tilt: face ? 56 : -58,
          },
          0,
          sectors,
        ),
        fit(
          { x: 23, y: face ? 4 : -4, cut: 'leaf', tilt: face ? -28 : 32 },
          1,
          sectors,
        ),
      ],
    },
  };
}
function update(s: Kit, i: Piece, shard: Shard): Kit {
  if (s.kept.length === 2) return s;
  const glass: [Shard, Shard] = [...s.pattern.glass];
  glass[i] = fit(shard, i, s.pattern.sectors);
  const pattern = { ...s.pattern, glass };
  return {
    ...s,
    active: i,
    pattern,
    hint: seam(pattern).joined ? 'joined' : 'move',
  };
}
export function move(s: Kit, i: Piece, p: Point): Kit {
  return update(s, i, { ...s.pattern.glass[i], x: p.x, y: p.y });
}
export function tilt(s: Kit, i: Piece, dir: number): Kit {
  const g = s.pattern.glass[i];
  const next = ((g.tilt + dir * 22.5 + 540) % 360) - 180;
  const result = update(s, i, { ...g, tilt: next });
  return { ...result, hint: seam(result.pattern).joined ? 'joined' : 'turn' };
}
export function collar(s: Kit): Kit {
  if (s.kept.length === 2) return s;
  const n = s.pattern.sectors === 6 ? 8 : 6;
  const glass: [Shard, Shard] = [
    fit(s.pattern.glass[0], 0, n),
    fit(s.pattern.glass[1], 1, n),
  ];
  const pattern: Pattern = { sectors: n, glass };
  return { ...s, pattern, hint: seam(pattern).joined ? 'joined' : 'collar' };
}
export function tint(s: Kit): Kit {
  const g = s.pattern.glass[1],
    order: Cut[] = ['leaf', 'wing', 'petal'];
  const cut = order[(order.indexOf(g.cut) + 1) % 3] ?? 'leaf';
  return update(s, 1, { ...g, cut });
}
export function hang(s: Kit): Kit {
  if (s.kept.length === 2) return s;
  if (!seam(s.pattern).joined) return { ...s, active: 0, hint: 'gap' };
  const snapshot: Pattern = {
    sectors: s.pattern.sectors,
    glass: [{ ...s.pattern.glass[0] }, { ...s.pattern.glass[1] }],
  };
  const kept = [...s.kept, snapshot];
  return s.face === 0 ? fresh(1, kept) : { ...s, kept };
}
