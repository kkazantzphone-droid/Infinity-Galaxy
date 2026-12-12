import type { ReactNode } from 'react';
import {
  faces,
  sides,
  geometry,
  goals,
  project,
  roll,
  blank,
  initial,
  orient,
  type Pose,
  type Face,
  type Page,
  type Goal,
  type Point,
  type Stamp,
} from './rolling';
import wood from './wood.webp';
import studio from './studio.webp';
const blocks: Record<Face, string> = {
  boat: 'M-40 12H40L29 32H-26ZM-4 -36V6H-33ZM2 -34L34 7H2ZM-34 36Q-25 43 -16 36Q-7 43 2 36Q11 43 20 36Q29 43 38 36V40Q29 48 20 41Q11 48 2 41Q-7 48 -16 41Q-25 48 -34 41Z',
  leaf: 'M-28 25Q-44 -9 -6 -26Q15 -38 36 -37Q36 -15 29 4Q13 37 -17 29L-29 40L-34 35L-18 20L19 -21L-7 -1L-14 -15L-12 5Z',
  sun: 'M-14 0A14 14 0 1 0 14 0A14 14 0 1 0 -14 0ZM-4 -38H4L3 -21H-3ZM-4 38H4L3 21H-3ZM-38 -4V4L-21 3V-3ZM38 -4V4L21 3V-3ZM-30 -24L-24 -30L-14 -18L-18 -14ZM30 -24L24 -30L14 -18L18 -14ZM-30 24L-24 30L-14 18L-18 14ZM30 24L24 30L14 18L18 14Z',
  star: 'M0 -39L10 -12L39 -12L16 6L25 35L0 18L-25 35L-16 6L-39 -12L-10 -12Z',
  fish: 'M-23 -4Q0 -30 36 -1Q7 30 -23 7L-40 22V-20ZM17 -7A4 4 0 1 0 25 -7A4 4 0 1 0 17 -7Z',
  moon: 'M21 -34Q6 -29 2 -12Q-5 15 26 22Q13 40 -10 32Q-35 22 -33 -5Q-29 -31 -5 -36Q6 -39 21 -34Z',
};
const M = (m: number[]) =>
  'matrix(' + m.map((v) => +v.toFixed(5)).join(' ') + ')';
export function Ink({ face }: { face: Face }) {
  return (
    <path
      d={blocks[face]}
      data-cube-ink={face}
      fill={sides[face].ink}
      fillRule="evenodd"
    />
  );
}
export function FaceIcon({ face }: { face: Face }) {
  return (
    <svg viewBox="-48 -48 96 96" aria-hidden="true">
      <Ink face={face} />
    </svg>
  );
}
export function Guest({ goal }: { goal: Goal }) {
  return (
    <svg
      viewBox={goal === 'boat' ? '308 13 119 117' : '459 5 129 126'}
      aria-hidden="true"
    >
      <image href={studio} width="600" height="400" />
    </svg>
  );
}
export function Cube({ pose, lift = 0 }: { pose: Pose; lift?: number }) {
  const p: Pose = {
    ...pose,
    centre: [pose.centre[0], pose.centre[1], pose.centre[2] + lift],
  };
  return (
    <g
      data-cube-puppet=""
      data-centre={p.centre.join(',')}
      data-axes={JSON.stringify(p.axes)}
      data-lift={lift}
    >
      {faces.map((id) => {
        const face = geometry(p, id);
        if (!face.visible) return null;
        return (
          <g
            key={id}
            transform={M(face.matrix)}
            data-cube-face={id}
            data-corners={JSON.stringify(face.corners)}
          >
            <rect
              x="-50"
              y="-50"
              width="100"
              height="100"
              fill={sides[id].colour}
            />
            <image
              href={wood}
              x="-50"
              y="-50"
              width="100"
              height="100"
              opacity=".58"
            />
            <rect
              x="-49"
              y="-49"
              width="98"
              height="98"
              rx="3"
              stroke="#674428"
              strokeWidth="2"
              fill="none"
            />
            <rect
              x="-45"
              y="-45"
              width="90"
              height="90"
              rx="3"
              stroke="#ffdfa1"
              strokeWidth="1.7"
              fill="none"
            />
            <path
              d={blocks[id]}
              transform="translate(1 2)"
              fill="#ffe6aa"
              fillRule="evenodd"
            />
            <Ink face={id} />
          </g>
        );
      })}
    </g>
  );
}
const cellCorners = (x: number, y: number, n = 0.5) =>
  [
    [-n, -n],
    [n, -n],
    [n, n],
    [-n, n],
  ]
    .map(([a = 0, b = 0]) => project([x + a, y + b, 0]).join(','))
    .join(' ');
