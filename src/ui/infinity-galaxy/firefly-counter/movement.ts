import type { WheelSize } from './wheels';

// A five-slot Geneva wheel indexes while the peg passes between the two
// tangencies. Number the remaining stops around the dwell portion of the turn.
const halfContact = 54;
const dwell = 360 - halfContact * 2;
const spacing = 59;
export const pinRadius = spacing * Math.sin(Math.PI / 5);
export const slotEnd = spacing * Math.cos(Math.PI / 5);
export const slotStart = spacing - pinRadius;
const rad = Math.PI / 180;

export function driveAngle(total: number, size: WheelSize) {
  const group = Math.floor(total / size);
  const phase = total - group * size;
  return (
    group * 360 +
    (phase < size - 1
      ? (phase * dwell) / (size - 1)
      : dwell + (phase - (size - 1)) * 2 * halfContact)
  );
}

export function driveCount(angle: number, size: WheelSize) {
  const group = Math.floor(angle / 360);
  const phase = angle - group * 360;
  return (
    group * size +
    (phase < dwell
      ? (phase * (size - 1)) / dwell
      : size - 1 + (phase - dwell) / (2 * halfContact))
  );
}

export function mechanism(angle: number) {
  const phase = (angle + halfContact) * rad;
  const pinX = 61 + pinRadius * Math.cos(phase);
  const pinY = 63 + pinRadius * Math.sin(phase);
  const group = Math.floor(angle / 360);
  const engaged = angle - group * 360 >= dwell;
  const bearing = Math.atan2(63 - pinY, 120 - pinX) / rad;
  const output = -72 * group + (engaged ? bearing - 36 : 0);
  return { pinX, pinY, output, engaged };
}
