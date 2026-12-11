import { hitch, position, tracks } from './rails';
import type { Point, Pose, Siding, Wagon } from './rails';
const xy = (p: Point) => `${p.x},${p.y}`;
export function Load({ kind }: { kind: Wagon }) {
  return (
    <g data-rail-load={kind} strokeLinejoin="round" strokeLinecap="round">
      {kind === 'berries' ? (
        <>
          <path
            d="M-17 1Q-15 -28 0 -25Q15 -25 18 2"
            fill="none"
            stroke="#755536"
            strokeWidth="3.2"
          />
          {[
            [-9, -9],
            [-1, -13],
            [9, -8],
            [-1, -5],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <path
                d="M-6 0Q-7 -6 -2 -5Q0 -7 4 -5Q10 -3 5 4L0 9Q-6 5 -6 0Z"
                fill="#d95643"
                stroke="#783f34"
                strokeWidth="1.5"
              />
              <path d="m-4 -5 3 2 3 -5 1 4 4 1 -6 2Z" fill="#587752" />
              <path
                d="M-2 0v1m4 0v1m-2 2v1"
                stroke="#f8c384"
                strokeWidth="1.4"
              />
            </g>
          ))}
          <path
            d="M-19 -3Q0 3 19 -3L15 10Q0 14 -14 10Z"
            fill="#c59050"
            stroke="#705136"
            strokeWidth="2"
          />
          <path
            d="m-12 0 2 8m5 -7 1 9m5 -8v8m6 -9 -1 8m6 -9 -2 7M-16 4q16 5 33 -1"
            stroke="#e9b86c"
            strokeWidth="1.8"
            fill="none"
          />
        </>
      ) : (
        <>
          <path
            d="M9 -11Q26 -21 23 -6Q20 4 10 3"
            fill="none"
            stroke="#455b52"
            strokeWidth="4.3"
          />
          <path
            d="M-12 -7Q-19 -6 -25 -15Q-22 1 -12 4Z"
            fill="#86b9ae"
            stroke="#3b625a"
            strokeWidth="2"
          />
          <path
            d="M-10 -13Q-18 -9 -14 3Q-12 11 0 12Q15 12 16 1Q18 -8 10 -13Z"
            fill="#76acaa"
            stroke="#355957"
            strokeWidth="2.1"
          />
          <path
            d="M-12 -12Q-10 -18 0 -18Q11 -18 13 -12Z"
            fill="#b9cbb4"
            stroke="#3c635c"
            strokeWidth="1.8"
          />
          <circle
            cy="-20"
            r="3"
            fill="#cf9955"
            stroke="#705c3c"
            strokeWidth="1.4"
          />
          <path
            d="M-10 -4Q-4 -8 3 -5M-9 5Q-4 9 2 8"
            stroke="#cce4ce"
            strokeWidth="2.1"
            fill="none"
          />
        </>
      )}
    </g>
  );
}
function Wheel({ x, spin }: { x: number; spin: number }) {
  return (
    <g transform={`translate(${x} -6) rotate(${spin})`}>
      <circle r="6" fill="#394748" stroke="#ccad76" strokeWidth="1.8" />
      <path d="M-4 0h8M0 -4v8" stroke="#b6beb1" strokeWidth="1.5" />
      <circle r="1.8" fill="#d3a763" />
    </g>
  );
}
export function Car({
  p,
  load,
  attached,
  spin = 0,
  parked,
}: {
  p: Pose;
  load?: Wagon;
  attached?: boolean;
  spin?: number;
  parked?: Siding;
}) {
  return (
    <g
      transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}
      data-rail-engine={load ? undefined : ''}
      data-rail-wagon={load}
      data-rail-attached={load ? !!attached : undefined}
      data-rail-parked={parked}
    >
      {(['front', 'rear'] as const).map((end) => (
        <g
          key={end}
          data-rail-hitch={end}
          transform={`translate(${end === 'front' ? -27 : 27} -10)`}
        >
          <path
            d={end === 'front' ? 'M9 0H1L-2 -3' : 'M-9 0H-1l2 -3'}
            fill="none"
            stroke="#464a42"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle r="2.2" fill="#e1bd78" stroke="#514d40" strokeWidth="1" />
        </g>
      ))}
      {load ? (
        <>
          <path
            d="M-22 -20h44l-3 11h-36Z"
            fill={load === 'berries' ? '#9c7044' : '#687f76'}
            stroke="#524c40"
            strokeWidth="2.2"
          />
          <g transform="translate(0 -29)">
            <Load kind={load} />
          </g>
          <path
            d="M-22 -21q22 3 44 0v5h-44Z"
            fill="#d5aa6b"
            stroke="#705b41"
            strokeWidth="1.5"
          />
        </>
      ) : (
        <>
          <path
            d="M-22 -15q-4 -9 3 -13h23v14Z"
            fill="#a74d3e"
            stroke="#53453b"
            strokeWidth="2"
          />
          <path
            d="m-18 -28 -2 -12h8l-1 12Z"
            fill="#3c4b48"
            stroke="#493f33"
            strokeWidth="1.6"
          />
          <path
            d="M-22 -40h12v4h-12Z"
            fill="#c79b5a"
            stroke="#594d39"
            strokeWidth="1.3"
          />
          <path
            d="M3 -15v-25h17v26Z"
            fill="#57877e"
            stroke="#3a5550"
            strokeWidth="2"
          />
          <rect
            x="7"
            y="-35"
            width="9"
            height="9"
            rx="1"
            fill="#f3d9a1"
            stroke="#536660"
          />
          <path
            d="M0 -40q11 -5 23 0v3H0Z"
            fill="#83543f"
            stroke="#473c35"
            strokeWidth="1.7"
          />
          <path
            d="M-22 -17h45v7h-45Z"
            fill="#aa5b42"
            stroke="#584632"
            strokeWidth="2"
          />
          <path d="M-14 -26v9m11 -9v9" stroke="#e5b46e" strokeWidth="2" />
        </>
      )}
      <Wheel x={-14} spin={spin} />
      <Wheel x={14} spin={spin} />
      {!load && (
        <path
          d="M-14 -6h28"
          stroke="#c6ad83"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
export function Link({ a, b, index }: { a: Pose; b: Pose; index: number }) {
  const front = hitch(a, 'rear'),
    back = hitch(b, 'front');
  return (
    <g data-rail-link={index}>
      <line
        x1={front.x}
        y1={front.y}
        x2={back.x}
        y2={back.y}
        stroke="#574837"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle
        cx={(front.x + back.x) / 2}
        cy={(front.y + back.y) / 2}
        r="3.4"
        fill="#edc16c"
        stroke="#735d3f"
        strokeWidth="1.3"
      />
    </g>
  );
}
function Ties({ side }: { side: Siding }) {
  const end = tracks[side].at(-1)?.s ?? 0;
  const distances = Array.from(
    { length: Math.floor(end / 12) + 1 },
    (_, i) => i * 12,
  ).filter((s) => side === 'berries' || s > 208);
  return (
    <g>
      {distances.map((s) => {
        const p = position(side, s);
        return (
          <path
            key={s}
            transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}
            d="M0 -7v14"
            stroke="#927753"
            strokeWidth="4"
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
}
export function YardTrack({ side }: { side: Siding }) {
  return (
    <g>
      {(['berries', 'tea'] as const).map((s) => (
        <g key={s}>
          <polyline
            data-rail-track={s}
            points={tracks[s].map(xy).join(' ')}
            fill="none"
            stroke="none"
          />
          <polyline
            points={(s === 'berries' ? tracks[s] : tracks[s].slice(1))
              .map(xy)
              .join(' ')}
            stroke="#bcb9a5"
            strokeWidth="14"
            opacity=".8"
            fill="none"
          />
          <Ties side={s} />
          {[-3.4, 3.4].map((d) => (
            <polyline
              key={d}
              points={tracks[s]
                .map((v) => {
                  const a = (position(s, v.s).angle * Math.PI) / 180;
                  return xy({
                    x: v.x - d * Math.sin(a),
                    y: v.y + d * Math.cos(a),
                  });
                })
                .join(' ')}
              fill="none"
              stroke="#515b55"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
          ))}
          <g transform={`translate(562 ${s === 'berries' ? 134 : 293})`}>
            <path d="M0 -2v-13" stroke="#604d38" strokeWidth="4" />
            <path
              d="M-6 -15h12"
              stroke="#b36b51"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </g>
        </g>
      ))}
      <g data-rail-points={side}>
        <path
          d={
            side === 'berries'
              ? 'M256 223Q277 221 302 211'
              : 'M256 221Q277 223 302 232'
          }
          fill="none"
          stroke="#f3cd73"
          strokeWidth="4"
        />
        <path d="M278 230v17" stroke="#6b7060" strokeWidth="2" />
        <ellipse cx="273" cy="252" rx="12" ry="5" fill="#8a8268" />
        <path
          data-rail-lever=""
          d={side === 'berries' ? 'M273 249 264 232' : 'M273 249 281 263'}
          stroke="#45574e"
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <circle
          cx={side === 'berries' ? 264 : 281}
          cy={side === 'berries' ? 232 : 263}
          r="6"
          fill="#bc694a"
          stroke="#674a37"
          strokeWidth="2"
        />
      </g>
    </g>
  );
}
export function MeadowTrack() {
  return (
    <g>
      <path d="M0 275H600" stroke="#aba894" strokeWidth="15" />
      {Array.from({ length: 48 }, (_, i) => (
        <path
          key={i}
          d={`M${i * 13} 268l-1 14`}
          stroke="#98774e"
          strokeWidth="4"
        />
      ))}
      <path
        d="M0 272H600M0 278H600"
        stroke="#52605a"
        fill="none"
        strokeWidth="2.4"
      />
    </g>
  );
}
export function HookDetail({ p, closed }: { p: Point; closed: boolean }) {
  const dx = closed ? 0 : 4;
  return (
    <g
      data-rail-closeup={closed ? 'closed' : 'open'}
      transform={`translate(${p.x} ${p.y})`}
      strokeLinejoin="round"
    >
      <path
        d="m0 -5 -8 -29H9Z"
        fill="#fff1cd"
        stroke="#7b715a"
        strokeWidth="1.5"
      />
      <rect
        x="-32"
        y="-55"
        width="64"
        height="30"
        rx="13"
        fill="#fff0ca"
        stroke="#7b715a"
        strokeWidth="2"
      />
      <path
        d={`M-24 -38h${20 - dx}v-7`}
        stroke="#617c75"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d={`M24 -42H${2 + dx}v7`}
        stroke="#9e6849"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {closed && (
        <path
          d="M-3 -47v12h6v-12Z"
          fill="#e2b55b"
          stroke="#846936"
          strokeWidth="1.7"
        />
      )}
    </g>
  );
}
