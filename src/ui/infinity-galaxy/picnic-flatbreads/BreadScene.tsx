import { useId, type PointerEvent } from 'react';
import {
  type Cutter,
  type PicnicBread,
  type Pin,
  type Shape,
  type Sheet,
} from './dough';
import { DoughView } from './DoughView';
import { outlinePath } from './cutters';
import { origin, scale, world } from './surface';
import kitchen from './kitchen.webp';
type Gesture = {
  onPointerDown: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerUp: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerMove: (e: PointerEvent<SVGSVGElement>) => void;
  onPointerCancel: (e: PointerEvent<SVGSVGElement>) => void;
  onLostPointerCapture: (e: PointerEvent<SVGSVGElement>) => void;
};
export function BreadScene({
  shape,
  sheet,
  pin,
  cut,
  mode,
  bread,
  nest,
  good,
  gesture,
  label,
}: {
  shape: Shape;
  sheet: Sheet;
  pin: Pin;
  cut: Cutter;
  mode: 'roll' | 'cut';
  bread: PicnicBread | undefined;
  nest: boolean;
  good: boolean;
  gesture: Gesture;
  label: string;
}) {
  const id = useId(),
    stamp = outlinePath(shape, cut);
  const degrees = pin.turns * 2 * Math.PI;
  return (
    <svg
      className="magda-board"
      viewBox="0 0 480 320"
      data-bread-board=""
      aria-label={label}
      {...gesture}
    >
      <defs>
        <mask
          id={id + 'hole'}
          maskUnits="userSpaceOnUse"
          x="-2"
          y="-2"
          width="36"
          height="22"
        >
          <rect x="-2" y="-2" width="36" height="22" fill="white" />
          <path data-bread-hole="" d={stamp} fill="black" />
        </mask>
        <linearGradient id={id + 'pin'} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#884c26" />
          <stop offset=".25" stopColor="#d38b43" />
          <stop offset=".48" stopColor="#f4be79" />
          <stop offset=".65" stopColor="#d69c5c" />
          <stop offset="1" stopColor="#8c512c" />
        </linearGradient>
        <pattern
          id={id + 'cloth'}
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <rect width="12" height="12" fill="#fdedc5" />
          <path
            d="M0 3h12M3 0v12"
            stroke="#be6063"
            opacity=".8"
            strokeWidth="2.5"
          />
        </pattern>
      </defs>
      <image href={kitchen} width="480" height="320" />
      <g
        transform={
          'translate(' + origin.x + ' ' + origin.y + ') scale(' + scale + ')'
        }
        data-bread-sheet=""
      >
        <g mask={bread ? 'url(#' + id + 'hole)' : undefined}>
          <DoughView shape={shape} sheet={bread?.sheet ?? sheet} />
        </g>
        {bread && (
          <path d={stamp} stroke="#a56c3b" fill="none" strokeWidth=".13" />
        )}
        {!bread && mode === 'cut' && (
          <g data-bread-cutter="">
            <path
              d={stamp}
              fill={good ? '#a4ddb333' : '#df966a22'}
              stroke="#4d4743"
              strokeWidth=".5"
            />
            <path
              d={stamp}
              fill="none"
              stroke={good ? '#def6db' : '#fff0c7'}
              strokeWidth=".26"
            />
            <path
              d={'M' + (cut.x - 0.5) + ' ' + (cut.y + 0.5) + 'q1-2.6 2 0'}
              stroke="#794d33"
              fill="none"
              strokeWidth=".32"
            />
          </g>
        )}
        {bread && nest && (
          <g data-bread-lifted="nested">
            <DoughView
              shape={shape}
              sheet={bread.sheet}
              cut={bread.cut}
              only={bread.pieces}
            />
          </g>
        )}
      </g>
      {!bread && mode === 'roll' && (
        <g
          data-bread-roller=""
          transform={
            world(pin.x, pin.y) + ' rotate(' + (pin.axis === 'x' ? 90 : 0) + ')'
          }
        >
          <rect
            x="-73"
            y="-6"
            width="146"
            height="12"
            rx="6"
            fill="#a96c3e"
            stroke="#663e23"
            strokeWidth="2"
          />
          <rect
            x="-45"
            y="-16"
            width="90"
            height="32"
            rx="10"
            fill={'url(#' + id + 'pin)'}
            stroke="#87502a"
            strokeWidth="2"
          />
          {[-3, -1, 1, 3].map((n) => (
            <path
              key={n}
              d={'M-38 ' + 10 * Math.sin(degrees + n) + 'q20 -2 38 1t38 -1'}
              stroke="#9e612d"
              opacity={0.15 + 0.35 * (0.5 + 0.5 * Math.cos(degrees + n))}
              fill="none"
              strokeWidth="1.5"
            />
          ))}
          <g fill="#e1a961" stroke="#70401f" strokeWidth="2">
            <rect x="-77" y="-8" width="23" height="16" rx="8" />
            <rect x="54" y="-8" width="23" height="16" rx="8" />
          </g>
          <path
            d="m-4-22 4-5 4 5m-8 44 4 5 4-5"
            stroke="#68412a"
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
          />
          <rect
            x="-78"
            y="-22"
            width="156"
            height="44"
            fill="transparent"
            data-bread-grip=""
          />
        </g>
      )}
      {bread && !nest && (
        <g data-bread-lifted="picnic">
          <rect
            x="310"
            y="106"
            width="142"
            height="145"
            rx="13"
            fill={'url(#' + id + 'cloth)'}
            stroke="#e1b688"
            strokeWidth="3"
            transform="rotate(5 380 175)"
          />
          <g
            transform={
              'translate(378 180) scale(18) translate(' +
              (-bread.cut.x - 0.5) +
              ' ' +
              (-bread.cut.y - 0.5) +
              ')'
            }
          >
            <DoughView
              shape={shape}
              sheet={bread.sheet}
              cut={bread.cut}
              only={bread.pieces}
            />
          </g>
        </g>
      )}
    </svg>
  );
}
