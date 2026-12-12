import { useId } from 'react';
import {
  CY,
  face,
  pointString,
  quantity,
  radius,
  type Batch,
  type Dish,
  type Grain,
  type P,
} from './cream';
import dasher from './dasher.webp';
export function Library() {
  return (
    <defs>
      <linearGradient id="butter-wood" x2=".83" y2="1">
        <stop stopColor="#985b2d" />
        <stop offset=".18" stopColor="#e9b86c" />
        <stop offset=".5" stopColor="#cd9052" />
        <stop offset=".83" stopColor="#e4b773" />
        <stop offset="1" stopColor="#ac6b38" />
      </linearGradient>
      <radialGradient id="butter-cream" cx=".40" cy=".29" r=".82">
        <stop stopColor="#fff5c8" />
        <stop offset=".62" stopColor="#f4e3b2" />
        <stop offset="1" stopColor="#ddc794" />
      </radialGradient>
      <radialGradient id="butter-fat" cx=".32" cy=".25" r=".86">
        <stop stopColor="#fff9cd" />
        <stop offset=".6" stopColor="#f2dfa0" />
        <stop offset="1" stopColor="#d2af71" />
      </radialGradient>
      <radialGradient id="butter-grain" cx=".32" cy=".20" r=".90">
        <stop stopColor="#fff1a7" />
        <stop offset=".44" stopColor="#f9d363" />
        <stop offset="1" stopColor="#dda13f" />
      </radialGradient>
    </defs>
  );
}
export function Motif({
  dish,
  pressed = false,
}: {
  dish: Dish;
  pressed?: boolean;
}) {
  const edge = pressed ? '#b47a2c' : '#71482e',
    centre = pressed ? '#eabb50' : '#a66b3c',
    hi = pressed ? '#ffeb98' : '#e9bd7a';
  return (
    <g stroke={edge} strokeWidth=".66" strokeLinejoin="round">
      {dish === 'flower' ? (
        <>
          {Array.from({ length: 7 }, (_, i) => (
            <ellipse
              key={i}
              cx="0"
              cy="-3.6"
              rx="1.75"
              ry="3"
              transform={`rotate(${(i * 360) / 7})`}
              fill={hi}
            />
          ))}
          <circle r="2" fill={centre} />
        </>
      ) : (
        <>
          <path d="M-3.8 5.3 4-5.8" fill="none" strokeWidth="1.2" />
          {[0, 1, 2, 3].map((i) => (
            <g
              key={i}
              transform={`translate(${-2.1 + i * 1.55} ${3.5 - i * 2.15}) rotate(31)`}
            >
              <path
                d="M0 0Q-4.6-.4-4.1-3.4Q-1.6-3.2 0 0ZM0 0Q3.5-.3 3.8-3.4Q1.5-2.9 0 0Z"
                fill={hi}
              />
            </g>
          ))}
        </>
      )}
    </g>
  );
}
export function Glob({
  g,
  cx = 0,
  cy = 0,
  soft = false,
}: {
  g: Grain;
  cx?: number;
  cy?: number;
  soft?: boolean;
}) {
  const r = radius(g);
  return (
    <g
      data-butter-grain=""
      data-ids={g.ids.join(',')}
      data-mass={g.ids.length}
      data-x={g.x}
      data-y={g.y}
      transform={`translate(${g.x - cx} ${g.y - cy})`}
    >
      <circle
        data-butter-fat=""
        r={r}
        fill={g.ids.length === 1 ? 'url(#butter-fat)' : 'url(#butter-grain)'}
        stroke={g.ids.length === 1 ? '#b29962' : soft ? '#ce9e43' : '#8c5c28'}
        strokeWidth={soft ? 0.4 : 0.9}
      />
      {g.ids.length > 1 &&
        g.ids.map((id, i) => {
          const a = i * ((2 * Math.PI) / g.ids.length) + 0.27;
          return (
            <ellipse
              key={id}
              cx={Math.cos(a) * r * 0.47}
              cy={Math.sin(a) * r * 0.42}
              rx={r * 0.29}
              ry={r * 0.23}
              fill={i % 2 ? '#f4c656' : '#ffeb91'}
            />
          );
        })}
      <path
        d={`M${-0.6 * r} ${-0.08 * r}q${r * 0.06} ${-r * 0.58} ${r * 0.63} ${-r * 0.56}`}
        fill="none"
        stroke="#fff1b7"
        strokeWidth={r * 0.21}
        strokeLinecap="round"
      />
    </g>
  );
}
export function Basin({ empty }: { empty: boolean }) {
  return (
    <g>
      <rect
        x="181"
        y="112"
        width="325"
        height="210"
        rx="76"
        fill="#765238"
        opacity=".27"
      />
      <rect
        x="180"
        y="103"
        width="322"
        height="212"
        rx="67"
        fill="url(#butter-wood)"
        stroke="#79502f"
        strokeWidth="3"
      />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={`M${213 + i * 31} 293 l-3 15`}
          fill="none"
          stroke="#905c38"
          strokeWidth="3"
        />
      ))}
      <rect
        x="191"
        y="109"
        width="300"
        height="193"
        rx="52"
        fill={empty ? '#c5b495' : 'url(#butter-cream)'}
        stroke="#a47c4c"
        strokeWidth="3"
      />
      <path
        d="M218 120Q233 112 259 112H414"
        fill="none"
        stroke="#fff4c9"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {empty && (
        <path
          d="M213 277L457 138M229 291L477 150M307 292L483 193M208 148L440 288M210 182L397 293M277 118L480 240"
          stroke="#968669"
          opacity=".35"
          strokeWidth="2"
        />
      )}
    </g>
  );
}
export function Paddle({ p }: { p: P }) {
  return (
    <g
      data-butter-paddle=""
      data-x={p.x}
      data-y={p.y}
      transform={`translate(${p.x} ${p.y})`}
    >
      <ellipse rx="23" ry="11" cy="3" fill="#846631" opacity=".21" />
      <svg
        x="-22"
        y="-80"
        width="44"
        height="66"
        viewBox="0 0 250 245"
        preserveAspectRatio="none"
        overflow="hidden"
      >
        <image href={dasher} width="250" height="420" />
      </svg>
      <svg
        x="-22"
        y="-14.4"
        width="44"
        height="30"
        viewBox="0 244 250 176"
        preserveAspectRatio="none"
        overflow="hidden"
      >
        <image href={dasher} width="250" height="420" />
      </svg>
    </g>
  );
}
export function Pat({ x, side }: { x: number; side: 'left' | 'right' }) {
  const s = side === 'left' ? 1 : -1;
  const edge = [
    { x: face(side, x, 145), y: 145 },
    { x, y: CY },
    { x: face(side, x, 275), y: 275 },
  ] as const;
  const wood = [
    ...edge,
    { x: edge[2].x - s * 12, y: 278 },
    { x: x - s * 18, y: 231 },
    { x: x - s * 18, y: 190 },
    { x: edge[0].x - s * 12, y: 142 },
  ];
  return (
    <g data-butter-face={side} data-x={x}>
      <polygon
        points={pointString(wood)}
        fill="url(#butter-wood)"
        stroke="#795130"
        strokeWidth="2"
      />
      <polyline
        data-butter-inner-edge=""
        points={pointString(edge)}
        stroke="#f8d898"
        fill="none"
        strokeWidth="2"
      />
      <g transform={`translate(${x} 210) scale(${s} 1)`}>
        <path
          d="M-9-10H-25Q-39-9-39 0T-25 10H-9Z"
          fill="url(#butter-wood)"
          stroke="#815634"
          strokeWidth="2"
        />
        <path
          d="M-33-3Q-24-6-15-4"
          stroke="#f7cf8e"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
export function Jug({ t }: { t: Batch }) {
  return (
    <g
      transform="translate(530 303)"
      data-butter-jug=""
      data-milk={quantity(t.milk)}
    >
      <path
        d="M14-20Q42-27 30-3Q26 6 16 7"
        fill="none"
        stroke="#8ca1a1"
        strokeWidth="6"
      />
      <path
        d="M-20-24Q-30-31-30-35L-17-31H13Q19-29 17-22L21 23Q17 31-15 29Q-22 26-21 20Z"
        fill="#b9d1cf"
        fillOpacity=".75"
        stroke="#788c85"
        strokeWidth="2"
      />
      {t.phase !== 'churn' && (
        <>
          <path d="M-18-11Q0-8 15-11L18 23Q4 29-17 24Z" fill="#f3e5b7" />
          {t.milk.map((g, i) => (
            <circle
              key={g.ids[0]}
              data-butter-drained={g.ids.join(',')}
              cx={-13 + (i % 6) * 5}
              cy={-5 + Math.floor(i / 6) * 7}
              r="1.8"
              fill="#d2b778"
            />
          ))}
        </>
      )}
      <path
        d="M-17-26Q-1-30 14-26M-15-16L-15 14"
        stroke="#fffbe0"
        strokeWidth="2"
        fill="none"
      />
    </g>
  );
}
export function PatPrint({
  t,
  inside = false,
}: {
  t: Batch;
  inside?: boolean;
}) {
  const id = useId(),
    path = pointString(t.hull);
  return (
    <g
      data-butter-pat=""
      data-quantity={quantity(t.grains)}
      data-origin-x={t.origin.x}
      data-origin-y={t.origin.y}
    >
      <defs>
        <clipPath id={id}>
          <polygon points={path} />
        </clipPath>
      </defs>
      <polygon
        points={path}
        transform="translate(0 2.4)"
        fill="#c69342"
        stroke="#ae7834"
        strokeWidth=".7"
      />
      <polygon
        data-butter-outline=""
        points={path}
        fill="url(#butter-grain)"
        stroke="#d3a14e"
        strokeWidth=".6"
      />
      <g clipPath={`url(#${id})`}>
        <g opacity={inside ? 1 : 0.27}>
          {t.grains.map((g) => (
            <Glob key={g.ids[0]} g={g} cx={t.origin.x} cy={t.origin.y} soft />
          ))}
        </g>
        {!inside &&
          t.marks.map((m, i) => (
            <g
              key={i}
              data-butter-print={i}
              data-x={m.x}
              data-y={m.y}
              data-angle={m.angle}
              transform={`translate(${m.x} ${m.y}) rotate(${m.angle})`}
            >
              <Motif dish={t.dish} pressed />
            </g>
          ))}
      </g>
    </g>
  );
}
export function Die({ dish, p, angle }: { dish: Dish; p: P; angle: number }) {
  return (
    <g
      data-butter-die=""
      data-x={p.x}
      data-y={p.y}
      transform={`translate(${p.x} ${p.y}) rotate(${angle})`}
    >
      <circle r="20" cy="3" fill="#8e613b" />
      <circle
        r="20"
        fill="url(#butter-wood)"
        stroke="#795132"
        strokeWidth="2"
      />
      <g transform="scale(2.1)">
        <Motif dish={dish} />
      </g>
    </g>
  );
}
export function Arrow({ p, dx, dy }: { p: P; dx: number; dy: number }) {
  const a = Math.atan2(dy, dx),
    l = Math.hypot(dx, dy);
  const d = `M0 0Q${l / 2} -8 ${l} 0l-11 -7m11 7 -12 4`;
  return (
    <g
      data-butter-cue=""
      transform={`translate(${p.x} ${p.y}) rotate(${(a * 180) / Math.PI})`}
      pointerEvents="none"
    >
      <path
        d={d}
        fill="none"
        stroke="#594625"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={d}
        stroke="#ffed99"
        fill="none"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle r="3.7" fill="#ffefb3" />
    </g>
  );
}
