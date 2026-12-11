export type Gear = 'spring' | 'loop';
export type Fair = 0 | 1;
export interface Setup {
  readonly gear: Gear;
  readonly backLoaded: boolean;
  readonly frontLoaded: boolean;
  readonly pull: number;
}
export interface Run extends Setup {
  readonly start: number;
  readonly speed: number;
  readonly impact: number;
  readonly backAfter: number;
  readonly frontAfter: number;
  readonly stop: number;
}
export interface Position {
  readonly back: number;
  readonly front: number;
  readonly contact: boolean;
  readonly backAngle: number;
  readonly frontAngle: number;
}
export const contactBack = 107,
  contactFront = 134,
  brake = 8,
  wheelRadius = 4.2;
export const clampPull = (p: number) =>
  Math.max(0, Math.min(10, Math.round(p * 10) / 10));
export const starting = (pull: number) => 63 - clampPull(pull) * 3.2;
export const initialSetup = (): Setup => ({
  gear: 'spring',
  backLoaded: false,
  frontLoaded: false,
  pull: 3,
});

/** Both carts roll freely up to contact. The felt stopping mat supplies the
 * same rolling deceleration to each mass after they meet. */
export function release(setup: Setup): Run | null {
  const pull = clampPull(setup.pull);
  if (pull === 0) return null;
  const a = setup.backLoaded ? 2 : 1,
    b = setup.frontLoaded ? 2 : 1;
  const speed = (3.4 * pull) / Math.sqrt(a),
    start = starting(pull);
  const joined = (a * speed) / (a + b);
  const backAfter =
    setup.gear === 'loop' ? joined : ((a - b) * speed) / (a + b);
  const frontAfter = setup.gear === 'loop' ? joined : (2 * a * speed) / (a + b);
  const impact = (contactBack - start) / speed;
  return {
    ...setup,
    pull,
    start,
    speed,
    impact,
    backAfter,
    frontAfter,
    stop: impact + Math.max(Math.abs(backAfter), frontAfter) / brake,
  };
}
function coast(v: number, seconds: number) {
  const t = Math.min(seconds, Math.abs(v) / brake);
  return v * t - (Math.sign(v) * brake * t * t) / 2;
}
export function position(run: Run, fraction: number): Position {
  const t = Math.max(0, Math.min(1, fraction)) * run.stop,
    after = Math.max(0, t - run.impact);
  const back =
    t < run.impact
      ? run.start + t * run.speed
      : contactBack + coast(run.backAfter, after);
  const front = contactFront + coast(run.frontAfter, after);
  return {
    back,
    front,
    contact: t >= run.impact,
    backAngle: (((back - run.start) / wheelRadius) * 180) / Math.PI,
    frontAngle: (((front - contactFront) / wheelRadius) * 180) / Math.PI,
  };
}
export function parked(run: Run, fair: Fair) {
  const { back, front } = position(run, 1);
  return fair === 0
    ? run.gear === 'spring' && front - 13.5 >= 148 && front + 13.5 <= 222
    : run.gear === 'loop' && back - 13.5 >= 105 && front + 13.5 <= 181;
}
