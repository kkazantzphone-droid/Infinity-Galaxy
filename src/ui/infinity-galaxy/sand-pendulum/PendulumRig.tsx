import { useMemo } from 'react';
import {
  clamps,
  origin,
  roof,
  suspension,
  trail,
  type Clamp,
  type Point,
  type State,
  type Tile,
} from './oscillator';
import cup from './cup.webp';
const at = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
const pattern: Record<Clamp, string> = {
  loop: 'M-12 0a12 8 0 1 0 24 0 12 8 0 1 0-24 0',
  bow: 'M0 0C-18-22-20 20 0 0S19-20 0 0Z',
  braid: 'M0-9C18-10 14 12 0 4S-14-10-12 0 2 14 9 2 3-12-5-4-10 10 0 9',
};
export function Pattern({ id }: { id: Clamp }) {
  return (
    <svg viewBox="-18 -18 36 36" aria-hidden="true">
      <path d={pattern[id]} stroke="#ffda99" strokeWidth="2.7" fill="none" />
    </svg>
  );
}
const cupSize = 64,
  artScale = cupSize / 320,
  nozzle = Math.hypot(4.5, 277) * artScale;
const inks: Record<Clamp, string> = {
  loop: '#ffda96',
  bow: '#f3b4a1',
  braid: '#b5edcc',
};
export function Plate({ tile, lit = false }: { tile: Tile; lit?: boolean }) {
  const { clamp, nudge, pull, runs } = tile,
    d = useMemo(
      () => trail({ clamp, nudge, pull, runs }),
      [clamp, nudge, pull, runs],
    );
  return (
    <>
      <rect
        x="-101"
        y="-84"
        width="202"
        height="168"
        rx="11"
        fill="#806349"
        stroke="#503e39"
        strokeWidth="3"
      />
      <rect
        x="-97"
        y="-80"
        width="194"
        height="160"
        rx="9"
        fill="#234c55"
        stroke="#d6b381"
        strokeWidth="2"
      />
      <rect
        x="-93"
        y="-73"
        width="186"
        height="146"
        rx="7"
        fill={lit ? '#3b5f5e' : '#284f55'}
        stroke="#608080"
        strokeWidth="1.25"
        strokeDasharray="1 9"
      />
      {[-1, 1].flatMap((x) =>
        [-1, 1].map((y) => (
          <circle
            key={x + ',' + y}
            cx={93 * x}
            cy={75 * y}
            r="1.9"
            fill="#e1c494"
          />
        )),
      )}
      <path
        d={d}
        stroke={lit ? inks[clamp] : '#152f36'}
        strokeWidth={lit ? 14 : '6.4'}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={lit ? 0.18 : 0.68}
      />
      <path
        data-pend-trace=""
        d={d}
        stroke={inks[clamp]}
        strokeWidth={lit ? 5.8 : 3.9}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        stroke="#fff1d2"
        strokeWidth="1.35"
        fill="none"
        strokeDasharray="1 4.5"
        strokeLinecap="round"
      />
    </>
  );
}
export function PendulumRig({ s }: { s: State }) {
  const g = suspension(s, s.tick);
  return (
    <>
      <g transform={at(origin)} data-pend-current="">
        <Plate tile={s} />
      </g>
      <g fill="#b68e64" stroke="#574940" strokeWidth="2.4">
        <path d="M288 45q0-5 7-5h147l7 6-7 6H296Z" />
        <path d="M293 42h149" stroke="#ead2a3" strokeWidth="2" />
      </g>
      {[295, 439].map((x, i) => (
        <g key={x}>
          <line
            x1={x}
            y1={47}
            x2={g.knot.x}
            y2={g.knot.y}
            stroke="#353d3c"
            strokeWidth="4.3"
          />
          <line
            data-pend-upper={i === 0 ? 'left' : 'right'}
            x1={x}
            y1={47}
            x2={g.knot.x}
            y2={g.knot.y}
            stroke="#ddc391"
            strokeWidth="2.2"
          />
          <circle
            cx={x}
            cy={47}
            r="5"
            fill="#cc9f63"
            stroke="#5d4d40"
            strokeWidth="2"
          />
        </g>
      ))}
      <line
        x1={g.knot.x}
        y1={g.knot.y}
        x2={g.eye.x}
        y2={g.eye.y}
        stroke="#172e39"
        strokeWidth="4.5"
      />
      <line
        data-pend-lower=""
        x1={g.knot.x}
        y1={g.knot.y}
        x2={g.eye.x}
        y2={g.eye.y}
        stroke="#f1d7a3"
        strokeWidth="2.3"
      />
      <g data-pend-knot="" transform={at(g.knot)}>
        <rect
          x="-9"
          y="-5.5"
          width="18"
          height="11"
          rx="3.6"
          fill="#d8a45f"
          stroke="#624f46"
          strokeWidth="2.1"
        />
        <path d="M-5-2h10M-5 2h10" stroke="#715e4b" strokeWidth="1.4" />
      </g>
      {s.phase === 'setup' && (
        <g opacity=".65" fill="#e6c696" stroke="#5c4c46" strokeWidth="1">
          {clamps.map((c) => (
            <circle
              key={c}
              cx={roof.x + 13}
              cy={suspension({ ...s, clamp: c }, 0).knot.y}
              r="2.5"
            />
          ))}
        </g>
      )}
      <g data-pend-landing="" transform={at(g.landing)}>
        <ellipse rx="7" ry="3" fill="#112d33" opacity=".55" />
      </g>
      {s.open && s.phase === 'swing' && (
        <line
          data-pend-stream=""
          x1={g.eye.x}
          y1={g.eye.y + nozzle}
          x2={g.landing.x}
          y2={g.landing.y}
          stroke="#ffe0a2"
          strokeWidth="2.7"
          strokeDasharray="2 2"
          strokeLinecap="round"
        />
      )}
      <g data-pend-cup="" transform={at(g.eye)}>
        <image
          data-pend-cup-art=""
          href={cup}
          x={-159.5 * artScale}
          y={-31.5 * artScale}
          width={cupSize}
          height={cupSize}
          transform={'rotate(' + (Math.atan2(-4.5, 277) * 180) / Math.PI + ')'}
        />
        {!s.open && (
          <g data-pend-stopper="" transform={'translate(0 ' + nozzle + ')'}>
            <rect
              x="-6"
              y="-2"
              width="12"
              height="4"
              rx="2"
              fill="#ae5144"
              stroke="#f4d0a6"
              strokeWidth="1.6"
            />
          </g>
        )}
      </g>
      {s.phase === 'setup' && s.result === 'pull' && (
        <g
          data-pend-cue="pull"
          transform={at(g.eye)}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          <path
            d="M22 26q15 0 26-9m-8 0 9-1-2 8"
            stroke="#4d443e"
            strokeWidth="7"
          />
          <path
            d="M22 26q15 0 26-9m-8 0 9-1-2 8"
            stroke="#ffe3a2"
            strokeWidth="3.2"
          />
        </g>
      )}
    </>
  );
}
