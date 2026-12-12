import type { ReactNode } from 'react';
import {
  R,
  coreAt,
  leftFace,
  rightFace,
  TAPER,
  rodScale,
  mouthX,
  logLength,
  wafer,
  wholeRod,
  BOTTOM,
  alignKnob,
  coreCenter,
  cutter,
  depthKnob,
  editCenter,
  editScale,
  plane,
  points,
  project,
  ray,
  ring,
  section,
  tiltCenter,
  tiltKnob,
  type Log,
  type P,
} from './clay';
import gripArt from './handle.webp';
const fillFor = (l: Log) => (l.gift === 'ladybird' ? '#d9755e' : '#d99b69');
const border = (l: Log) => (l.gift === 'ladybird' ? '#914c43' : '#965e43');
const fmt = (p: P) => p.x + ' ' + p.y;
const line = (a: P, b: P) => 'M' + fmt(a) + 'L' + fmt(b);
export function Library() {
  return (
    <defs>
      <linearGradient id="clay-ladybird" x1="0" x2=".28" y1="0" y2="1">
        <stop stopColor="#f3a286" />
        <stop offset=".45" stopColor="#d67360" />
        <stop offset=".78" stopColor="#c66150" />
        <stop offset="1" stopColor="#944734" />
      </linearGradient>
      <linearGradient id="clay-daisy" x1="0" x2=".25" y1="0" y2="1">
        <stop stopColor="#eec49a" />
        <stop offset=".34" stopColor="#de9e6d" />
        <stop offset=".8" stopColor="#bf7954" />
        <stop offset="1" stopColor="#9b5b40" />
      </linearGradient>
      <pattern
        id="clay-fleck"
        width="21"
        height="17"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M1 4q2-1 4 0M14 12l3-.5"
          fill="none"
          stroke="#fff1d2"
          strokeWidth="1.1"
          opacity=".22"
        />
        <circle cx="9" cy="12" r=".7" fill="#81503c" opacity=".3" />
      </pattern>
    </defs>
  );
}
export function Arrow({ p, end }: { p: P; end: P }) {
  const a = Math.atan2(end.y - p.y, end.x - p.x),
    l = 11,
    w = 5,
    wing = (s: number) => ({
      x: end.x - l * Math.cos(a) + s * w * Math.sin(a),
      y: end.y - l * Math.sin(a) - s * w * Math.cos(a),
    });
  const d =
    line(p, end) + 'M' + fmt(wing(-1)) + 'L' + fmt(end) + 'L' + fmt(wing(1));
  return (
    <g pointerEvents="none" data-clay-arrow="">
      <path
        d={d}
        fill="none"
        stroke="#684e39"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        fill="none"
        stroke="#ffe8a0"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}
export function Knob({
  p,
  size = 46,
  tag,
}: {
  p: P;
  size?: number;
  tag?: string;
}) {
  return (
    <g data-clay-knob={tag} transform={`translate(${p.x} ${p.y})`}>
      <image
        href={gripArt}
        x={-size / 2}
        y={-size * 0.2}
        width={size}
        height={size * 0.4}
        preserveAspectRatio="none"
      />
    </g>
  );
}
function Shaft({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <rect
        x={x - 4}
        y={y - 10}
        width={w + 8}
        height="20"
        rx="9"
        fill="#e1bb86"
        stroke="#8c6648"
        strokeWidth="2"
      />
      <path
        d={`M${x} ${y}h${w}`}
        stroke="#725747"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${x + (w * i) / 4} ${y + 4}v3`} stroke="#8e6e4a" />
      ))}
    </g>
  );
}
export function Face({
  l,
  side,
  children,
}: {
  l: Log;
  side: 'slice' | 'stump' | 'end';
  children?: ReactNode;
}) {
  const end = side === 'end',
    stretch = end ? 1 : Math.hypot(1, l.tilt);
  return (
    <g
      data-clay-face={side}
      data-depth={end ? 0 : l.depth}
      data-tilt={end ? 0 : l.tilt}
    >
      <ellipse
        rx={R * stretch}
        ry={R}
        fill={fillFor(l)}
        stroke={border(l)}
        strokeWidth="1.9"
      />
      <ellipse
        rx={R * stretch - 1.6}
        ry={R - 1.6}
        fill="url(#clay-fleck)"
        stroke="#ffcf9f"
        strokeWidth=".8"
      />
      {l.cores.map((c) => {
        const ps = end
          ? ring(1, 1, 64).map((_, i) => {
              const v = ray(c, (i * Math.PI) / 32);
              return { x: c.x + v.x, y: c.y + v.y };
            })
          : section(l, c);
        if (!ps.length) return null;
        return (
          <g key={c.id}>
            <polygon
              data-clay-patch={c.id}
              data-ink={c.ink}
              points={points(ps)}
              fill={c.ink}
              stroke="#614735"
              strokeOpacity=".48"
              strokeWidth=".46"
            />
            <polygon
              points={points(ps)}
              fill="url(#clay-fleck)"
              opacity=".55"
            />
          </g>
        );
      })}
      {children}
    </g>
  );
}
const skin = (l: Log) => `url(#clay-${l.gift})`;
function Body({ l }: { l: Log }) {
  const length = logLength;
  const a = Math.atan2(1.54 * 1.38, 0.22 * 0.93 + 1.54 * 0.03);
  const side = Array.from({ length: 41 }, (_, i) => a + (i * Math.PI) / 40);
  const first = side.map((t) => project(R * Math.cos(t), R * Math.sin(t), 0));
  const last = side.map((t) =>
    project(R * Math.cos(t + Math.PI), R * Math.sin(t + Math.PI), length),
  );
  const outline = points([...first, ...last]);
  return (
    <g>
      <ellipse
        cx="355"
        cy="261"
        rx="155"
        ry="15"
        fill="#75462e"
        opacity=".22"
      />
      <polygon
        points={outline}
        fill={skin(l)}
        stroke={border(l)}
        strokeWidth="2"
      />
      <polygon points={outline} fill="url(#clay-fleck)" />
      {[-27, 15, 32].map((y, i) => {
        const x = Math.sqrt(R * R - y * y),
          a = project(x, y, 10 + i * 8),
          b = project(x, y, 126 - i * 6);
        return (
          <path
            key={y}
            d={line(a, b)}
            fill="none"
            stroke={i === 0 ? '#ffe1b5' : '#89513c'}
            strokeOpacity=".24"
            strokeWidth={i === 0 ? 2 : 1.2}
          />
        );
      })}
      <g transform="matrix(.93 .03 0 1.38 244 226)">
        <Face l={l} side="end" />
      </g>
    </g>
  );
}
export function Cutter({ l, active }: { l: Log; active: boolean }) {
  const a = cutter(l, -1),
    b = cutter(l, 1),
    p = alignKnob(l),
    t = tiltKnob(l),
    q = l.progress,
    limit = Math.sqrt(Math.max(0, R * R - q * q));
  const contour = ring(R, R, 80).map((v) => plane(l, v.x, v.y));
  return (
    <>
      <Body l={l} />
      <polygon
        points={points(contour)}
        fill="none"
        stroke="#4d4a47"
        strokeWidth="1.6"
        strokeDasharray="4.3 4.5"
        opacity=".75"
      />
      <path
        d={line(p, plane(l, 0, R + 3))}
        fill="none"
        stroke="#997a55"
        opacity=".8"
        strokeWidth="2"
        strokeDasharray="3 4"
      />
      <defs>
        <mask
          id="clay-buried-thread"
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="600"
          height="400"
        >
          <rect width="600" height="400" fill="white" />
          {q > -R && q < BOTTOM && (
            <path
              d={line(plane(l, -limit, q), plane(l, limit, q))}
              fill="none"
              stroke="black"
              strokeWidth="8"
            />
          )}
        </mask>
      </defs>
      <g
        data-clay-loop-return=""
        mask="url(#clay-buried-thread)"
        transform={`translate(${-1.54 * wafer} ${0.22 * wafer})`}
      >
        <path
          d={line(a, b)}
          fill="none"
          stroke="#8d7051"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <path
          d={line(a, b)}
          fill="none"
          stroke="#f8dfa9"
          strokeWidth="2.8"
          strokeDasharray="3 1"
        />
      </g>
      <g data-clay-cord="" mask="url(#clay-buried-thread)">
        <path
          d={line(a, b)}
          fill="none"
          stroke="#78664f"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          data-clay-thread=""
          d={line(a, b)}
          stroke="#fff1cf"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <path
          d={line(a, b)}
          stroke="#b89971"
          strokeWidth="1.1"
          strokeDasharray="2.2 4.1"
        />
      </g>
      {q > -R && q < BOTTOM && (
        <path
          data-clay-incision=""
          d={line(plane(l, -limit, q), plane(l, limit, q))}
          fill="none"
          stroke="#6b4440"
          strokeWidth="2.1"
        />
      )}
      <Knob p={a} size={36} tag="left" />
      <Knob p={b} size={45} tag="right" />
      <Shaft x={244 + 1.54 * 40} w={1.54 * 70} y={326} />
      <Knob p={p} size={31} tag="position" />
      <path
        d="M478 102Q510 119 543 101"
        fill="none"
        stroke="#b58a57"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle
        cx={tiltCenter.x}
        cy={tiltCenter.y}
        r="23"
        fill="#d2a56d"
        stroke="#805b40"
        strokeWidth="2"
      />
      <path
        d={line(tiltCenter, t)}
        stroke="#745845"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <Knob p={t} size={27} tag="tilt" />
      {!active && (
        <Arrow
          p={b}
          end={{ x: b.x, y: Math.min(b.y + 92, b.y + (BOTTOM - q) * 1.38) }}
        />
      )}
    </>
  );
}
export function Rods({ l, active }: { l: Log; active: boolean }) {
  const c = coreAt(l);
  const p = coreCenter(c);
  const knob = depthKnob(c);
  return (
    <>
      <ellipse
        cx="327"
        cy="212"
        rx="110"
        ry="107"
        fill="#735038"
        opacity=".3"
      />
      <g
        transform={`translate(${editCenter.x} ${editCenter.y}) scale(${editScale})`}
      >
        <Face l={l} side="end" />
        <circle
          cx={c.x}
          cy={c.y}
          r={Math.max(c.a, c.b) + 2.5}
          stroke="#5d4838"
          strokeWidth="1.4"
          fill="none"
          strokeDasharray="3 2"
        />
      </g>
      <g data-clay-sleeve="" data-mouth={mouthX} data-scale={rodScale}>
        <rect
          x={mouthX}
          y="309"
          width={wholeRod * rodScale + 7}
          height="34"
          rx="12"
          fill={skin(l)}
          stroke={border(l)}
          strokeWidth="2"
        />
        <rect
          x={mouthX + 4}
          y="315"
          width={wholeRod * rodScale}
          height="21"
          rx="8"
          fill="#d5c6a6"
          stroke="#f1bc86"
          strokeWidth="2"
        />
        <path
          data-clay-rod-length={c.id}
          data-tip={mouthX + rodScale * c.length}
          data-tail={knob.x}
          d={`M${knob.x} 320 L${mouthX + rodScale * (c.length - TAPER)} 320 L${mouthX + rodScale * c.length} 326 L${mouthX + rodScale * (c.length - TAPER)} 332 L${knob.x} 332 Z`}
          fill={c.ink}
          stroke="#674b43"
          strokeWidth="1.5"
        />
        <path
          d={`M${mouthX} 311v30`}
          stroke="#e9b282"
          strokeWidth="3"
          strokeDasharray="4 2"
        />
      </g>
      <Knob p={knob} size={37} tag="depth" />
      {!active && (
        <Arrow p={{ x: p.x, y: p.y - 2 }} end={{ x: p.x + 29, y: p.y - 19 }} />
      )}
    </>
  );
}
const frontScale = 1.69;
export function Pair({ l, offset }: { l: Log; offset: number }) {
  const t = offset,
    x = leftFace.x + (rightFace.x - leftFace.x) * t,
    y = leftFace.y,
    sx = 2 * t - 1;
  return (
    <g data-clay-pair="" data-match={t}>
      <ellipse
        cx={rightFace.x + 4}
        cy="278"
        rx="75"
        ry="10"
        fill="#60422e"
        opacity=".25"
      />
      <g data-clay-stump-body="" data-length={logLength - l.depth}>
        {(() => {
          const rr = 42 * frontScale * Math.hypot(1, l.tilt),
            ry = 42 * frontScale,
            dx = (logLength - l.depth) * 0.53,
            dy = -(logLength - l.depth) * 0.39;
          const q = Math.atan2(ry * dx, -rr * dy),
            arc = Array.from({ length: 41 }, (_, i) => q + (i * Math.PI) / 40),
            rect = arc
              .map((t) => ({
                x: rightFace.x + rr * Math.cos(t),
                y: rightFace.y + ry * Math.sin(t),
              }))
              .concat(
                arc.map((t) => ({
                  x: rightFace.x + dx - rr * Math.cos(t),
                  y: rightFace.y + dy - ry * Math.sin(t),
                })),
              );
          return (
            <>
              <polygon
                points={points(rect)}
                fill={skin(l)}
                stroke={border(l)}
                strokeWidth="2"
              />
              <polygon points={points(rect)} fill="url(#clay-fleck)" />
            </>
          );
        })()}
      </g>
      <g
        transform={`translate(${rightFace.x} ${rightFace.y}) scale(${frontScale})`}
      >
        <ellipse
          cx="4.8"
          cy="-2"
          rx={42 * Math.hypot(1, l.tilt)}
          ry="42"
          fill={border(l)}
        />
        <Face l={l} side="stump" />
      </g>
      <rect
        data-clay-wafer-edge=""
        data-thickness={wafer}
        x={x - Math.abs(sx) * 42 * frontScale - 2}
        y={y - 42 * frontScale}
        width={
          2 * Math.abs(sx) * 42 * frontScale +
          4 +
          wafer * frontScale * Math.sqrt(Math.max(0, 1 - sx * sx))
        }
        height={84 * frontScale}
        rx={Math.max(3, Math.abs(sx) * frontScale * 42)}
        fill={border(l)}
      />
      <g
        data-clay-slice=""
        transform={`translate(${x} ${y}) scale(${frontScale * sx} ${frontScale})`}
      >
        <ellipse
          cx="2.2"
          cy="1.6"
          rx={42 * Math.hypot(1, l.tilt)}
          ry="42"
          fill={border(l)}
        />
        <Face l={l} side="slice" />
      </g>
    </g>
  );
}
