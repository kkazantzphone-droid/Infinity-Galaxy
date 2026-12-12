import type { PointerEvent } from 'react';
import {
  baseX,
  corners,
  diagonal,
  end,
  sizes,
  width,
  type Point,
  type Side,
  type Stall,
} from './frame';
import { wares, cloths } from './art';
import square from './square.webp';
export type Tool = 'joint' | 'tip' | 'peg' | 'roll' | 'basket' | 'rack';
type Finger = (e: PointerEvent<SVGGElement>) => void;
const line = (a: Point, b: Point) =>
  'M' + a.x + ' ' + a.y + 'L' + b.x + ' ' + b.y;
function Timber({
  a,
  b,
  wood,
  kind,
}: {
  a: Point;
  b: Point;
  wood: string;
  kind: string;
}) {
  const d = line(a, b);
  return (
    <g data-stall-rail={kind}>
      <path d={d} stroke="#5d4334" strokeWidth="12" strokeLinecap="round" />
      <path d={d} stroke={wood} strokeWidth="8" strokeLinecap="round" />
      <path
        d={d}
        transform="translate(0 -1.3)"
        stroke="#d4ae7c"
        opacity=".8"
        strokeWidth="1.3"
        strokeDasharray="18 8 6 13"
      />
    </g>
  );
}
export function Market({
  s,
  stage,
  done,
  miss,
  label,
  down,
  move,
  up,
  cancel,
}: {
  s: Stall;
  stage: Side;
  done: boolean;
  miss: boolean;
  label: string;
  down: (k: Tool) => (e: PointerEvent<SVGGElement>) => void;
  move: Finger;
  up: Finger;
  cancel: Finger;
}) {
  const c = corners(s.theta),
    d = diagonal(s),
    tip = end(s),
    handle = s.side ? c.topRight : c.topLeft,
    roll = { x: c.topLeft.x + width * 0.48, y: c.topLeft.y - 11 },
    fruit = {
      x: c.topLeft.x + width * 0.72,
      y: c.topLeft.y + 52 + 3 * s.loads,
    },
    hook = d.a;
  function grip(k: Tool, p: Point, r = 39) {
    return (
      <g
        onPointerDown={down(k)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <circle
          data-stall-grip={k}
          cx={p.x}
          cy={p.y}
          r={r}
          fill="transparent"
        />
      </g>
    );
  }
  return (
    <svg
      data-stall-scene=""
      viewBox="0 0 540 330"
      role="group"
      aria-label={label}
    >
      <title>{label}</title>
      <image
        href={square}
        width="540"
        height="330"
        preserveAspectRatio="xMidYMid slice"
      />
      <ellipse
        cx="273"
        cy="248"
        rx="131"
        ry="17"
        fill="#534733"
        opacity=".22"
      />
      {[c.left, c.right].map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x} cy={p.y + 4} rx="24" ry="8" fill="#71543b" />
          <path
            d={'M' + (p.x - 14) + ' ' + (p.y + 5) + 'l6-15h14l8 14Z'}
            fill="#b68e59"
            stroke="#674a35"
            strokeWidth="2"
          />
        </g>
      ))}
      <Timber a={c.left} b={c.right} wood="#bb874f" kind="base" />
      <Timber a={c.left} b={c.topLeft} wood="#d2a35e" kind="left" />
      <Timber a={c.right} b={c.topRight} wood="#c69758" kind="right" />
      <Timber a={c.topLeft} b={c.topRight} wood="#c28d50" kind="top" />
      {s.hooked && (
        <g data-stall-brace="" data-length={sizes[s.size]}>
          <path
            d={line(hook, tip)}
            stroke="#533a31"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d={line(hook, tip)}
            stroke={['#9b616e', '#b9884e', '#628d79'][s.size]}
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={line(hook, tip)}
            stroke="#f7dcaa"
            strokeWidth="2"
            strokeDasharray="7 21"
            strokeLinecap="round"
          />
          <circle
            cx={tip.x}
            cy={tip.y}
            r="6"
            fill={s.locked ? '#ffcd68' : '#62443c'}
            stroke="#f2d89e"
            strokeWidth="2"
          />
        </g>
      )}
      {[c.left, c.right, c.topLeft, c.topRight].map((p, i) => (
        <g key={i}>
          <circle
            cx={p.x}
            cy={p.y}
            r="8"
            fill="#c28e49"
            stroke="#654834"
            strokeWidth="2"
          />
          <circle cx={p.x} cy={p.y} r="3" fill="#684c36" />
        </g>
      ))}
      {s.hooked && !s.locked && (
        <g pointerEvents="none">
          <circle
            data-stall-socket=""
            cx={d.b.x}
            cy={d.b.y}
            r="15"
            fill="none"
            stroke={miss ? '#ffb5a4' : '#fff0ac'}
            strokeWidth="3"
            strokeDasharray="4 4"
          />
          {miss && (
            <path
              d={line(tip, d.b)}
              stroke="#713a40"
              strokeWidth="3"
              strokeDasharray="2 4"
            />
          )}
        </g>
      )}
      {(s.locked || s.draped) && (
        <g>
          <path
            d={line({ x: fruit.x, y: c.topLeft.y }, fruit)}
            stroke="#85603d"
            strokeWidth="3"
          />
          <g
            data-stall-wares={s.loads}
            transform={'translate(' + fruit.x + ' ' + fruit.y + ')'}
          >
            <path
              d="M-19 8Q0-8 19 8v17h-38Z"
              fill="#ad8656"
              stroke="#75553c"
              strokeWidth="2"
            />
            {s.loads > 0 &&
              Array.from({ length: s.loads }, (_, i) => (
                <image
                  key={i}
                  href={wares[stage]}
                  x={-23 + (i - (s.loads - 1) / 2) * 15}
                  y={-13 - (i % 2) * 2}
                  width="46"
                  height="38"
                  preserveAspectRatio="xMidYMax meet"
                />
              ))}
          </g>
        </g>
      )}
      {s.draped ? (
        <g data-stall-awning={s.awning}>
          <path
            d={
              line(c.topLeft, { x: c.topLeft.x + 7, y: c.topLeft.y - 18 }) +
              ' ' +
              line(c.topRight, { x: c.topRight.x - 7, y: c.topRight.y - 18 })
            }
            stroke="#725a3e"
            strokeWidth="3"
          />
          <image
            href={cloths[s.awning]}
            x={c.topLeft.x - 4}
            y={c.topLeft.y - 29}
            width={width + 8}
            height="48"
            preserveAspectRatio="none"
          />
        </g>
      ) : (
        <g data-stall-roll="">
          <rect
            x={roll.x - 37}
            y={roll.y - 5}
            width="74"
            height="10"
            rx="5"
            fill={s.awning ? '#6da68b' : '#db9282'}
            stroke="#70513a"
            strokeWidth="2"
          />
          <path
            d={'M' + (roll.x - 19) + ' ' + (roll.y - 5) + 'v10m38-10v10'}
            stroke="#f8dca4"
            strokeWidth="3"
          />
        </g>
      )}
      {!s.hooked && !done && (
        <g data-stall-rack="">
          <rect
            x="15"
            y="286"
            width={sizes[s.size] + 14}
            height="17"
            rx="7"
            fill="#82694d"
            opacity=".6"
          />
          <Timber
            a={{ x: 23, y: 284 }}
            b={{ x: 23 + sizes[s.size], y: 284 }}
            wood={['#af7c83', '#c3965f', '#7ba78b'][s.size] ?? '#ab815c'}
            kind="spare"
          />
          <circle cx="23" cy="284" r="4" fill="#574033" />
          <circle cx={23 + sizes[s.size]} cy="284" r="4" fill="#574033" />
        </g>
      )}
      {!s.hooked && !done && grip('rack', { x: 68, y: 284 }, 40)}
      {!done && !s.locked && grip('peg', hook, 26)}
      {(done || s.locked) && (
        <>
          {grip('basket', fruit, 29)}
          {grip('roll', roll, 27)}
        </>
      )}
      {!done && !s.locked && (
        <>
          <g
            data-stall-joint-cue=""
            transform={'translate(' + handle.x + ' ' + handle.y + ')'}
            pointerEvents="none"
          >
            <path
              d="M-17 0h32m-6-5 6 5-6 5m-20-10-6 5 6 5"
              stroke="#694c38"
              strokeWidth="6"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M-17 0h32m-6-5 6 5-6 5m-20-10-6 5 6 5"
              stroke="#ffedab"
              strokeWidth="2.6"
              fill="none"
              strokeLinecap="round"
            />
          </g>
          {grip('joint', handle, 44)}
        </>
      )}
      {s.hooked && !s.locked && !done && grip('tip', tip, 35)}
      {!s.locked && !done && (
        <g transform={'translate(' + (baseX - 88) + ' 173)'}>
          <image href={wares[stage]} x="-27" y="-29" width="54" height="50" />
          {grip('basket', { x: 0, y: 0 }, 37)}
        </g>
      )}
    </svg>
  );
}
