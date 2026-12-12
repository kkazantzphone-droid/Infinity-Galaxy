import type { PointerEvent } from 'react';
import {
  LEFT,
  RIGHT,
  TOP,
  cups,
  fabric,
  frame,
  shoot,
  surface,
  type Flight,
  type Setup,
  type Point,
} from './bounce';
import { flowers, frogs } from './art';
import meadow from './meadow.webp';
type Finger = (e: PointerEvent<SVGGElement>) => void;
export function Meadow({
  stage,
  setting,
  flight,
  time,
  label,
  grip,
  onDown,
  onMove,
  onUp,
  onCancel,
}: {
  stage: 0 | 1;
  setting: Setup;
  flight: Flight | null;
  time: number;
  label: string;
  grip: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
}) {
  const cup = cups[stage],
    p = flight
      ? frame(flight, time)
      : { x: setting.x, y: TOP + setting.depth, phase: 'press' },
    contact =
      p.phase === 'press' || p.phase === 'spring' ? p : { x: 270, y: TOP },
    trail = flight
      ? Array.from({ length: 34 }, (_, i) =>
          frame(flight, (flight.duration * i) / 33),
        ).filter((_, i) => (flight.duration * i) / 33 <= time + 0.000001)
      : [];
  const seat = Array.from({ length: 17 }, (_, i) => {
      const x = cup.x - cup.r + (2 * cup.r * i) / 16;
      return { x, y: surface(cup, x) };
    }),
    line = (points: Point[]) =>
      points.map((q, i) => (i ? 'L' : 'M') + q.x + ' ' + q.y).join(' ');
  const net = Array.from({ length: 41 }, (_, i) => {
    const x = LEFT + (i * (RIGHT - LEFT)) / 40;
    return { x, y: fabric(x, contact) };
  });
  const forecast = !flight && setting.depth >= 12 ? shoot(setting, cup) : null;
  return (
    <svg
      data-fenja-scene=""
      viewBox="0 -50 540 365"
      role="group"
      aria-label={label}
    >
      <title>{label}</title>
      <image
        href={meadow}
        x="0"
        y="-50"
        width="540"
        height="365"
        preserveAspectRatio="xMidYMid slice"
      />
      {[146, 392].map((x) => (
        <g key={x}>
          <path
            d={'M' + x + ' 197 l-14 77q4 8 12 3l18-80Z'}
            fill="#805733"
            stroke="#614432"
            strokeWidth="2"
          />
          <path
            d={'M' + (x + 10) + ' 196l16 77'}
            stroke="#a57d45"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path
        d="M143 270L397 200M399 271L148 199"
        fill="none"
        stroke="#a57d45"
        strokeWidth="6"
      />
      <path
        d={
          line(net) +
          ' ' +
          line(
            [...net].reverse().map((q) => ({ x: q.x, y: q.y + 12 })),
          ).replace('M', 'L') +
          'Z'
        }
        fill="#b48754"
        stroke="#644c38"
        strokeWidth="2"
      />
      {net.map(
        (q, i) =>
          i % 2 === 0 && (
            <path
              key={i}
              d={'M' + (q.x - 4) + ' ' + (q.y + 2) + 'l7 8m-7 0 7-8'}
              fill="none"
              stroke="#ead29d"
              strokeWidth="1.7"
            />
          ),
      )}
      <path
        data-fenja-cloth=""
        d={
          'M' +
          LEFT +
          ' ' +
          TOP +
          ' L' +
          contact.x +
          ' ' +
          contact.y +
          ' L' +
          RIGHT +
          ' ' +
          TOP
        }
        fill="none"
        stroke="#845447"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {[LEFT, RIGHT].map((x) => (
        <g key={x}>
          <ellipse
            cx={x}
            cy={TOP + 3}
            rx="13"
            ry="8"
            fill="#9e684c"
            stroke="#664633"
            strokeWidth="2"
          />
          <path
            d={'M' + (x - 8) + ' ' + (TOP - 2) + 'l8 9m-3-11 8 9'}
            stroke="#ecc784"
            strokeWidth="2"
          />
        </g>
      ))}
      <path
        d={
          'M' +
          cup.x +
          ' ' +
          (cup.y + 48) +
          'Q' +
          (cup.x - 24) +
          ' 232 ' +
          (cup.x + 8) +
          ' 291'
        }
        fill="none"
        stroke="#53804c"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <image
        data-fenja-flower=""
        href={flowers[stage]}
        x={cup.x - 63}
        y={cup.y - 52}
        width="126"
        height="108"
        preserveAspectRatio="xMidYMid meet"
      />
      <path
        data-fenja-seat=""
        d={line(seat)}
        fill="none"
        stroke={stage ? '#b16680' : '#96672d'}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d={line(seat)}
        fill="none"
        stroke="#fff1b8"
        strokeWidth="2"
        strokeDasharray="3 3"
      />
      {flight?.kind === 'cushion' && (
        <g>
          <ellipse cx={flight.land.x} cy="276" rx="39" ry="10" fill="#a88ea0" />
          <ellipse
            cx={flight.land.x}
            cy="270"
            rx="34"
            ry="7"
            fill="#ead0d8"
            stroke="#b4859b"
            strokeWidth="2"
          />
        </g>
      )}
      {trail.length > 1 && (
        <path
          data-fenja-path=""
          d={line(trail)}
          fill="none"
          stroke="#563f52"
          strokeWidth="4"
          opacity=".8"
          strokeDasharray="1 9"
          strokeLinecap="round"
        />
      )}
      {trail.length > 1 && (
        <path
          d={line(trail)}
          fill="none"
          stroke="#fff5c3"
          strokeWidth="2"
          strokeDasharray="1 9"
          strokeLinecap="round"
        />
      )}
      {forecast && (
        <g data-fenja-forecast="" pointerEvents="none">
          {[0.18, 0.34, 0.51, 0.7, 0.87, 1].map((fraction, i) => {
            const q = frame(
              forecast,
              forecast.kick + forecast.finish * fraction,
            );
            return (
              <circle
                key={i}
                cx={q.x}
                cy={q.y}
                r={i === 5 ? 4.3 : 2.2}
                stroke="#8c7847"
                fill={
                  i === 5 && forecast.kind === 'flower' ? '#ffcd57' : '#fff3bd'
                }
                opacity=".85"
              />
            );
          })}
        </g>
      )}
      <g
        data-fenja-frog=""
        data-foot-x={p.x}
        data-foot-y={p.y}
        data-fenja-phase={p.phase}
        transform={'translate(' + p.x + ' ' + p.y + ')'}
      >
        <g transform={'scale(' + (stage ? -1 : 1) + ' 1)'}>
          <image
            href={frogs[stage]}
            x="-35"
            y="-55"
            width="70"
            height="56"
            preserveAspectRatio="xMidYMax meet"
          />
        </g>
        {!flight && (
          <g
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onCancel}
            onLostPointerCapture={onCancel}
          >
            {setting.depth < 34 && (
              <g
                data-fenja-cue="pull"
                pointerEvents="none"
                transform={'scale(' + (stage ? -1 : 1) + ' 1)'}
              >
                <path
                  d="M23 -32Q13 -21 3 -8m1 -13L2 -7l13 -2"
                  stroke="#58402d"
                  strokeWidth="6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M23 -32Q13 -21 3 -8m1 -13L2 -7l13 -2"
                  stroke="#ffeab0"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
            <rect
              data-fenja-grip="frog"
              aria-label={grip}
              x="-48"
              y="-73"
              width="96"
              height="94"
              rx="16"
              fill="transparent"
            />
          </g>
        )}
      </g>
    </svg>
  );
}
