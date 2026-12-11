import { radius } from './bubbles';
import type { Bubble, Point, Seat, Seed } from './bubbles';
export function Light({
  seed,
  marked = false,
}: {
  seed: Seed;
  marked?: boolean;
}) {
  return (
    <g
      data-bubble-light={marked ? seed : undefined}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {seed === 'sun' ? (
        <>
          <path
            d="m0 -16 3 6 6 -4 0 7 7 0 -4 6 5 4 -8 2 2 7 -7 -3 -4 7 -3 -7 -7 2 1 -7 -7 -2 5 -5 -4 -6 7 0 1 -7 5 4Z"
            fill="#edb85a"
            stroke="#985e38"
            strokeWidth="1.2"
          />
          <circle r="7.5" fill="#ffe986" stroke="#ad793b" strokeWidth="1.1" />
          <circle cx="-2" cy="-2" r="2" fill="#fff6c4" />
        </>
      ) : seed === 'drop' ? (
        <>
          <path
            d="M1 -16Q4 -8 10 -2Q16 6 8 12Q1 19 -8 12Q-15 6 -10 -2Z"
            fill="#74c9e6"
            stroke="#396b94"
            strokeWidth="1.8"
          />
          <path
            d="M-6 7Q-9 2 -3 -5"
            fill="none"
            stroke="#d7f6f7"
            strokeWidth="2.8"
          />
        </>
      ) : (
        <>
          <path
            d="M-2 14Q-2 3 5 -6"
            fill="none"
            stroke="#dce8a4"
            strokeWidth="3.2"
          />
          <path
            d="M0 5Q-16 5 -15 -10Q0 -11 2 1Q3 -13 16 -14Q17 1 4 5Z"
            fill="#add478"
            stroke="#4b7953"
            strokeWidth="1.8"
          />
          <path
            d="m-11 -7 10 10M13 -10 3 3"
            fill="none"
            stroke="#e0e8a4"
            strokeWidth="1.5"
          />
        </>
      )}
    </g>
  );
}
export function Sphere({
  bubble,
  p,
  chosen,
  glow = false,
}: {
  bubble: Bubble;
  p: Point;
  chosen: boolean;
  glow?: boolean;
}) {
  const r = radius(bubble.volume);
  return (
    <g
      data-bubble-id={bubble.id}
      data-bubble-volume={bubble.volume}
      data-bubble-seat={bubble.seat ?? undefined}
      transform={`translate(${p.x} ${p.y})`}
    >
      {chosen && (
        <circle
          r={r + 5}
          fill="none"
          stroke="#f8de90"
          strokeWidth="2"
          strokeDasharray="3.3 5"
        />
      )}
      {glow && (
        <circle
          r={r + 4}
          fill="#f3d982"
          fillOpacity=".14"
          stroke="#e9dd9f"
          strokeOpacity=".56"
          strokeWidth="1.7"
        />
      )}
      <circle
        data-bubble-sphere=""
        r={r}
        fill={glow ? '#b5d393' : '#97dfda'}
        fillOpacity={glow ? 0.23 : 0.25}
        stroke="#d3f0e2"
        strokeWidth="2.3"
      />
      <path
        d={`M${-0.83 * r} ${-0.24 * r}A${r * 0.88} ${r * 0.88} 0 0 1 ${-0.2 * r} ${-0.85 * r}`}
        fill="none"
        stroke="#fff3cd"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d={`M${0.86 * r} ${-0.1 * r}A${r * 0.87} ${r * 0.87} 0 0 1 ${0.15 * r} ${0.86 * r}`}
        fill="none"
        stroke="#ecadbc"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d={`M${-0.67 * r} ${0.54 * r}Q${-0.42 * r} ${0.85 * r} ${-0.13 * r} ${0.8 * r}`}
        fill="none"
        stroke="#a3cbe3"
        strokeWidth="2"
      />
      {bubble.seed && (
        <g transform={`scale(${r / 21})`}>
          <Light seed={bubble.seed} marked />
        </g>
      )}
    </g>
  );
}
export function Feather({ p, angle = -38 }: { p: Point; angle?: number }) {
  return (
    <g
      data-bubble-feather=""
      transform={`translate(${p.x} ${p.y}) rotate(${angle})`}
    >
      <path
        d="M0 0Q-11 -8 -9 -24Q-7 -40 6 -47Q15 -32 10 -21L5 -18L8 -19Q7 -9 0 0Z"
        fill="#d7c6db"
        stroke="#655971"
        strokeWidth="1.8"
      />
      <path
        d="M0 3Q0 -20 7 -42M0 -9l-6 -7m8 0 7 -8m-6 -3 -5 -7"
        fill="none"
        stroke="#977f9d"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </g>
  );
}
export function Nest({
  seat,
  p,
  icon = false,
}: {
  seat: Seat;
  p: Point;
  icon?: boolean;
}) {
  const r = radius(seat === 'small' ? 3.5 : 6.5),
    w = r + 5;
  return (
    <g
      data-bubble-cradle={icon ? undefined : seat}
      transform={`translate(${p.x} ${p.y})`}
    >
      <ellipse cy="8" rx={w + 5} ry="6" fill="#385a50" opacity=".48" />
      <circle
        cy={-r * 0.72}
        r={r}
        stroke="#eddb9c"
        strokeOpacity=".84"
        strokeWidth="1.8"
        fill="none"
        strokeDasharray="3 5"
      />
      <path
        d={`M${-w} -7Q0 3 ${w} -7L${w - 6} 6Q0 17 ${-w + 6} 6Z`}
        fill="#b68e59"
        stroke="#735d47"
        strokeWidth="2"
      />
      <ellipse
        cy="-6"
        rx={w}
        ry="6"
        fill="#9e845e"
        stroke="#e2c99a"
        strokeWidth="2.5"
      />
      <path
        d={`M${-w + 5} 0Q0 11 ${w - 5} 0M${-w + 8} 5Q0 12 ${w - 8} 5`}
        fill="none"
        stroke="#e4bd7d"
        strokeWidth="1.8"
      />
    </g>
  );
}
