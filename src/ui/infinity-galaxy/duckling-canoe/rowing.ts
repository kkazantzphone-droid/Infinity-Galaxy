export type Point = { x: number; y: number };
export type Pose = Point & { angle: number; distance: number };
export type Paddle = 'left' | 'right' | 'both' | 'back';
export type Cove = 'willow' | 'lily';
export type Guest = { cove: Cove; at: number };
export type Trip = { wake: Pose[]; guests: Guest[]; bank: Point | null };
export const coves: Record<Cove, Point> = {
  willow: { x: 158, y: 132 },
  lily: { x: 449, y: 132 },
};
export const origin: Pose = { x: 300, y: 319, angle: 0, distance: 0 };
export const launch = (): Trip => ({
  wake: [{ ...origin }],
  guests: [],
  bank: null,
});
export const radians = (degrees: number) => (degrees * Math.PI) / 180;
const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function onWater(p: Point) {
  const rim = ((p.x - 302) / 277) ** 2 + ((p.y - 202) / 170) ** 2;
  const island = ((p.x - 296) / 63) ** 2 + ((p.y - 201) / 35) ** 2;
  return rim < 1 && island > 1;
}
const hull = [
  [0, -34],
  [-12, -5],
  [12, -5],
  [-10, 18],
  [10, 18],
  [0, 34],
] as const;
function bankContact(p: Pose) {
  const a = radians(p.angle);
  for (const [side, along] of hull) {
    const point = {
      x: p.x + side * Math.cos(a) + along * Math.sin(a),
      y: p.y + side * Math.sin(a) - along * Math.cos(a),
    };
    if (!onWater(point)) return point;
  }
  return null;
}
/** Integrate the two paddle impulses in the boat’s changing local frame. */
export function row(trip: Trip, paddle: Paddle, strength = 1): Trip {
  const pull = paddle === 'back' ? -strength : strength;
  return rowPair(
    trip,
    paddle === 'right' ? 0 : pull,
    paddle === 'left' ? 0 : pull,
  );
}
export function rowPair(trip: Trip, leftPull: number, rightPull: number): Trip {
  if (!Number.isFinite(leftPull) || !Number.isFinite(rightPull)) return trip;
  const left = Math.max(-1, Math.min(1, leftPull)),
    right = Math.max(-1, Math.min(1, rightPull));
  if (Math.max(Math.abs(left), Math.abs(right)) < 0.035) return trip;
  const turn = 45 * (left - right),
    travel = 24 * (left + right);
  let pose = trip.wake[trip.wake.length - 1] ?? origin;
  let bank: Point | null = null;
  const wake = trip.wake.slice(),
    guests = trip.guests.slice();
  const pieces = Math.ceil(Math.max(Math.abs(travel) / 3, Math.abs(turn) / 4));
  for (let n = 0; n < pieces; n++) {
    const angle = pose.angle + turn / pieces,
      midpoint = radians((pose.angle + angle) / 2);
    const step: Pose = {
      x: pose.x + (Math.sin(midpoint) * travel) / pieces,
      y: pose.y - (Math.cos(midpoint) * travel) / pieces,
      angle,
      distance: pose.distance + Math.abs(travel / pieces),
    };
    const hit = bankContact(step);
    if (!hit) {
      pose = step;
      wake.push(pose);
      for (const cove of ['willow', 'lily'] as const) {
        if (
          !guests.some((g) => g.cove === cove) &&
          near(pose, coves[cove]) <= 39
        )
          guests.push({ cove, at: wake.length - 1 });
      }
    } else {
      bank = hit;
      const pivot = { ...pose, angle };
      if (turn !== 0 && !bankContact(pivot)) {
        pose = pivot;
        wake.push(pose);
      } else break;
    }
  }
  return { wake, guests, bank };
}
/** Locate a swimmer by distance along the recorded curved wake. */
export function alongWake(wake: Pose[], distance: number) {
  let low = 0,
    high = wake.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if ((wake[mid] ?? origin).distance < distance) low = mid + 1;
    else high = mid;
  }
  const b = wake[low] ?? origin,
    a = wake[Math.max(0, low - 1)] ?? b;
  const t =
    b.distance > a.distance
      ? Math.max(
          0,
          Math.min(1, (distance - a.distance) / (b.distance - a.distance)),
        )
      : 0;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI,
  };
}
export function duckPose(
  trip: Trip,
  cove: Cove,
  index: number,
  parade = false,
) {
  const home = coves[cove],
    order = trip.guests.findIndex((g) => g.cove === cove),
    found = trip.guests[order];
  if (!found || (!parade && index < found.at)) return { ...home, angle: 0 };
  const boat = trip.wake[index] ?? origin,
    meet = trip.wake[found.at] ?? origin,
    gap = 43 + order * 31;
  if (parade) {
    // At the start the family assembles behind the canoe, then enters its wake.
    if (boat.distance < gap)
      return { x: origin.x - gap + boat.distance, y: origin.y, angle: 90 };
    return alongWake(trip.wake, boat.distance - gap);
  }
  const bridge = near(home, meet),
    travel = boat.distance - meet.distance + bridge - gap;
  if (travel <= 0) return { ...home, angle: 0 };
  if (travel < bridge) {
    const t = travel / bridge;
    return {
      x: home.x + (meet.x - home.x) * t,
      y: home.y + (meet.y - home.y) * t,
      angle: (Math.atan2(meet.x - home.x, home.y - meet.y) * 180) / Math.PI,
    };
  }
  return alongWake(trip.wake, boat.distance - gap);
}
export const wakePoints = (wake: Pose[], end = wake.length - 1) =>
  wake
    .slice(0, end + 1)
    .map((p) => p.x.toFixed(2) + ',' + p.y.toFixed(2))
    .join(' ');
