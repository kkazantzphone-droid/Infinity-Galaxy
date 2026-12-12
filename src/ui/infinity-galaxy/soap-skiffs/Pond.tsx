import type { PointerEvent } from 'react';
import { hulls } from './hulls';
import { boats, piers } from './art';
import {
  targets,
  world,
  pollen,
  radius,
  type Stage,
  type Trip,
  type Pose,
  type P,
} from './water';
import water from './water.webp';
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
const grains = Array.from({ length: 116 }, (_, i) => ({
  x: 24 + ((i * 79.23) % 494),
  y: 24 + ((i * 47.53) % 278),
}));
const path = (rows: readonly P[]) =>
  rows.map((p, i) => (i ? 'L' : 'M') + p.x + ' ' + p.y).join(' ');
export function Pond({
  stage,
  trip,
  pose,
  tracks,
  tip,
  done,
  arrived,
  label,
  wand,
  onDown,
  onMove,
  onUp,
  onCancel,
}: {
  stage: Stage;
  trip: Trip;
  pose: Pose;
  tracks: readonly (readonly Pose[])[];
  tip: P;
  done: boolean;
  arrived: boolean;
  label: string;
  wand: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
}) {
  const hull = hulls[stage],
    dock = targets[stage],
    pier = { x: dock.x + 33, y: dock.y - 50 },
    bow = world(pose, [112 - hull.origin[0] - 4, 0]);
  return (
    <svg
      data-skiff-scene=""
      viewBox="0 0 540 325"
      role="group"
      aria-label={label}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <title>{label}</title>
      <image
        href={water}
        width="540"
        height="325"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect data-skiff-water="" width="540" height="325" fill="transparent" />
      <g pointerEvents="none">
        <ellipse
          cx={dock.x}
          cy={dock.y}
          rx="37"
          ry="25"
          fill="#dee2a5"
          fillOpacity=".15"
          stroke={arrived ? '#ffdc72' : '#f1e4b7'}
          strokeWidth={arrived ? 3 : 2}
          strokeDasharray={arrived ? undefined : '3 6'}
        />
        <image
          data-skiff-landing=""
          href={piers[stage]}
          x={pier.x - 31}
          y={pier.y - 33}
          width="62"
          height="66"
          preserveAspectRatio="xMidYMid meet"
        />
      </g>
      {trip.patches.map((f, i) => (
        <g
          key={i}
          data-skiff-patch={i}
          data-x={f.x}
          data-y={f.y}
          data-age={f.age}
          data-amount={f.amount}
          opacity={Math.max(0.15, 0.83 / (1 + f.age * 0.25))}
          pointerEvents="none"
        >
          <circle
            cx={f.x}
            cy={f.y}
            r={radius(f)}
            fill="#b9eed3"
            fillOpacity=".22"
            stroke="#bae7ca"
            strokeWidth="1.5"
          />
          <path
            d={'M' + (f.x - radius(f) * 0.7) + ' ' + (f.y + 2) + 'q4-6 10-5'}
            fill="none"
            stroke="#f4e3bf"
            strokeWidth="1.2"
          />
        </g>
      ))}
      <g pointerEvents="none">
        {grains.map((p, i) => {
          const a = pollen(p, trip.patches);
          return (
            <ellipse
              key={i}
              data-skiff-grain={i}
              cx={a.x}
              cy={a.y}
              rx={i % 4 ? 1.2 : 1.9}
              ry={i % 4 ? 0.8 : 1.2}
              fill="#f3d37e"
              opacity=".8"
            />
          );
        })}
      </g>
      {tracks.map((t, i) => (
        <path
          data-skiff-wake={i}
          key={i}
          d={path(t)}
          fill="none"
          stroke={stage ? '#b8ecfc' : '#f9d99d'}
          strokeWidth="2.2"
          strokeDasharray="2 5"
          strokeLinecap="round"
          pointerEvents="none"
        />
      ))}
      {arrived && (
        <path
          data-skiff-tied=""
          d={
            'M' +
            bow.x +
            ' ' +
            bow.y +
            'Q' +
            (pier.x + 22) +
            ' ' +
            (pier.y + 46) +
            ' ' +
            pier.x +
            ' ' +
            (pier.y + 19)
          }
          stroke="#f9dda1"
          strokeWidth="2.7"
          fill="none"
          pointerEvents="none"
        />
      )}
      <g
        data-skiff-boat=""
        data-x={pose.x}
        data-y={pose.y}
        data-angle={pose.a}
        transform={
          'translate(' +
          pose.x +
          ' ' +
          pose.y +
          ') rotate(' +
          (pose.a * 180) / Math.PI +
          ')'
        }
        pointerEvents="none"
      >
        <image
          data-skiff-painted=""
          href={boats[stage]}
          x={-hull.origin[0]}
          y={-hull.origin[1]}
          width="112"
          height={hull.height}
          preserveAspectRatio="none"
        />
      </g>
      {!done && (
        <g
          data-skiff-wand=""
          transform={`translate(${tip.x} ${tip.y}) rotate(${41 + (pose.a * 180) / Math.PI})`}
        >
          <path
            d="M-31-36 -3-3"
            stroke="#56392f"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M-31-36 -3-3"
            stroke="#d4ab72"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <ellipse
            cx="-1"
            cy="-1"
            rx="6"
            ry="8"
            transform="rotate(-36)"
            fill="#f8efd2"
            stroke="#c6a67d"
            strokeWidth="2"
          />
          <path
            data-skiff-cue=""
            d="M-30-28l8 9m-6-2 7 3-2-7"
            fill="none"
            stroke="#fff4b1"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle
            data-skiff-grip="wand"
            aria-label={wand}
            cx="-14"
            cy="-17"
            r="44"
            fill="transparent"
          />
        </g>
      )}
    </svg>
  );
}
