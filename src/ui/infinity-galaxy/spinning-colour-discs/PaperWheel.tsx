import { useId } from 'react';
import {
  at,
  centre,
  crank,
  crankRadius,
  film,
  fixed,
  mixPaint,
  paint,
  poles,
  radius,
  rays,
  reflectance,
  seam,
  sector,
  stock,
  tabRadius,
  target,
  turn,
  type Dancer,
  type Job,
  type Paper,
  type Point,
} from './optics';
import dancers from './dancers.webp';
export function Badge({
  dancer,
  x,
  y,
  r,
  color,
  kind,
}: {
  dancer: Dancer;
  x: number;
  y: number;
  r: number;
  color: string;
  kind: string;
}) {
  const star = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI) / 12 - Math.PI / 2,
      rr = i % 2 ? r * 0.79 : r;
    return `${rr * Math.cos(a)},${rr * Math.sin(a)}`;
  }).join(' ');
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-disc-badge={kind}
      data-color={color}
    >
      {dancer === 'fox' ? (
        <polygon
          points={star}
          fill={color}
          stroke="#f0d398"
          strokeWidth="1.7"
        />
      ) : (
        <path
          d={`M${r * 0.55} ${-r * 0.84}A${r} ${r} 0 1 0 ${r * 0.74} ${r * 0.67}Q${-r * 0.49} ${r * 0.32} ${r * 0.55} ${-r * 0.84}Z`}
          fill={color}
          stroke="#efe6bb"
          strokeWidth="1.7"
        />
      )}
    </g>
  );
}
const cast = {
  fox: { cell: 0, foot: { x: 149, y: 313 }, chest: { x: 164, y: 128 } },
  moth: { cell: 320, foot: { x: 160, y: 313 }, chest: { x: 163, y: 126 } },
};
export function Performer({
  dancer,
  foot,
  size,
  color,
  kind,
}: {
  dancer: Dancer;
  foot: Point;
  size: number;
  color: string;
  kind: string;
}) {
  const p = cast[dancer],
    s = size / 320,
    x = foot.x - p.foot.x * s,
    y = foot.y - p.foot.y * s;
  return (
    <g data-disc-dancer={dancer} data-foot-x={foot.x} data-foot-y={foot.y}>
      <svg
        x={x}
        y={y}
        width={size}
        height={size}
        viewBox={`${p.cell} 0 320 320`}
        overflow="hidden"
      >
        <image href={dancers} width="640" height="320" />
      </svg>
      <Badge
        dancer={dancer}
        kind={kind}
        x={x + p.chest.x * s}
        y={y + p.chest.y * s}
        r={27 * s}
        color={color}
      />
    </g>
  );
}
function Sheet({ g, side, clip }: { g: Job; side: Paper; clip: string }) {
  const origin = side === 'bright' ? seam(g) : fixed(g),
    inks = stock(g.pair, side);
  return (
    <g
      data-disc-paper={side}
      data-origin={origin}
      data-base={paint(g.dancer, inks.base)}
      data-accent={paint(g.dancer, inks.accent)}
      clipPath={`url(#${clip})`}
    >
      <circle
        data-disc-sheet=""
        cx={centre.x}
        cy={centre.y}
        r={radius}
        fill={paint(g.dancer, inks.base)}
      />
      {rays(side).map(([a, b], i) => (
        <path
          key={i}
          data-disc-ray={i}
          data-from={a}
          data-to={b}
          d={sector(origin + a * turn, origin + b * turn)}
          fill={paint(g.dancer, inks.accent)}
        />
      ))}
    </g>
  );
}
function Arrow({ points }: { points: Point[] }) {
  const path = 'M' + points.map((p) => p.x + ' ' + p.y).join('L'),
    last = points.at(-1),
    pre = points.at(-2);
  if (!last || !pre) return null;
  return (
    <g data-disc-arrow="" pointerEvents="none">
      {['#573e34', '#ffebb1'].map((col, i) => (
        <g
          key={col}
          stroke={col}
          strokeWidth={i ? 3 : 6.5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={path} strokeDasharray="4.3 4.5" />
          <path
            transform={`translate(${last.x} ${last.y}) rotate(${(Math.atan2(last.y - pre.y, last.x - pre.x) * 180) / Math.PI})`}
            d="M-10-5 0 0-10 5"
          />
        </g>
      ))}
    </g>
  );
}
export function Wheel({
  g,
  held = null,
  cue = false,
}: {
  g: Job;
  held?: string | null;
  cue?: boolean;
}) {
  const root = useId(),
    a = fixed(g),
    b = seam(g),
    opacity = film(g.omega),
    lip = at(b, tabRadius),
    driver = at(crank(g), crankRadius),
    mix = mixPaint(g.dancer, g.pair, g.fraction);
  const direction = reflectance(g.pair, g.fraction) > target(g.dancer) ? -1 : 1;
  return (
    <g
      data-disc-wheel=""
      data-fraction={g.fraction}
      data-pair={g.pair}
      data-shaft={g.shaft}
      data-omega={g.omega}
      data-film={opacity}
    >
      <defs>
        <clipPath id={root + 'a'}>
          <path data-disc-sector="bright" d={sector(a, b)} />
        </clipPath>
        <clipPath id={root + 'b'}>
          <path data-disc-sector="dark" d={sector(b, a + turn)} />
        </clipPath>
      </defs>
      <ellipse
        cx="314"
        cy="199"
        rx="110"
        ry="107"
        fill="#152e30"
        opacity=".52"
      />
      <circle
        cx={centre.x}
        cy={centre.y}
        r="108"
        fill="#956d46"
        stroke="#48392f"
        strokeWidth="2"
      />
      <circle
        cx={centre.x}
        cy={centre.y}
        r="103.5"
        fill="#ebcf94"
        stroke="#77593f"
        strokeWidth="2"
      />
      <Sheet g={g} side="dark" clip={root + 'b'} />
      <Sheet g={g} side="bright" clip={root + 'a'} />
      <g opacity={1 - opacity} data-disc-slits="">
        <g
          data-disc-fold="fixed"
          transform={`translate(${centre.x} ${centre.y}) rotate(${(a * 180) / Math.PI})`}
        >
          <path
            d="M75 0Q91 0 100-4l6 1-3 6-14 3Z"
            fill={paint(g.dancer, stock(g.pair, 'dark').base)}
            stroke="#685043"
            strokeWidth="1.3"
          />
          <path
            d="M92 1q8-1 12-4"
            fill="none"
            stroke="#f4dba4"
            strokeWidth="1.3"
          />
        </g>
        <path
          data-disc-slit="fixed"
          d={`M310 193L${at(a, 100).x} ${at(a, 100).y}`}
          stroke="#503c37"
          strokeWidth="2.2"
        />
        <path
          data-disc-slit="free"
          d={`M310 193L${at(b, 100).x} ${at(b, 100).y}`}
          stroke="#64483d"
          strokeWidth="2.8"
        />
        <g
          data-disc-lip=""
          transform={`translate(${lip.x} ${lip.y}) rotate(${(b * 180) / Math.PI})`}
        >
          <path
            d="M-18-8q9 3 14-4l11 1q8 6 1 14h-12l-14 3Z"
            fill="#f3d9a1"
            stroke="#795333"
            strokeWidth="2"
          />
          <path d="M-8-4v12m4-13v10" stroke="#b48b60" strokeWidth="1.3" />
          <circle r="2.2" fill="#aa7146" />
        </g>
      </g>
      <circle
        data-disc-film=""
        cx="310"
        cy="193"
        r={radius}
        fill={mix}
        opacity={opacity}
      />
      {opacity > 0 && (
        <path
          data-disc-glint=""
          d="M295 91q12-2 26 0"
          fill="none"
          stroke="#f1d7a7"
          strokeWidth="2"
          opacity=".49"
          transform={`rotate(${((g.shaft / 14) * 180) / Math.PI} 310 193)`}
        />
      )}
      <circle
        cx="310"
        cy="193"
        r="13"
        fill="#a47744"
        stroke="#62442e"
        strokeWidth="2"
      />
      <circle cx="310" cy="193" r="7" fill="#f1cf8a" />
      <g
        data-disc-crank=""
        data-handle={g.handle}
        data-engaged={held === 'drive'}
        opacity={held === 'drive' ? 1 : 1 - 0.18 * opacity}
      >
        <path
          d={`M310 193L${driver.x} ${driver.y}`}
          stroke="#6b4d35"
          strokeWidth="6.5"
        />
        <path
          d={`M310 193L${driver.x} ${driver.y}`}
          stroke="#d4ab72"
          strokeWidth="3.6"
        />
        <circle
          cx={driver.x}
          cy={driver.y}
          r="10.5"
          fill="#b87942"
          stroke="#68412e"
          strokeWidth="2"
        />
        <circle cx={driver.x - 1} cy={driver.y - 1} r="5.6" fill="#e1ae6d" />
      </g>
      {cue && opacity === 0 && (
        <Arrow
          points={Array.from({ length: 20 }, (_, i) =>
            Math.abs(reflectance(g.pair, g.fraction) - target(g.dancer)) <=
            0.046
              ? at(crank(g) + (i / 19) * 1.15, crankRadius)
              : at(b + ((direction * i) / 19) * 0.83, tabRadius),
          )}
        />
      )}
    </g>
  );
}
export function MatchGauge({ g }: { g: Job }) {
  const t = target(g.dancer),
    v = reflectance(g.pair, g.fraction),
    x = (q: number) => 446 + q * 115,
    y = 326;
  return (
    <g data-disc-gauge="">
      <path
        d="M445 326h118"
        stroke="#243e3c"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path d="M446 326h115" stroke="#f0dca9" strokeWidth="3" />
      <circle cx="445" cy={y} r="5" fill={poles[g.dancer][0]} />
      <circle cx="562" cy={y} r="5" fill={poles[g.dancer][1]} />
      <path
        data-disc-goal-mark=""
        d="M-5-7 0 0 5-7Z"
        transform={`translate(${x(t)} ${y - 3})`}
        fill="#fff1bc"
        stroke="#513e34"
      />
      <path
        data-disc-mix-mark=""
        d="M-5 7 0 0 5 7Z"
        transform={`translate(${x(v)} ${y + 3})`}
        fill="#edb66f"
        stroke="#513e34"
      />
    </g>
  );
}
