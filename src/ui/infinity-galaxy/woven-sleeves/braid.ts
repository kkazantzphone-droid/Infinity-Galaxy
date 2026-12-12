export type Parcel = 'chart' | 'flowers';
export type Band = 'berry' | 'sea' | 'honey';
export type Mood =
  | 'rest'
  | 'wide'
  | 'rim'
  | 'inside'
  | 'tight'
  | 'loose'
  | 'slip'
  | 'carried'
  | 'down';
export interface Sleeve {
  parcel: Parcel;
  requested: number;
  depth: number;
  height: number;
  carried: boolean;
  band: Band;
  mood: Mood;
}
export const fibre = 236,
  turns = 0.85,
  minLength = 98,
  maxLength = 228,
  maxDepth = 136,
  ringX = 247,
  benchY = 215;
const winding = 2 * Math.PI * turns;
export const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
export const parcels = {
  chart: { radius: 20, span: 174, mass: 0.65, tipRatio: 0.89, taper: 9 },
  flowers: { radius: 29, span: 185, mass: 0.94, tipRatio: 0.27, taper: 77 },
};
export function fresh(parcel: Parcel): Sleeve {
  return {
    parcel,
    requested: 224,
    depth: -14,
    height: 0,
    carried: false,
    band: parcel === 'chart' ? 'sea' : 'berry',
    mood: 'rest',
  };
}
export const freeRadius = (length: number) =>
  Math.sqrt(Math.max(0, fibre * fibre - length * length)) / winding;
export function objectRadius(parcel: Parcel, depth: number) {
  if (depth <= 0) return 0;
  const { radius, tipRatio, taper } = parcels[parcel];
  return radius * (tipRatio + (1 - tipRatio) * clamp(depth / taper, 0, 1));
}
export function strandAt(
  length: number,
  radius: number,
  index: number,
  side: -1 | 1,
  u: number,
) {
  const theta = (index * Math.PI) / 3 + side * u * winding;
  return {
    x: ringX + u * length + 0.37 * radius * Math.cos(theta),
    y: radius * Math.sin(theta),
    front: Math.cos(theta),
  };
}
export function geometry(s: Sleeve) {
  const parcelRadius = objectRadius(s.parcel, s.depth);
  const maxWithParcel = Math.sqrt(
    Math.max(0, fibre * fibre - (winding * parcelRadius) ** 2),
  );
  const length = Math.min(s.requested, maxWithParcel),
    radius = freeRadius(length),
    overlap = Math.max(0, Math.min(s.depth, length));
  const interference = Math.max(0, s.requested - length);
  const pressure =
    interference > 0
      ? (interference / 16) * ((winding * radius) / length) ** 2
      : 0;
  const grip = ((pressure * overlap) / (2 * radius)) * 0.92;
  return {
    length,
    radius,
    overlap,
    interference,
    pressure,
    grip,
    parcelRadius,
  };
}
export function bend(s: Sleeve, requested: number): Sleeve {
  const next = { ...s, requested: clamp(requested, minLength, maxLength) };
  const g = geometry(next);
  if (s.carried && g.grip < parcels[s.parcel].mass)
    return { ...next, carried: false, depth: -14, mood: 'slip' };
  return {
    ...next,
    mood: g.pressure > 0 ? 'tight' : requested < s.requested ? 'wide' : 'loose',
  };
}
export function insert(s: Sleeve, delta: number): Sleeve {
  if (s.height > 0 || s.carried) return s;
  const target = clamp(s.depth + delta, -30, maxDepth);
  if (target === s.depth) return s;
  if (geometry(s).pressure > 0.012) return { ...s, mood: 'tight' };
  const opening = freeRadius(s.requested);
  if (delta > 0 && objectRadius(s.parcel, target) > opening) {
    // The tip can still enter until its local cross section exactly fits the throat.
    const { radius, tipRatio, taper } = parcels[s.parcel];
    const contact =
      taper * clamp((opening / radius - tipRatio) / (1 - tipRatio), 0, 1);
    return { ...s, depth: contact, mood: 'rim' };
  }
  return { ...s, depth: target, mood: delta > 0 ? 'inside' : 'loose' };
}
export function raise(s: Sleeve, height: number): Sleeve {
  const y = clamp(height, 0, 67);
  // A return stroke can finish a fraction of a rendered pixel above the mat.
  if (y <= 0.25) return { ...s, height: 0, carried: false, mood: 'down' };
  if (s.carried) return { ...s, height: y };
  const g = geometry(s);
  if (g.grip >= parcels[s.parcel].mass)
    return { ...s, height: y, carried: true, mood: 'carried' };
  return { ...s, height: y, depth: -14, carried: false, mood: 'slip' };
}
export const delivered = (s: Sleeve) => s.carried && s.height >= 45;
