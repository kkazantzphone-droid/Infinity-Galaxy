// Two equal-area toy pools, measured from the same floor. The tube volume
// is negligible beside the pools. Water moves only from source to receiver.
export type Pools = {
  readonly source: number;
  readonly receiver: number;
  readonly inlet: number;
  readonly outlet: number;
  readonly primed: boolean;
};
export function prime(p: Pools): Pools {
  return { ...p, primed: p.inlet < p.source };
}
export function setInlet(p: Pools, inlet: number): Pools {
  return { ...p, inlet, primed: p.primed && inlet < p.source };
}
export function flow(p: Pools, seconds: number): Pools {
  if (!p.primed || !(seconds > 0) || !Number.isFinite(seconds)) return p;
  const head = p.source - Math.max(p.outlet, p.receiver);
  if (head <= 0 || p.inlet >= p.source) return p;
  // Stop at the outlet height, an exposed inlet or equal water levels.
  const moved = Math.min(
    Math.sqrt(head) * seconds,
    p.source - p.outlet,
    p.source - p.inlet,
    (p.source - p.receiver) / 2,
  );
  const source = p.source - moved;
  return {
    ...p,
    source,
    receiver: p.receiver + moved,
    primed: source > p.inlet,
  };
}
