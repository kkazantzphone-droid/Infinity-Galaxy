import type { PointerEvent } from 'react';
import {
  cell,
  colours,
  travel,
  type Place,
  type Who,
  type Pond,
  type Track,
  type Direction,
} from './skate';
import ice from './pond.webp';
import snow from './snowbank.webp';
import lamp from './lantern.webp';
import { skaters } from './art';
type Finger = (e: PointerEvent<SVGGElement>) => void;
const spins: Record<Direction, number> = {
  left: 180,
  up: -90,
  right: 0,
  down: 90,
};
const thread = ['#efbc4e', '#f0809e'] as const;
export type Gliding = { track: Track; fraction: number };
export function Rink({
  pond,
  positions,
  trail,
  choice,
  sliding,
  hint,
  touched,
  finished,
  names,
  label,
  down,
  move,
  up,
  cancel,
}: {
  pond: Pond;
  positions: Place;
  trail: readonly Track[];
  choice: Who;
  sliding: Gliding | null;
  hint: { who: Who; dir: Direction } | null;
  touched: boolean;
  finished: boolean;
  names: readonly [string, string];
  label: string;
  down: (i: Who) => (e: PointerEvent<SVGGElement>) => void;
  move: Finger;
  up: Finger;
  cancel: Finger;
}) {
  return (
    <svg
      data-hilde-pond=""
      viewBox="0 0 540 385"
      role="group"
      aria-label={label}
    >
      <title>{label}</title>
      <image
        href={ice}
        width="540"
        height="385"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect
        x="53"
        y="19"
        width="434"
        height="349"
        rx="39"
        fill="#9dc6dd"
        fillOpacity=".23"
        stroke="#68879a"
        strokeWidth="9"
      />
      <rect
        x="53"
        y="19"
        width="434"
        height="349"
        rx="39"
        fill="none"
        stroke="#f3f5e9"
        strokeWidth="6"
      />
      {Array.from({ length: 20 }, (_, n) => {
        const a = cell(n);
        return (
          <g key={n} transform={'translate(' + a.x + ' ' + a.y + ')'}>
            <path
              d="M-22 0h44M0-22v44"
              fill="none"
              stroke="#a9c5d5"
              strokeWidth="1.5"
              strokeDasharray="2.5 7"
            />
            <circle r="2" fill="#aec3cf" />
          </g>
        );
      })}
      {pond.goals.map((g, i) => {
        const a = cell(g),
          lit =
            positions[i] === g &&
            !(sliding?.track.who === i && sliding.fraction > 0);
        return (
          <g
            key={i}
            data-hilde-lantern={i}
            data-cell={g}
            data-lit={lit}
            transform={'translate(' + a.x + ' ' + a.y + ')'}
          >
            <circle
              r="31"
              fill={i ? '#ffd3e0' : '#ffeba0'}
              fillOpacity={lit ? 0.83 : 0.55}
              stroke={thread[i === 0 ? 0 : 1]}
              strokeWidth="4"
              strokeDasharray={lit ? undefined : '6 5'}
            />
            <path
              d={
                i
                  ? 'M0 10Q-21-3-12-12q8-6 12 3 6-10 14-3Q21-2 0 10Z'
                  : 'M0-17l5 10 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2Z'
              }
              fill={thread[i === 0 ? 0 : 1]}
              stroke="#fff4d8"
              strokeWidth="2"
            />
            {!lit && (
              <image
                href={lamp}
                x="13"
                y="-35"
                width="29"
                height="37"
                opacity=".8"
              />
            )}
          </g>
        );
      })}
      {pond.rocks.map((n) => {
        const a = cell(n);
        return (
          <g key={n} transform={'translate(' + a.x + ' ' + a.y + ')'}>
            <rect
              x="-42.5"
              y="-42.5"
              width="85"
              height="85"
              rx="15"
              fill="#adb9c7"
              stroke="#f2f5ee"
              strokeWidth="2"
            />
            <image
              href={snow}
              x="-40"
              y="-40"
              width="80"
              height="79"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        );
      })}
      {trail.map((t, i) => {
        const a = cell(t.from),
          b = cell(t.to),
          h = t.dir === 'left' || t.dir === 'right',
          off = ((i % 5) - 2) * 1.6,
          x = h ? 0 : off,
          y = h ? off : 0;
        return (
          <g
            key={i}
            data-hilde-track={i}
            data-ink={t.colour}
            data-source={t.from}
            data-end={t.to}
            data-contact={t.stop}
            fill="none"
            strokeLinecap="round"
          >
            <path
              d={
                'M' +
                (a.x + x) +
                ' ' +
                (a.y + y) +
                'L' +
                (b.x + x) +
                ' ' +
                (b.y + y)
              }
              stroke={colours[t.colour]}
              strokeWidth="5"
              opacity=".8"
            />
            <path
              d={
                'M' +
                (a.x + x + (h ? 0 : 4)) +
                ' ' +
                (a.y + y + (h ? 4 : 0)) +
                'L' +
                (b.x + x + (h ? 0 : 4)) +
                ' ' +
                (b.y + y + (h ? 4 : 0))
              }
              stroke="#fff8eb"
              strokeWidth="1.8"
            />
          </g>
        );
      })}
      {([0, 1] as const).map((i) => {
        const a =
            sliding?.track.who === i
              ? travel(sliding.track, sliding.fraction)
              : cell(positions[i]),
          ready = hint?.who === i,
          selected = i === choice;
        return (
          <g
            key={i}
            data-hilde-skater={i}
            data-centre-x={a.x}
            data-centre-y={a.y}
            transform={'translate(' + a.x + ' ' + a.y + ')'}
          >
            <circle
              r="39"
              fill="#a2c5d8"
              fillOpacity=".26"
              stroke="#788392"
              strokeWidth="7"
            />
            <circle
              data-hilde-bumper={i}
              r="37.5"
              fill="none"
              stroke={thread[i]}
              strokeWidth="10"
            />
            <circle
              r="37.5"
              fill="none"
              stroke="#fffae7"
              strokeWidth="5"
              strokeDasharray="4.5 24.9"
            />
            <image
              href={skaters[i]}
              x="-31"
              y="-46"
              width="62"
              height="68"
              preserveAspectRatio="xMidYMax meet"
            />
            {!finished && selected && touched && (
              <path
                d="m-12 26 7 6 15-12"
                fill="none"
                stroke="#24495d"
                strokeWidth="3"
                strokeLinecap="round"
              />
            )}
            {ready && !finished && (
              <g
                data-hilde-cue=""
                transform={'translate(0 11) rotate(' + spins[hint.dir] + ')'}
              >
                <path
                  d="M-7 0H13m-8-7 9 7-9 7"
                  fill="none"
                  stroke="#514333"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M-7 0H13m-8-7 9 7-9 7"
                  fill="none"
                  stroke="#fff2a5"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            )}
            {!finished && (
              <g
                onPointerDown={down(i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={cancel}
                onLostPointerCapture={cancel}
              >
                <rect
                  aria-label={names[i]}
                  data-hilde-grip={i}
                  x="-42.3"
                  y="-42.3"
                  width="84.6"
                  height="84.6"
                  rx="19"
                  fill="transparent"
                />
              </g>
            )}
          </g>
        );
      })}
      {([0, 1] as const).map((i) => {
        const tile = pond.goals[i];
        if (
          positions[i] !== tile ||
          (sliding?.track.who === i && sliding.fraction > 0)
        )
          return null;
        const a = cell(tile),
          side = cell(positions[i === 0 ? 1 : 0]).x > a.x ? -1 : 1;
        const x = a.x + side * 42,
          y = a.y - 57;
        return (
          <g data-hilde-raised={i} key={i} pointerEvents="none">
            <path
              d={
                'M' +
                (a.x + side * 27) +
                ' ' +
                (a.y - 6) +
                'Q' +
                x +
                ' ' +
                (a.y - 12) +
                ' ' +
                x +
                ' ' +
                (y + 6)
              }
              fill="none"
              stroke="#7c604b"
              strokeWidth="3.5"
            />
            <circle cx={x} cy={y} r="23" fill="#ffe1a0" opacity=".65" />
            <image href={lamp} x={x - 20} y={y - 25} width="40" height="51" />
            <path
              d={'M' + (x + 17) + ' ' + (y - 14) + 'l3 -4m-24-9 1-4m-20 15-3-3'}
              fill="none"
              stroke="#fff4b5"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
