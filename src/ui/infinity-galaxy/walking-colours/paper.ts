export type Ink = 'berry' | 'leaf';
export type Dye = 'slow' | 'fast';
export type Spot = { x: number; h: number };
export type Strip = {
  ink: Ink;
  share: number;
  spot: Spot | null;
  bottom: number;
  front: number;
  washed: boolean;
};
export const water = 272,
  dry = 226,
  paperHeight = 166,
  paperX = 355,
  limit = 160,
  capillarity = 1500;
export const inks: Record<Ink, Record<Dye, { rf: number; paint: string }>> = {
  berry: {
    slow: { rf: 0.34, paint: '#51428e' },
    fast: { rf: 0.72, paint: '#ca346f' },
  },
  leaf: {
    slow: { rf: 0.29, paint: '#cc8122' },
    fast: { rf: 0.81, paint: '#187e7d' },
  },
};
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const blank = (ink: Ink): Strip => ({
  ink,
  share: 0.5,
  spot: null,
  bottom: dry,
  front: 0,
  washed: false,
});
export const depth = (s: Strip) => Math.max(0, s.bottom - water);
export const contact = (s: Strip) => s.bottom >= water;
export const editable = (s: Strip) => !s.washed && s.front === 0 && !contact(s);
export function blend(s: Strip, share: number): Strip {
  return editable(s) && Number.isFinite(share)
    ? { ...s, share: clamp(share, 0.2, 0.8) }
    : s;
}
export function stamp(s: Strip, p: Spot): Strip {
  if (
    !editable(s) ||
    !Number.isFinite(p.x) ||
    !Number.isFinite(p.h) ||
    Math.abs(p.x) > 37 ||
    p.h < 12 ||
    p.h > 110
  )
    return s;
  return { ...s, spot: { x: p.x, h: p.h } };
}
export function moveClip(s: Strip, y: number): Strip {
  if (!s.spot || !Number.isFinite(y)) return s;
  const bottom = clamp(y, 205, 329),
    immersed = Math.max(0, bottom - water);
  return {
    ...s,
    bottom,
    front: Math.max(s.front, immersed),
    washed: s.washed || immersed >= s.spot.h,
  };
}
export function advance(s: Strip, dt: number): Strip {
  if (
    !s.spot ||
    s.washed ||
    !contact(s) ||
    dt <= 0 ||
    !Number.isFinite(dt) ||
    s.front >= limit
  )
    return s;
  const d = depth(s),
    above = Math.max(0, s.front - d);
  return {
    ...s,
    front: Math.min(limit, d + Math.sqrt(above * above + capillarity * dt)),
  };
}
export const travel = (s: Strip) =>
  s.spot ? Math.max(0, s.front - s.spot.h) : 0;
export const enough = (s: Strip) => !s.washed && travel(s) >= 45;
export const canHang = (s: Strip) => enough(s) && !contact(s);
export function bands(s: Strip) {
  if (!s.spot || s.washed) return [];
  const spot = s.spot,
    dist = travel(s);
  return (['slow', 'fast'] as const).map((kind) => {
    const dye = inks[s.ink][kind],
      mass = kind === 'fast' ? s.share : 1 - s.share;
    // A growing wash spreads across the fibres. The ellipse area stays proportional to the deposited quantity.
    const stretch = 1 + Math.min(dist, 100) * 0.018,
      scale = Math.sqrt(mass),
      spread = Math.min(
        stretch,
        (45 - Math.abs(spot.x)) /
          (11.4 * Math.sqrt(Math.max(s.share, 1 - s.share))),
      ),
      rx = 11.4 * scale * spread,
      ry = (12.2 * scale * Math.sqrt(stretch)) / spread;
    return {
      kind,
      mass,
      rf: dye.rf,
      paint: dye.paint,
      x: spot.x,
      h: spot.h + dye.rf * dist,
      rx,
      ry,
    };
  });
}
export function mixInk(s: Strip) {
  const a = inks[s.ink].slow.paint,
    b = inks[s.ink].fast.paint;
  const channels = [1, 3, 5].map((i) =>
    Math.round(
      parseInt(a.slice(i, i + 2), 16) * (1 - s.share) +
        parseInt(b.slice(i, i + 2), 16) * s.share,
    ),
  );
  return 'rgb(' + channels.join(',') + ')';
}