export function Imprint({ stamp, index }: { stamp: Stamp; index: number }) {
  const ink = geometry(stamp.pose, stamp.face);
  return (
    <g
      data-cube-stamp={stamp.face}
      data-index={index}
      data-cell={stamp.pose.centre.slice(0, 2).join(',')}
      data-corners={JSON.stringify(ink.corners)}
      transform={M(ink.matrix)}
      opacity=".88"
    >
      <Ink face={stamp.face} />
    </g>
  );
}
export function Guide({ goal }: { goal: Goal }) {
  const [dx, dy] = goals[goal],
    start: Point = [323 + (dx ? 20 : -22), dx ? 183 : 191],
    end = project([dx, dy, 0]),
    sx = start[0],
    sy = start[1],
    ex = end[0],
    ey = end[1] - 5,
    bow: Point = [dx ? ex + 17 : ex - 17, sy + 8],
    angle = (Math.atan2(ey - bow[1], ex - bow[0]) * 180) / Math.PI;
  return (
    <g
      data-cube-cue=""
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {['#49341b', '#fff5a8'].map((col, i) => (
        <g key={col} stroke={col} strokeWidth={i ? 4.5 : 9}>
          <path
            d={'M' + sx + ' ' + sy + 'Q' + bow.join(' ') + ' ' + ex + ' ' + ey}
            strokeDasharray="3 7"
          />
          <path
            transform={'translate(' + ex + ' ' + ey + ') rotate(' + angle + ')'}
            d="M-11 -7L0 0L-11 7"
          />
        </g>
      ))}
    </g>
  );
}
export function Board({
  page,
  count,
  pose,
  children,
  final = false,
  lift = 0,
  trail = false,
}: {
  page: Page;
  count: number;
  pose: Pose | null;
  children?: ReactNode;
  final?: boolean;
  lift?: number;
  trail?: boolean;
}) {
  const dest = goals[page.goal],
    short = roll(blank(page.goal), page.goal === 'boat' ? 'east' : 'south')
      .stamps[0];
  return (
    <g data-cube-board={final ? page.goal : 'work'} data-count={count}>
      <polygon
        points={cellCorners(0, 0, 1.547)}
        fill="#9c7d52"
        stroke="#725535"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {[-1, 0, 1].flatMap((y) =>
        [-1, 0, 1].map((x) => (
          <polygon
            key={x + ',' + y}
            data-cube-cell={x + ',' + y}
            points={cellCorners(x, y)}
            fill={
              x === dest[0] && y === dest[1]
                ? '#ffebae'
                : (x + y) % 2 === 0
                  ? '#f8eaca'
                  : '#eddcb6'
            }
            stroke="#ac8b5a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        )),
      )}
      {!final && short && (
        <g
          data-cube-target={page.goal}
          pointerEvents="none"
          transform={M(geometry(short.pose, page.goal).matrix)}
        >
          <rect
            x="-44"
            y="-44"
            width="88"
            height="88"
            rx="8"
            fill="none"
            stroke="#91692f"
            strokeWidth="3"
            strokeDasharray="7 6"
          />
          <path
            d={blocks[page.goal]}
            stroke={sides[page.goal].ink}
            strokeWidth="2.7"
            fill="none"
            fillRule="evenodd"
            opacity=".78"
          />
        </g>
      )}
      {trail && (
        <polyline
          data-cube-route=""
          points={[initial, ...page.stamps.slice(0, count).map((s) => s.pose)]
            .map((p) => project([p.centre[0], p.centre[1], 0]).join(','))
            .join(' ')}
          fill="none"
          stroke="#906d40"
          strokeWidth="2.4"
          strokeDasharray="3 6"
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
      <g pointerEvents="none">
        {page.stamps.slice(0, count).map((s, i) => (
          <Imprint key={i} stamp={s} index={i} />
        ))}
      </g>
      {pose && <Cube pose={pose} lift={lift} />}
      {children}
    </g>
  );
}
export function Receipts({
  page,
  count,
  guest = false,
}: {
  page: Page;
  count: number;
  guest?: boolean;
}) {
  return (
    <div
      className="cube-receipts"
      data-cube-receipts={page.goal}
      aria-hidden="true"
    >
      {guest && <Guest goal={page.goal} />}
      {page.stamps.slice(0, count).map((s, i) => {
        const { u, v } = sides[s.face],
          a = orient(s.pose.axes, u),
          b = orient(s.pose.axes, v);
        return (
          <svg key={i} viewBox="-54 -54 108 108" data-cube-receipt={s.face}>
            <g transform={M([a[0], a[1], b[0], b[1], 0, 0])}>
              <Ink face={s.face} />
            </g>
          </svg>
        );
      })}
    </div>
  );
}
