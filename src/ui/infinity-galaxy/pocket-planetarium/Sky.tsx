import { earth, litOutline, moonPosition, orbitRadius, wishes } from './moon';
import type { Show } from './moon';

const craters = [
  [0.33, -0.36, 0.12],
  [-0.23, 0.4, 0.17],
  [-0.47, -0.13, 0.09],
  [0.59, 0.26, 0.08],
  [0.02, -0.63, 0.07],
] as const;

export function PhaseMoon({
  x,
  y,
  radius,
  angle,
  kind,
}: {
  x: number;
  y: number;
  radius: number;
  angle: number;
  kind: string;
}) {
  const lit = litOutline(angle, radius);
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-moon-view={kind}
      data-moon-angle={angle}
    >
      <circle
        r={radius}
        fill="#192d49"
        stroke="#92a8b7"
        strokeWidth={radius / 22}
      />
      {lit && (
        <path
          d={lit}
          transform={`scale(${angle > 180 ? -1 : 1} 1)`}
          fill="#fff2b3"
          data-lit-surface=""
        />
      )}
      {craters.map(([dx, dy, size]) => (
        <circle
          key={dx}
          cx={dx * radius}
          cy={dy * radius}
          r={size * radius}
          fill="#846d60"
          opacity=".22"
        />
      ))}
    </g>
  );
}

function GoldSun() {
  return (
    <g transform="translate(40 223)">
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d="M-3 -23 Q0 -42 4 -22Z"
          transform={`rotate(${i * 30})`}
          fill="#ffc352"
        />
      ))}
      <circle r="23" fill="#ffc352" stroke="#ba752c" strokeWidth="3" />
      <circle r="16" fill="#ffe392" />
      <circle cx="-5" cy="-6" r="7" fill="#fff7c0" />
    </g>
  );
}

export function Orrery({ show }: { show: Show }) {
  const pos = moonPosition(show.angle);
  const wish = wishes[show.keepsakes.length];
  const target = wish === undefined ? null : moonPosition(wish);
  return (
    <>
      <GoldSun />
      <g stroke="#eecb79" strokeWidth="2" opacity=".65" fill="none">
        {[-14, 0, 14].map((offset) => (
          <path key={offset} d={`M70 ${223 + offset} h25 m-5 -3 5 3 -5 3`} />
        ))}
      </g>
      <circle
        cx={earth.x}
        cy={earth.y}
        r={orbitRadius}
        stroke="#75472d"
        strokeWidth="10"
        fill="none"
      />
      <circle
        cx={earth.x}
        cy={earth.y}
        r={orbitRadius}
        stroke="#e0b46a"
        strokeWidth="5"
        fill="none"
      />
      <circle
        cx={earth.x}
        cy={earth.y}
        r={orbitRadius - 9}
        stroke="#d4c38e"
        strokeWidth="1.5"
        strokeDasharray="2 12"
        fill="none"
      />
      <line
        x1={earth.x}
        y1={earth.y}
        x2={pos.x}
        y2={pos.y}
        stroke="#4c382b"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <line
        x1={earth.x}
        y1={earth.y}
        x2={pos.x}
        y2={pos.y}
        stroke="#c79850"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g transform={`translate(${earth.x} ${earth.y})`}>
        <circle r="31" fill="#357eac" stroke="#d9c88d" strokeWidth="2" />
        <path
          d="M-22 -15q8 -11 18 -10l2 9 -9 3 6 8 -8 3 -6 -6 -6 -2Zm27 -8 14 6 6 13 -9 2 -4 -6 -9 2 -4 -8ZM-3 5 8 8l5 8 -8 12 -5 -7Z"
          fill="#a5ce8e"
        />
        <path d="M0 -31a31 31 0 0 1 0 62Z" fill="#122d46" opacity=".49" />
      </g>
      {show.missed && target && (
        <circle
          cx={target.x}
          cy={target.y}
          r="23"
          fill="none"
          stroke="#fff1a7"
          strokeWidth="4"
          strokeDasharray="4 5"
        />
      )}
      <g transform={`translate(${pos.x} ${pos.y})`} data-model-moon="">
        <circle r="21" fill="#465064" stroke="#d4c8ab" strokeWidth="2" />
        <path d="M0 -21a21 21 0 0 0 0 42Z" fill="#fff0b6" />
        <circle cx="-8" cy="-7" r="3" fill="#c7b184" />
        <circle cx="-7" cy="8" r="2" fill="#c7b184" />
      </g>
      {show.angle === 0 && show.keepsakes.length === 0 && !show.missed && (
        <g
          stroke="#fff4b6"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          data-orbit-cue=""
        >
          <path d="M95 250q4 23 22 42m-2 -15 3 16 -16 -3" />
        </g>
      )}
      <PhaseMoon x={484} y={77} radius={41} angle={show.angle} kind="earth" />
      {wish !== undefined && (
        <g>
          <path
            d="M495 146q-9 0 -9 10v47q0 10 10 10h10l-6 14 23 -14h22q10 0 10 -10v-47q0 -10 -10 -10Z"
            fill="#f1e4c4"
            stroke="#6b503d"
            strokeWidth="3"
          />
          <PhaseMoon x={521} y={180} radius={23} angle={wish} kind="wish" />
        </g>
      )}
      {show.keepsakes.map((angle, i) => (
        <PhaseMoon
          key={i}
          x={159 + 65 * i}
          y={351}
          radius={17}
          angle={angle}
          kind={'kept-' + i}
        />
      ))}
    </>
  );
}
