export type Pump = {
  jug: number;
  tube: readonly boolean[];
  vase: number;
  phase: number;
};
export function prime(): Pump {
  return { jug: 12, tube: [false, false, false], vase: 0, phase: 0 };
}
/** A roller advances by one pocket. Air pockets travel through the tube too. */
export function turn(p: Pump, direction: 1 | -1): Pump {
  const forward = direction === 1,
    supply = forward ? p.jug : p.vase;
  const pocket = supply > 0,
    delivered = Boolean(forward ? p.tube.at(-1) : p.tube[0]);
  return {
    jug: p.jug + (forward ? -Number(pocket) : Number(delivered)),
    vase: p.vase + (forward ? Number(delivered) : -Number(pocket)),
    tube: forward
      ? [pocket, ...p.tube.slice(0, -1)]
      : [...p.tube.slice(1), pocket],
    phase: (p.phase + direction + 3) % 3,
  };
}
