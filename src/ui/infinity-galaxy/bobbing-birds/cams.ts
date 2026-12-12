export type Bird = 'hen' | 'woodpecker';
export type Wheel = 'head' | 'tail';
export interface Cam {
  shape: 'round' | 'oval';
  hole: number;
  phase: number;
}
export interface Toy {
  bird: Bird;
  head: Cam;
  tail: Cam;
  angle: number;
  dipped: boolean;
  rose: boolean;
  flourish: boolean;
}
export const turnStep = 45;
export const crankCentre = { x: 419, y: 258 };
export const footHalfWidth = 37;
export const wrap = (value: number) => ((value % 360) + 360) % 360;
const rad = Math.PI / 180;
export function newToy(bird: Bird): Toy {
  return {
    bird,
    head: { shape: 'round', hole: bird === 'hen' ? 1 : 2, phase: 0 },
    tail: { shape: 'round', hole: 1, phase: 0 },
    angle: 0,
    dipped: false,
    rose: false,
    flourish: false,
  };
}
export function geometry(cam: Cam, shaft: number) {
  const angle = wrap(shaft + cam.phase),
    c = Math.cos(angle * rad),
    s = Math.sin(angle * rad);
  const a = cam.shape === 'oval' ? 42 : 32,
    b = cam.shape === 'oval' ? 22 : 32;
  // A horizontal follower touches the upper supporting tangent of the rotated ellipse.
  const bias = cam.hole * 7.5,
    centreX = bias * c,
    centreY = bias * s;
  const radius = Math.hypot(a * s, b * c);
  const x = centreX - ((a * a - b * b) * s * c) / radius,
    y = centreY - radius;
  return { a, b, bias, angle, centreX, centreY, x, y, lift: -y - 32 };
}
function sample(t: Toy, angle: number): Toy {
  const head = geometry(t.head, angle),
    tail = geometry(t.tail, angle);
  const dipped = t.dipped || head.lift <= -10,
    rose = t.rose || (dipped && head.lift >= 6);
  return {
    ...t,
    angle: wrap(angle),
    dipped,
    rose,
    flourish: t.flourish || (head.lift <= -10 && tail.lift >= 7),
  };
}
export function turn(t: Toy, delta: number): Toy {
  if (!Number.isFinite(delta) || delta === 0) return t;
  const travel = Math.sign(delta) * Math.min(Math.abs(delta), 360);
  // Sample the swept arc as well as the final position when the crank moves quickly.
  const n = Math.ceil(Math.abs(travel) / 2);
  let next = t;
  for (let i = 1; i <= n; i++) next = sample(next, t.angle + (travel * i) / n);
  return { ...next, angle: wrap(t.angle + delta) };
}
export function adjust(t: Toy, which: Wheel, cfg: Partial<Cam>): Toy {
  const prior = t[which],
    cam = { ...prior, ...cfg };
  cam.hole = Math.max(0, Math.min(2, Math.round(cam.hole)));
  cam.phase = wrap(cam.phase);
  if (
    cam.shape === prior.shape &&
    cam.hole === prior.hole &&
    cam.phase === prior.phase
  )
    return t;
  return { ...t, [which]: cam, dipped: false, rose: false, flourish: false };
}
export const isReady = (t: Toy) =>
  t.dipped && t.rose && (t.bird === 'hen' || t.flourish);
export function relativeAngle(a: number, b: number) {
  return wrap(b - a + 180) - 180;
}
