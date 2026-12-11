import type { PointerEvent } from 'react';
import {
  contactFront,
  starting,
  position,
  type Run,
  type Setup,
  type Fair,
} from './roll';
import orchard from './orchard.webp';
import tent from './tent.webp';
import gold from './gold.webp';
import blue from './blue.webp';
import basket from './basket.webp';
import wheel from './wheel.webp';

type DragEvents = {
  onPointerDown: (e: PointerEvent<SVGGElement>) => void;
  onPointerMove: (e: PointerEvent<SVGGElement>) => void;
  onPointerUp: (e: PointerEvent<SVGGElement>) => void;
  onPointerCancel: (e: PointerEvent<SVGGElement>) => void;
  onLostPointerCapture: (e: PointerEvent<SVGGElement>) => void;
};
function coil(x: number, to: number, y: number, turns: number, height: number) {
  return Array.from(
    { length: turns * 2 + 1 },
    (_, i) =>
      (i ? 'L' : 'M') +
      (x + ((to - x) * i) / (turns * 2)).toFixed(2) +
      ' ' +
      (y + (i === 0 || i === turns * 2 ? 0 : i % 2 ? height : -height)),
  ).join(' ');
}
function Cart({
  x,
  angle,
  front,
  loaded,
}: {
  x: number;
  angle: number;
  front: boolean;
  loaded: boolean;
}) {
  return (
    <g
      transform={`translate(${x} 0)`}
      data-cart={front ? 'front' : 'back'}
      data-cart-x={x}
      data-wheel-angle={angle}
    >
      {loaded && (
        <image href={basket} x="-9.7" y="71.5" width="19.4" height="17" />
      )}
      <image
        href={front ? blue : gold}
        x="-13.3"
        y="81"
        width="26.6"
        height="13"
        preserveAspectRatio="xMidYMax meet"
      />
      {[-8, 8].map((axle) => (
        <g key={axle} transform={`rotate(${angle} ${axle} 94)`}>
          <image
            href={wheel}
            x={axle - 4.2}
            y="89.8"
            width="8.4"
            height="8.4"
          />
        </g>
      ))}
    </g>
  );
}
export function Track({
  fair,
  setup,
  run,
  fraction,
  close,
  drag,
}: {
  fair: Fair;
  setup: Setup;
  run: Run | null;
  fraction: number;
  close: boolean;
  drag?: DragEvents;
}) {
  const pose = run
    ? position(run, fraction)
    : {
        back: starting(setup.pull),
        front: contactFront,
        contact: false,
        backAngle: 0,
        frontAngle: 0,
      };
  const pairMid = (pose.front + pose.back) / 2,
    span = Math.max(77, pose.front - pose.back + 37);
  const left = Math.max(0, Math.min(235 - span, pairMid - span / 2));
  const camera = close
    ? `${left} ${91 - (span * (130 / 235)) / 2} ${span} ${(span * 130) / 235}`
    : '0 0 235 130';
  const rampEnd = run
    ? starting(run.pull) -
      13.5 +
      Math.min(1, fraction / 0.1) * (63 - starting(run.pull))
    : pose.back - 13.5;
  return (
    <svg
      className="bumper-track"
      viewBox={camera}
      aria-hidden="true"
      data-bumper-track=""
      data-bumper-close={close}
    >
      <image
        href={fair ? tent : orchard}
        x="0"
        y="0"
        width="235"
        height="130"
        preserveAspectRatio="xMidYMid slice"
      />
      {fair === 0 ? (
        <g data-bumper-bay="arch">
          <path
            d="M148 103V76q0-24 37-24t37 24v27"
            fill="none"
            stroke="#674b35"
            strokeWidth="2.8"
          />
          <path
            d="M148 101V76q0-22 37-22t37 22v25"
            fill="none"
            stroke="#628957"
            strokeWidth="1.55"
          />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <g
              key={i}
              transform={`translate(${148 + (74 * i) / 6} ${53 + 17 * (Math.abs(i - 3) / 3) ** 2})`}
            >
              <path
                d="M0-2.6q2-1 2.2 1.1 2.4.4 1 2.1-.6 2-2.5.7-1.6 1.4-2.4-.5-2.4-.2-1-2.2.4-1.8 2.7-1.2Z"
                fill={i % 2 ? '#f7b19b' : '#f8cb66'}
              />
              <circle r=".8" fill="#946236" />
            </g>
          ))}
        </g>
      ) : (
        <g data-bumper-bay="rug">
          <path
            d="M105 99h76l5 8h-86Z"
            fill="#ebaa8c"
            stroke="#733f38"
            strokeWidth=".7"
          />
          {[109, 120, 131, 142, 153, 164, 175].map((x) => (
            <path
              key={x}
              d={`M${x} 100l-1 6`}
              stroke="#fff1cd"
              strokeWidth="2.8"
            />
          ))}
          <path d="M104 103h79" stroke="#a44d53" strokeWidth="2" />
        </g>
      )}
      <path
        d="M4 100.6h227"
        stroke="#75553c"
        strokeWidth="3.3"
        strokeLinecap="round"
      />
      <path d="M4 98.6h227" stroke="#e5c27e" strokeWidth="1.1" />
      <rect
        x="7"
        y="82.8"
        width="4"
        height="15.7"
        rx=".8"
        fill="#8f693f"
        stroke="#493d2d"
        strokeWidth=".8"
      />
      <path
        d={coil(11, rampEnd, 89.3, 8, 2.4)}
        fill="none"
        stroke="#493e31"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d={coil(11, rampEnd, 89, 8, 2.2)}
        fill="none"
        stroke="#dbc37f"
        strokeWidth=".48"
      />
      <g
        data-bumper-grip=""
        {...drag}
        style={{ cursor: drag ? 'grab' : undefined, touchAction: 'none' }}
      >
        <Cart
          x={pose.back}
          angle={pose.backAngle}
          front={false}
          loaded={setup.backLoaded}
        />
        {drag && (
          <>
            <path
              d={`M${pose.back - 10} 82l-5-3v-4h5`}
              fill="none"
              stroke="#643d28"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <g
              data-bumper-pull-arrow=""
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d={`M${pose.back - 2} 70h-14m5-4-5 4 5 4`}
                stroke="#49352c"
                strokeWidth="3.9"
              />
              <path
                d={`M${pose.back - 2} 70h-14m5-4-5 4 5 4`}
                stroke="#ffe597"
                strokeWidth="1.9"
              />
            </g>
            <rect
              x={pose.back - 21}
              y="65"
              width="38"
              height="36"
              rx="3"
              fill="transparent"
            />
          </>
        )}
      </g>
      <Cart
        x={pose.front}
        angle={pose.frontAngle}
        front
        loaded={setup.frontLoaded}
      />
      {setup.gear === 'loop' ? (
        <g fill="none" stroke="#973a46" strokeWidth="1.1">
          <ellipse cx={pose.back + 12.9} cy="91" rx="2.3" ry="1.5" />
          <ellipse cx={pose.front - 12.9} cy="91.6" rx="2.3" ry="1.5" />
        </g>
      ) : (
        <g fill="none" stroke="#e2ac4d" strokeWidth="1.12">
          <path d={coil(pose.back + 10.4, pose.back + 13.5, 91, 2, 1.35)} />
          <path d={coil(pose.front - 13.5, pose.front - 10.4, 91, 2, 1.35)} />
        </g>
      )}
      {!drag && run && Math.abs(fraction - run.impact / run.stop) < 0.014 && (
        <path
          d={`M${pose.back + 13} 83l-2-3m4 2 .8-4m1.9 5 3-2`}
          stroke="#fff0ae"
          strokeWidth="1.3"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
