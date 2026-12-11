export type Mould = 'round' | 'fort';
export type Shell = 'shell' | 'star';
export type Three = [number, number, number];
export type P = { x: number; y: number };
export type Note =
  | 'start'
  | 'sand'
  | 'full'
  | 'water'
  | 'spill'
  | 'pressed'
  | 'turn'
  | 'wet'
  | 'dry'
  | 'loose'
  | 'short'
  | 'stood'
  | 'shell'
  | 'mix'
  | 'next'
  | 'village';
export type Mix = { sand: number; water: number; packing: Three };
export type Tower = {
  mould: Mould;
  mix: Mix;
  heights: Three;
  retained: number;
  ornament: { kind: Shell; u: number; v: number } | null;
};
export type Beach = {
  phase: 'fill' | 'inverted' | 'cast' | 'village';
  mould: Mould;
  mix: Mix;
  cast: Tower | null;
  village: Tower[];
  chosen: Shell;
  looking: number;
  note: Note;
};
export const clip = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export function start(): Beach {
  return {
    phase: 'fill',
    mould: 'round',
    mix: { sand: 36, water: 0, packing: [0, 0, 0] },
    cast: null,
    village: [],
    chosen: 'shell',
    looking: 0,
    note: 'start',
  };
}
export const moisture = (m: Mix) => m.water / Math.max(1, m.sand);
export function bond(m: Mix) {
  const ratio = moisture(m);
  return clip(ratio < 0.105 ? ratio / 0.105 : (0.26 - ratio) / 0.155, 0, 1);
}
export function addSand(s: Beach, amount = 18): Beach {
  if (s.phase !== 'fill') return s;
  const before = s.mix.sand,
    sand = clip(before + Math.max(0, amount), 0, 90);
  if (sand === before) return { ...s, note: 'full' };
  const packing = s.mix.packing.map((p) => (p * before) / sand) as Three;
  return { ...s, mix: { ...s.mix, sand, packing }, note: 'sand' };
}
export function sprinkle(s: Beach, water = 3): Beach {
  if (s.phase !== 'fill') return s;
  return {
    ...s,
    mix: { ...s.mix, water: clip(s.mix.water + Math.max(0, water), 0, 24) },
    note: 'water',
  };
}
export function tipWater(s: Beach): Beach {
  if (s.phase !== 'fill') return s;
  return {
    ...s,
    mix: { ...s.mix, water: Math.max(0, s.mix.water - 3) },
    note: 'spill',
  };
}
export function tamp(s: Beach, u: number, depth: number): Beach {
  if (s.phase !== 'fill' || depth <= 0) return s;
  const strength = clip(depth / 48, 0, 1);
  const packing = s.mix.packing.map((p, i) => {
    const distance = Math.abs(u - (i + 0.5) / 3),
      pressure = strength * Math.max(0, 1 - distance / 0.57);
    return clip(p + pressure * (1 - p * 0.68), 0, 1);
  }) as Three;
  return { ...s, mix: { ...s.mix, packing }, note: 'pressed' };
}
export function handPats(s: Beach) {
  const min = Math.min(...s.mix.packing),
    cell = s.mix.packing.indexOf(min);
  return tamp(s, (cell + 0.5) / 3, 42);
}
export function turn(s: Beach): Beach {
  return s.phase === 'fill' ? { ...s, phase: 'inverted', note: 'turn' } : s;
}
export function raise(s: Beach): Beach {
  if (s.phase !== 'inverted') return s;
  const m = s.mix,
    b = bond(m),
    available = m.sand / 90;
  const heights = m.packing.map(
    (p) => available * (0.12 + 0.88 * b * (0.25 + 0.75 * p)),
  ) as Three;
  const retained = (heights[0] + heights[1] + heights[2]) / 3;
  const cast: Tower = {
    mould: s.mould,
    mix: m,
    heights,
    retained,
    ornament: null,
  };
  const note: Note = stable(cast)
    ? 'stood'
    : moisture(m) < 0.044
      ? 'dry'
      : moisture(m) > 0.205
        ? 'wet'
        : available < 0.53
          ? 'short'
          : 'loose';
  return {
    ...s,
    phase: 'cast',
    cast,
    note,
  };
}
export function stable(t: Tower) {
  return Math.min(...t.heights) >= 0.36 && t.mix.sand / 90 >= 0.53;
}
export function remix(s: Beach): Beach {
  return s.phase !== 'cast'
    ? s
    : {
        ...s,
        phase: 'fill',
        cast: null,
        mix: { ...s.mix, packing: [0, 0, 0] },
        note: 'mix',
      };
}
export function decorate(
  s: Beach,
  u: number,
  v: number,
  kind: Shell = s.chosen,
): Beach {
  if (
    s.phase !== 'cast' ||
    !s.cast ||
    !stable(s.cast) ||
    u < 0 ||
    u > 1 ||
    v < 0 ||
    v > 1
  )
    return s;
  return {
    ...s,
    chosen: kind,
    cast: { ...s.cast, ornament: { kind, u, v } },
    note: 'shell',
  };
}
export function keep(s: Beach): Beach {
  if (s.phase !== 'cast' || !s.cast || !stable(s.cast)) return s;
  const village = [...s.village, s.cast];
  if (village.length === 2)
    return { ...s, phase: 'village', village, looking: 1, note: 'village' };
  return {
    ...start(),
    village,
    mould: s.mould === 'round' ? 'fort' : 'round',
    chosen: 'star',
    note: 'next',
  };
}
