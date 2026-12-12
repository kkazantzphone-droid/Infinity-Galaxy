import { useId } from 'react';
import {
  bands,
  centers,
  height,
  surface,
  type Coat,
  type Holder,
  type Pigment,
  type Point,
} from './wax';
const ink = {
  wave: ['#489e99', '#c4f0e2'],
  star: ['#d57865', '#ffedc5'],
  dot: ['#e8b966', '#92583f'],
} as const;
export function Motif({ pigment }: { pigment: Pigment }) {
  return pigment === 'wave' ? (
    <path
      d="M-6 2q3-6 6-2t6-2"
      stroke={ink.wave[1]}
      strokeWidth="2.1"
      fill="none"
      strokeLinecap="round"
    />
  ) : pigment === 'star' ? (
    <path
      d="m0-5 1.5 3.2 3.8.4-2.8 2.5.8 3.8L0 3l-3.3 1.9.8-3.8-2.8-2.5 3.8-.4Z"
      fill={ink.star[1]}
    />
  ) : (
    <>
      <circle cx="-2.7" cy="0" r="2.5" fill={ink.dot[1]} />
      <circle cx="3.1" cy="-3.3" r="1.5" fill={ink.dot[1]} />
    </>
  );
}
export function Goal({ holder }: { holder: Holder }) {
  return (
    <g>
      <path
        d={
          holder === 'moon'
            ? 'M-15 9q-10-10 0-19-3 10 5 15Z'
            : 'M-18 7q-4-14 11-15 3 12-11 15Z'
        }
        fill={holder === 'moon' ? '#f0ca82' : '#a9d8ae'}
        stroke="#6b6952"
        strokeWidth="1.65"
      />
      <path
        d={holder === 'moon' ? 'M-1-12h11v24H-1Z' : 'M0-12h9v12h4v12H-4V0h4Z'}
        fill="#97d3c4"
        stroke="#f8dfa3"
        strokeWidth="1.5"
      />
      <path
        d={holder === 'moon' ? 'M0 0h9v11H0Z' : 'M-3 2h15v9H-3Z'}
        fill="#d78a77"
      />
      <path
        d="M1-5q2-3 4 0t4-1"
        fill="none"
        stroke="#fff1d5"
        strokeWidth="1.4"
      />
      <circle cx="4.5" cy="7" r="1.8" fill="#ffeac1" />
    </g>
  );
}
export function Pot({
  pigment,
  front = false,
}: {
  pigment: Pigment;
  front?: boolean;
}) {
  const c = ink[pigment][0];
  return (
    <g
      data-candle-vessel={front ? undefined : pigment}
      transform={'translate(' + centers[pigment] + ' ' + surface + ')'}
    >
      {front ? (
        <>
          <path
            d="M-47 1H47l-7.5 77q-2 4-9 5h-61q-8-1-9-5Z"
            fill={c}
            opacity=".26"
          />
          <path
            d="M-48 0l8 79q1 7 11 8h58q10-1 11-8l8-79"
            fill="none"
            stroke="#6b5349"
            strokeWidth="5.4"
          />
          <path
            d="m-45 3 8 70m81-69-7 69"
            stroke="#ffe0a6"
            strokeWidth="2.1"
            opacity=".8"
          />
          <g transform="translate(-28 56)">
            <Motif pigment={pigment} />
          </g>
          <g transform="translate(27 56)">
            <Motif pigment={pigment} />
          </g>
        </>
      ) : (
        <>
          <path
            d="M-49 0q1-7 9-7h80q8 0 9 7l-9 79q-1 7-10 8h-60q-10-1-11-8Z"
            fill="#745f50"
            stroke="#564238"
            strokeWidth="3"
          />
          <path d="M-47 0H47l-8 77H-39Z" fill={c} />
          <line
            data-candle-wax-surface={pigment}
            x1="-47"
            x2="47"
            y1="0"
            y2="0"
            stroke="#fff0bd"
            strokeWidth="3"
          />
          <path
            d="M-35 7h15m30 0h15"
            stroke="#fff0bd"
            strokeWidth="1.7"
            opacity=".75"
          />
        </>
      )}
    </g>
  );
}
export function Candle({
  tip,
  coats,
  temporary,
  cool = 0,
  lit = false,
  holder,
  scale = 1,
}: {
  tip: Point;
  coats: readonly Coat[];
  temporary?: Coat | null;
  cool?: number;
  lit?: boolean;
  holder: Holder;
  scale?: number;
}) {
  const id = useId(),
    visible = bands(temporary ? [...coats, temporary] : coats);
  return (
    <g
      data-candle-tip=""
      transform={'translate(' + tip.x + ' ' + tip.y + ') scale(' + scale + ')'}
    >
      <defs>
        {(['wave', 'star', 'dot'] as const).map((pigment) => (
          <pattern
            key={pigment}
            id={id + pigment}
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <rect width="12" height="12" fill={ink[pigment][0]} />
            <g transform="translate(6 6) scale(.8)">
              <Motif pigment={pigment} />
            </g>
          </pattern>
        ))}
      </defs>
      <path
        d="M0-80q-2-9 0-14"
        stroke={lit ? '#e7cb85' : '#4e493c'}
        strokeWidth="3.8"
        fill="none"
        strokeLinecap="round"
      />
      {lit ? (
        <g data-candle-glow="" transform="translate(0 -96)">
          <circle r="13" fill="#ffe396" opacity=".26" />
          <path
            d="m0-10 2.8 6.7L10 0 3 2.5 0 10-2.7 3-10 0l7.2-3Z"
            fill="#fff1ae"
            stroke="#e4b46a"
            strokeWidth="1.2"
          />
        </g>
      ) : (
        <g data-candle-grip="" transform="translate(0 -100)">
          <rect
            x="-16"
            y="-6"
            width="32"
            height="12"
            rx="5"
            fill="#cfa77e"
            stroke="#654c3d"
            strokeWidth="2.6"
          />
          <path d="M-9-2H8" stroke="#f3d9ac" strokeWidth="2.1" />
        </g>
      )}
      {visible.map(({ lo, hi, radius: r, count, pigment }) => (
        <path
          key={lo}
          data-candle-band={pigment ?? 'plain'}
          data-lo={lo}
          data-hi={hi}
          data-radius={r}
          data-count={count}
          d={'M-' + r + ' ' + -hi + 'H' + r + 'V' + -lo + 'H-' + r + 'Z'}
          fill={pigment ? 'url(#' + id + pigment + ')' : '#f3dfb7'}
          stroke={pigment ? '#795e49' : '#947c61'}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
      ))}
      <path
        d={'M-6 ' + (-height + 3) + 'v8'}
        fill="none"
        stroke="#fff2d6"
        strokeWidth="2"
        opacity=".72"
      />
      {temporary && (
        <g data-candle-wet-shine="" opacity={1 - 0.75 * cool}>
          <path
            d={
              'M' +
              ((visible[0]?.radius ?? 10) - 3) +
              ' -3V-' +
              Math.max(3, temporary.depth - 3)
            }
            stroke="#fff3dc"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <path
            d="M3 0q6 9 1 11-5-1-4-5Z"
            fill={ink[temporary.pigment][0]}
            stroke="#fff0c7"
            strokeWidth="1.3"
          />
        </g>
      )}
      {lit && (
        <>
          <path
            data-candle-mount={holder}
            d={
              'M-' +
              ((visible[0]?.radius ?? 10) + 1) +
              ' 2h' +
              ((visible[0]?.radius ?? 10) + 1) * 2
            }
            stroke={holder === 'moon' ? '#e8be80' : '#90b99a'}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <g data-candle-badge={holder} transform="translate(0 11)">
            <circle r="8" fill="#655142" stroke="#dcba7b" strokeWidth="1.5" />
            <path
              d={
                holder === 'moon'
                  ? 'M3-6q-8 0-7 7 1 7 9 4-7-1-6-6 0-3 4-5Z'
                  : 'M-5 5q-5-10 10-12 3 12-10 12Z'
              }
              fill={holder === 'moon' ? '#ffde91' : '#aad4b0'}
            />
          </g>
        </>
      )}
    </g>
  );
}
export function Fan({
  tip,
  shift,
  cool,
}: {
  tip: Point;
  shift: number;
  cool: number;
}) {
  const right = tip.x < 405,
    dir = right ? 1 : -1;
  return (
    <g
      data-candle-fan=""
      data-candle-cool={cool}
      transform={
        'translate(' + (tip.x + dir * 80 + shift) + ' ' + (tip.y - 22) + ')'
      }
    >
      <g transform={'rotate(' + (dir * 20 + shift * 0.5) + ')'}>
        <path
          d="M0 1-29-31Q-20-52 0-54q21 2 30 23Z"
          fill="#ba95aa"
          stroke="#61556a"
          strokeWidth="2.7"
        />
        {[-22, -11, 0, 11, 22].map((x, i) => (
          <path
            key={x}
            d={'M0 0 ' + x + ' ' + (-34 - (2 - Math.abs(2 - i)) * 6)}
            stroke="#f5d6a4"
            strokeWidth="2"
          />
        ))}
      </g>
      <g data-candle-fan-grip="">
        <rect
          x="-6"
          y="-4"
          width="12"
          height="18"
          rx="4"
          fill="#ddb078"
          stroke="#604a41"
          strokeWidth="2.4"
        />
        <circle cy="-1" r="3" fill="#75513f" />
      </g>
    </g>
  );
}
export function Guide({ from, to }: { from: Point; to: Point }) {
  const degree = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
    len = Math.min(
      100,
      Math.max(30, Math.hypot(to.x - from.x, to.y - from.y) - 8),
    );
  const d = 'M9 0Q' + len * 0.54 + ' -9 ' + len + ' 0m-9-8 9 8-11 3';
  return (
    <g
      data-candle-cue=""
      transform={
        'translate(' + from.x + ' ' + from.y + ') rotate(' + degree + ')'
      }
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} stroke="#3a4547" strokeWidth="6.8" />
      <path d={d} stroke="#ffdf91" strokeWidth="3" />
    </g>
  );
}
export function DipGuide({ from, to }: { from: Point; to: Point }) {
  const across = Math.abs(from.x - to.x) > 8;
  const route = across
    ? 'M' +
      from.x +
      ' ' +
      from.y +
      'Q' +
      to.x +
      ' ' +
      from.y +
      ' ' +
      to.x +
      ' ' +
      (surface - 5) +
      'V' +
      to.y
    : 'M' + from.x + ' ' + from.y + 'L' + to.x + ' ' + to.y;
  const d = route + 'm-6-9 6 9 6-9';
  return (
    <g
      data-candle-cue="dip"
      data-candle-guide-x={to.x}
      data-candle-guide-y={to.y}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} stroke="#344349" strokeWidth="5.8" />
      <path d={d} stroke="#ffe0a2" strokeWidth="2.7" strokeDasharray="5 3" />
    </g>
  );
}
