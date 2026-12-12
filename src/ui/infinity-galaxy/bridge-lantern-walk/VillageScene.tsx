import type { PointerEvent } from 'react';
import {
  inks,
  onMap,
  spot,
  type Village,
  type Step,
  type Ink,
  type Point,
  type Travel,
} from './walk';
import water from './lagoon.webp';
import { islandsArt } from './art';
import oskar from './oskar.webp';
const pt = (p: Point) => p.x + ',' + p.y;
function ribbon(v: Village, i: number) {
  const b = onMap(v.bridges, i);
  return (
    'M' +
    pt(onMap(v.islands, b.a)) +
    ' Q' +
    pt(b.bend) +
    ' ' +
    pt(onMap(v.islands, b.b))
  );
}
function board(v: Village, e: number, t: number) {
  const p = spot(v, e, t),
    n = spot(v, e, Math.min(1, t + 0.001)),
    angle = (Math.atan2(n.y - p.y, n.x - p.x) * 180) / Math.PI;
  return 'translate(' + p.x + ' ' + p.y + ') rotate(' + angle + ')';
}
type Finger = (e: PointerEvent<SVGSVGElement>) => void;
export function VillageScene({
  v,
  trail,
  ink,
  travel,
  from,
  foot,
  facing,
  possible,
  finished,
  label,
  puffinName,
  onDown,
  onMove,
  onUp,
  onCancel,
}: {
  v: Village;
  trail: readonly Step[];
  ink: Ink;
  travel: Travel | null;
  from: number;
  foot: Point;
  facing: number;
  possible: readonly number[];
  finished: boolean;
  label: string;
  puffinName: string;
  onDown: Finger;
  onMove: Finger;
  onUp: Finger;
  onCancel: Finger;
}) {
  return (
    <svg
      data-oskar-scene=""
      viewBox="0 0 540 310"
      aria-label={label}
      role="group"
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
        height="310"
        preserveAspectRatio="xMidYMid slice"
      />
      {v.bridges.map((b, e) => {
        const path = ribbon(v, e),
          step = trail.find((s) => s.edge === e),
          using = travel?.edge === e,
          col = inks[step?.ink ?? ink];
        return (
          <g
            key={e}
            data-oskar-bridge={e}
            data-painted={step?.ink ?? ''}
            data-a={b.a}
            data-b={b.b}
          >
            <path
              d={path}
              transform="translate(0 6)"
              fill="none"
              stroke="#1b4f54"
              strokeWidth="18"
              opacity=".8"
            />
            <path
              d={path}
              fill="none"
              stroke="#4f382d"
              strokeWidth="20"
              strokeLinecap="round"
            />
            {Array.from({ length: 25 }, (_, j) => (
              <g key={j} transform={board(v, e, (j + 0.5) / 25)}>
                <path
                  d="M-5 -9 Q0 -10 5 -8 L5 9 Q0 11 -5 9Z"
                  fill={['#be9464', '#c79e70', '#d1ab79', '#ae8557'][j % 4]}
                  stroke="#6b4d3e"
                  strokeWidth=".7"
                />
                <path
                  d="m-2 -4 1 11"
                  fill="none"
                  stroke="#9c784f"
                  strokeWidth=".8"
                />
              </g>
            ))}
            <path
              d={path}
              transform="translate(0 -8)"
              fill="none"
              stroke="#6a4e39"
              strokeWidth="2"
            />
            {Array.from({ length: 7 }, (_, j) => {
              const u = (j + 1) / 8,
                p = spot(v, e, u),
                active =
                  !!step || (using && (from === b.a ? u : 1 - u) <= travel.t);
              return (
                <g
                  key={j}
                  transform={'translate(' + p.x + ' ' + (p.y - 9) + ')'}
                  data-oskar-bulb={active ? col : ''}
                >
                  <path d="M0 4V-3" stroke="#704d3a" strokeWidth="1.7" />
                  {active && <circle cy="-3" r="7" fill={col} opacity=".26" />}
                  <path
                    d="m0 -7 3 3 -1 4h-4l-1-4Z"
                    fill={active ? col : '#75674e'}
                    stroke={active ? '#fff5ce' : '#a29070'}
                    strokeWidth="1"
                  />
                </g>
              );
            })}
            <path
              d={path}
              stroke="transparent"
              strokeWidth="31"
              fill="none"
              data-oskar-cross={e}
              pointerEvents={finished ? 'none' : 'stroke'}
            />
          </g>
        );
      })}
      {v.islands.map((i, n) => (
        <g key={n} pointerEvents="none" data-oskar-island={n}>
          <image
            href={islandsArt[i.icon]}
            x={i.x - 47}
            y={i.y - 70}
            width="94"
            height="90"
            preserveAspectRatio="xMidYMax meet"
          />
          <ellipse
            cx={i.x}
            cy={i.y + 1}
            rx="10"
            ry="3"
            fill="#795d3e"
            opacity=".35"
          />
        </g>
      ))}
      {!finished &&
        !travel &&
        possible.map((e) => {
          const p = spot(v, e, 0.37, from),
            q = spot(v, e, 0.42, from),
            a = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
          return (
            <g
              key={e}
              transform={'translate(' + p.x + ' ' + p.y + ') rotate(' + a + ')'}
              pointerEvents="none"
            >
              <path
                d="m-5 -5 6 5-6 5"
                fill="none"
                stroke="#4d4529"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="m-5 -5 6 5-6 5"
                fill="none"
                stroke="#fff1a5"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          );
        })}
      <g
        transform={'translate(' + foot.x + ' ' + foot.y + ')'}
        data-oskar-walker=""
        data-foot-x={foot.x}
        data-foot-y={foot.y}
      >
        <ellipse cy="2" rx="14" ry="3.5" fill="#203f39" opacity=".48" />
        <g transform={'scale(' + facing + ' 1)'}>
          <image
            href={oskar}
            x="-32"
            y="-65"
            width="64"
            height="66"
            preserveAspectRatio="xMidYMax meet"
          />
        </g>
        {!finished && (
          <rect
            data-oskar-grip="puffin"
            aria-label={puffinName}
            x="-43"
            y="-75"
            width="86"
            height="86"
            rx="15"
            fill="transparent"
          />
        )}
      </g>
    </svg>
  );
}
