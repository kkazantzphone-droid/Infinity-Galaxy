import type { PointerEventHandler } from 'react';
import { geometry, ringX, benchY, parcels, type Sleeve } from './braid';
import { threads, weave, type Ribbon } from './weave';
import workshop from './workshop.webp';
import chart from './chart.webp';
import flowers from './flowers.webp';
type Control = 'ring' | 'parcel' | 'lift';
interface Props {
  s: Sleeve;
  label: string;
  names: Record<Control, string>;
  onStep: (c: Control) => void;
  onDown: (c: Control) => PointerEventHandler<SVGGElement>;
  onMove: PointerEventHandler<SVGGElement>;
  onUp: PointerEventHandler<SVGGElement>;
  onCancel: PointerEventHandler<SVGGElement>;
}
function Threads({
  ribbons,
  palette,
}: {
  ribbons: Ribbon[];
  palette: readonly [string, string, string, string];
}) {
  return (
    <>
      {ribbons.map((b, k) => (
        <g key={k} data-sleeve-strand={b.side} data-strand-index={b.index}>
          <path d={b.path} stroke="#614d42" strokeWidth="5.6" />
          <path
            d={b.path}
            stroke={palette[b.side === 1 ? 0 : 2]}
            strokeWidth="4.3"
          />
          <path
            d={b.path}
            stroke={palette[b.side === 1 ? 1 : 3]}
            strokeWidth="1.15"
            strokeDasharray="3 .7"
          />
        </g>
      ))}
    </>
  );
}
export function SleeveScene({
  s,
  label,
  names,
  onStep,
  onDown,
  onMove,
  onUp,
  onCancel,
}: Props) {
  const { length, radius, overlap } = geometry(s),
    { lines, joins } = weave(s),
    palette = threads[s.band];
  const end = ringX + length,
    cy = benchY - s.height,
    p = parcels[s.parcel],
    tip = ringX + s.depth,
    py = benchY - (s.carried ? s.height : 0);
  const left = tip - p.span;
  function gestures(c: Control) {
    return {
      'aria-label': names[c],
      role: 'button',
      tabIndex: 0,
      onPointerDown: onDown(c),
      onPointerMove: onMove,
      onPointerUp: onUp,
      onPointerCancel: onCancel,
      onLostPointerCapture: onCancel,
      onClick: (e: { detail: number }) => {
        if (e.detail === 0) onStep(c);
      },
      onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onStep(c);
        }
      },
    };
  }
  function ring(x: number, back: boolean) {
    const half = back ? -1 : 1;
    return (
      <g
        data-sleeve-hoop={back ? 'back' : 'front'}
        pointerEvents="none"
        fill="none"
        strokeLinecap="round"
      >
        <path
          d={
            'M' +
            x +
            ' ' +
            (cy - 45) +
            'a18 45 0 0 ' +
            (back ? '0' : '1') +
            ' 0 90'
          }
          stroke="#6b4c37"
          strokeWidth="9"
        />
        <path
          d={
            'M' +
            x +
            ' ' +
            (cy - 45) +
            'a18 45 0 0 ' +
            (back ? '0' : '1') +
            ' 0 90'
          }
          stroke={back ? '#bf854c' : '#d99b58'}
          strokeWidth="6"
        />
        <path
          d={
            'M' +
            (x + half) +
            ' ' +
            (cy - 44) +
            'a17 44 0 0 ' +
            (back ? '0' : '1') +
            ' 0 87'
          }
          stroke="#edc693"
          strokeWidth="1.3"
        />
        {[-1, 1].map((side) => (
          <path
            key={side}
            d={
              'M' +
              (x + half * 5) +
              ' ' +
              (cy + side * 42) +
              'q' +
              half * (45 - radius) * 0.33 +
              ' 0 ' +
              -half * 4 +
              ' ' +
              side * (radius - 42)
            }
            stroke="#86683c"
            strokeWidth="3.2"
          />
        ))}
        <path
          d={
            'M' +
            x +
            ' ' +
            (cy - radius) +
            'a' +
            0.37 * radius +
            ' ' +
            radius +
            ' 0 0 ' +
            (back ? '0' : '1') +
            ' 0 ' +
            2 * radius
          }
          stroke={palette[1]}
          strokeWidth="4.3"
        />
      </g>
    );
  }
  function field(front: boolean) {
    return (
      <g
        pointerEvents="none"
        transform={'translate(0 ' + cy + ')'}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity={front ? 1 : 0.66}
      >
        <Threads
          ribbons={lines.filter((a) => a.front === front)}
          palette={palette}
        />
        <Threads
          ribbons={joins.filter((a) => a.front === front)}
          palette={palette}
        />
      </g>
    );
  }
  return (
    <svg
      className="solveig-scene"
      data-sleeve-scene=""
      viewBox="0 50 565 263"
      aria-label={label}
    >
      <defs>
        <pattern
          id="solveig-mat"
          width="17"
          height="13"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-3)"
        >
          <rect width="17" height="13" fill="#ba7862" />
          <path
            d="M0 0h17M0 6h17M5 0v13m8-13v13"
            stroke="#f4c38e"
            strokeWidth="1.3"
          />
          <path d="M0 4h17m-15-4v13" stroke="#9e6757" strokeWidth="1" />
        </pattern>
      </defs>
      <image
        href={workshop}
        width="565"
        height="345"
        preserveAspectRatio="xMidYMid slice"
      />
      <path
        d="M28 247 430 231 509 261 78 295Z"
        fill="url(#solveig-mat)"
        stroke="#ae8065"
        strokeWidth="2"
      />
      <g fill="none" stroke="#e9b88c" strokeWidth="2">
        {Array.from({ length: 28 }, (_, i) => (
          <path
            key={i}
            d={'M' + (74 + i * 15) + ' ' + (295 - i * 1.14) + 'l-4 5'}
          />
        ))}
      </g>
      <ellipse
        cx={ringX + length / 2}
        cy="255"
        rx={length * 0.57}
        ry={Math.max(3, 10 - s.height * 0.08)}
        fill="#705b48"
        opacity={s.height ? 0.16 : 0.26}
      />
      {ring(ringX, true)}
      {ring(end, true)}
      {field(false)}
      <g
        data-sleeve-object={s.parcel}
        data-sleeve-object-tip={tip}
        data-sleeve-object-y={py}
      >
        <image
          href={s.parcel === 'chart' ? chart : flowers}
          x={left}
          y={py - p.radius}
          width={p.span}
          height={p.radius * 2}
          preserveAspectRatio="none"
          transform={
            s.parcel === 'flowers'
              ? 'translate(' + (left + tip) + ' 0) scale(-1 1)'
              : undefined
          }
        />
      </g>
      {field(true)}
      {ring(ringX, false)}
      {ring(end, false)}
      <g data-sleeve-parcel="" {...gestures('parcel')}>
        <rect
          data-sleeve-parcel-grip=""
          x={left - 14}
          y={py - 47}
          width={Math.max(94, Math.min(p.span + 14, ringX - left - 8))}
          height="94"
          rx="35"
          fill="transparent"
        />
      </g>
      <g data-sleeve-lift="" {...gestures('lift')}>
        <path
          d={'M' + (ringX - 7) + ' ' + (cy - 45) + 'q-4-20 8-20t6 21'}
          stroke="#7b583d"
          strokeWidth="6"
          fill="none"
        />
        <path
          d={'M' + (ringX - 6) + ' ' + (cy - 47) + 'q-1-16 7-16t5 16'}
          stroke="#f5c780"
          strokeWidth="2.4"
          fill="none"
        />
        <circle
          data-sleeve-lift-grip=""
          cx={ringX}
          cy={cy - 65}
          r="46"
          fill="transparent"
        />
      </g>
      <g data-sleeve-ring="" {...gestures('ring')}>
        <path
          d={'M' + end + ' ' + (cy - 45) + 'q12-19 27-9l-3 10q-13-3-19 6Z'}
          fill="#b88242"
          stroke="#69432b"
          strokeWidth="3"
        />
        <ellipse
          cx={end + 24}
          cy={cy - 54}
          rx="13"
          ry="12"
          fill="#d87955"
          stroke="#894b3b"
          strokeWidth="3"
        />
        <path
          d={'M' + (end + 17) + ' ' + (cy - 56) + 'q4-6 10-5'}
          fill="none"
          stroke="#ffd398"
          strokeWidth="2"
        />
        <circle
          data-sleeve-grip=""
          cx={end + 21}
          cy={cy - 51}
          r="47"
          fill="transparent"
        />
        <ellipse
          data-sleeve-end-hoop=""
          cx={end}
          cy={cy}
          rx="23"
          ry="45"
          fill="transparent"
        />
      </g>
      {s.mood === 'rest' && (
        <path
          d={'M' + (end + 7) + ' ' + (cy - 73) + 'q-23-8-43-3m8-7-10 7 11 5'}
          fill="none"
          stroke="#fff1b1"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}
      {s.mood === 'rim' && (
        <g data-sleeve-rim-cue="" fill="none" stroke="#e8aa5b" strokeWidth="3">
          <path
            d={
              'M' +
              (ringX - 27) +
              ' ' +
              (cy - radius - 3) +
              'l-6-4m9-3-2-7m0 ' +
              (2 * radius + 29) +
              ' 2-7'
            }
          />
        </g>
      )}
      {s.carried && (
        <g
          data-sleeve-lifted=""
          fill="#ffefb0"
          stroke="#9f7738"
          strokeWidth=".8"
        >
          <path
            d={
              'm' +
              (ringX + overlap / 2) +
              ' ' +
              (cy - 48) +
              ' 2-6 2 6 6 2-6 2-2 6-2-6-6-2Z'
            }
          />
        </g>
      )}
    </svg>
  );
}
