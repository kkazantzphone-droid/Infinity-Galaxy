/** A uniform chain with equal-height supports. Coordinates are fractions of its arc length. */
export function hang(span: number, length: number) {
  if (
    !Number.isFinite(span) ||
    !Number.isFinite(length) ||
    span <= 0 ||
    length < span
  )
    throw new RangeError('Chain must reach both posts');
  if (length === span)
    return (fraction: number) => ({ x: span * fraction, y: 0 });
  // Solve sinh(u)/u = length/span, where u is the half span divided by the catenary parameter.
  const ratio = length / span;
  let lo = 0,
    hi = 1;
  while (Math.sinh(hi) / hi < ratio) hi *= 2;
  for (let i = 0; i < 52; i++) {
    const mid = (lo + hi) / 2;
    if (Math.sinh(mid) / mid < ratio) lo = mid;
    else hi = mid;
  }
  const a = span / (lo + hi);
  return (fraction: number) => {
    const s = (fraction - 0.5) * length;
    return {
      x: span / 2 + a * Math.asinh(s / a),
      y: Math.hypot(a, length / 2) - Math.hypot(a, s),
    };
  };
}
