import { useId } from 'react';
import {
  feet,
  ids,
  joints,
  pedestal,
  shapes,
  type Placed,
  type Trail,
  type StoneId,
  type Joint,
} from './balance';
export function Badge({ trail }: { trail: Trail }) {
  return trail === 'lake' ? (
    <g fill="none" strokeLinecap="round">
      <path
        d="M-12 0q4-6 8 0t8 0t8 0m-23 6q4-5 8 0t8 0t6 0"
        stroke="#286b79"
        strokeWidth="3.3"
      />
      <circle cx="-4" cy="-7" r="3" fill="#e1ae55" />
    </g>
  ) : (
    <g stroke="#664b57" strokeLinejoin="round" strokeWidth="1.5">
      <path d="m-13 8 10-19 6 9 2-4 9 14z" fill="#a07284" />
      <path d="m-7-3 4-8 5 8-4-2-2 3z" fill="#f3e5b7" stroke="none" />
    </g>
  );
}
export function Piece({
  p,
  place,
  angle = 0,
  grab = false,
  selected = false,
}: {
  p: Placed;
  place: string;
  angle?: number;
  grab?: boolean;
  selected?: boolean;
}) {
  const s = shapes[p.id],
    clip = useId(),
    path = s.points.map((v) => v.x + ',' + v.y).join(' '),
    x0 = Math.min(...s.points.map((v) => v.x)),
    x1 = Math.max(...s.points.map((v) => v.x)),
    k = ids.indexOf(p.id);
  return (
    <g
      transform={'translate(' + p.x + ' ' + p.y + ') rotate(' + angle + ')'}
      data-stones-piece={p.id}
      data-place={place}
      data-x={p.x}
      data-y={p.y}
      data-angle={angle}
    >
      <defs>
        <clipPath id={clip}>
          <polygon points={path} />
        </clipPath>
      </defs>
      {selected && (
        <path
          d={'M' + (x0 - 5) + ' -6v10h12m' + (x1 - x0 - 14) + ' 0h12v-10'}
          stroke="#fff1a7"
          strokeWidth="3.5"
          fill="none"
        />
      )}
      <polygon
        data-stones-shape={p.id}
        points={path}
        fill={s.colours[0]}
        stroke={s.colours[2]}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <g clipPath={'url(#' + clip + ')'} pointerEvents="none">
        <path
          d={
            'M-60-45h118L35 ' +
            (-s.height + 8) +
            ' 16 ' +
            (-s.height + 3) +
            ' -9 ' +
            (-s.height + 6) +
            ' -47 ' +
            (-s.height + 9) +
            'z'
          }
          fill={s.colours[1]}
          opacity=".74"
        />
        <path
          d={'M-60-12-34-6-12-7 11-2 29-8 44-12 64-14V4H-61Z'}
          fill={s.colours[2]}
          opacity=".5"
        />
        {p.id === 'honey' || p.id === 'slate' ? (
          [-34, -7, 23].map((x, i) => (
            <path
              key={x}
              d={
                'M' + x + ' 4q' + (p.id === 'honey' ? 0 : 9) + '-14 16-23t14-21'
              }
              stroke={s.colours[1]}
              strokeWidth={i === 1 ? 4 : 2.6}
              opacity=".83"
              fill="none"
            />
          ))
        ) : p.id === 'rose' || p.id === 'moss' ? (
          <path
            d="M-57-14q15-9 24-5t17-1q11-10 26-5t36-5m-35 5-7 11 2 4"
            stroke={s.colours[1]}
            strokeWidth="2.4"
            fill="none"
          />
        ) : (
          <path
            d="M-40-16q17 7 28-1t27-1 27-4m-34 7 20 1"
            stroke={s.colours[1]}
            strokeWidth="2.5"
            fill="none"
          />
        )}
        {Array.from({ length: 23 }, (_, i) => (
          <path
            key={i}
            d={
              'm' +
              (-48 + ((i * 37 + k * 13) % 93)) +
              ' ' +
              (-3 - ((i * 11 + k * 5) % (s.height - 3))) +
              ' 2.4-1'
            }
            stroke={i % 3 ? s.colours[1] : s.colours[2]}
            opacity=".55"
            strokeWidth={i % 4 ? 1 : 1.9}
          />
        ))}
      </g>
      {grab && (
        <foreignObject
          x={x0 - 4}
          y={-s.height - 12}
          width={x1 - x0 + 8}
          height={s.height + 24}
          pointerEvents="none"
        >
          <div className="stones-hit" data-stones-grip={p.id} />
        </foreignObject>
      )}
    </g>
  );
}
export function Base({ trail }: { trail: Trail }) {
  const [a, b] = feet[trail];
  return (
    <g transform={'translate(' + pedestal.x + ' ' + pedestal.y + ')'}>
      <ellipse cy="41" rx="76" ry="7" fill="#5f4c3a" opacity=".3" />
      <path
        data-stones-pedestal=""
        d={'M' + a + ' 0H' + b + 'l3 9-1 22-5 11H' + (a + 3) + 'l-6-10 1-20z'}
        fill="#9d8b72"
        stroke="#645c54"
        strokeWidth="2"
      />
      <path d={'M' + a + ' 0H' + b + 'l3 9-21-1-34 3-45-5z'} fill="#caba98" />
      <path
        d="M-56 12 -46 23-38 25m57-15-9 8 7 12m34-15-10 8"
        stroke="#786c5e"
        fill="none"
        strokeWidth="2"
      />
      <g transform="translate(0 26) scale(.92)">
        <Badge trail={trail} />
      </g>
      <line x1={a} x2={b} y1="0" y2="0" stroke="#f4d790" strokeWidth="2.3" />
    </g>
  );
}
export function Contacts({ stack, trail }: { stack: Placed[]; trail: Trail }) {
  return (
    <g pointerEvents="none">
      {joints(stack, trail).map((j) => (
        <g
          key={j.index}
          data-stones-contact={j.index}
          data-load={j.load}
          data-left={j.left}
          data-right={j.right}
        >
          <line
            x1={j.left}
            y1={j.y}
            x2={j.right}
            y2={j.y}
            stroke="#654730"
            strokeWidth="3.3"
          />
          <line
            x1={j.left}
            y1={j.y}
            x2={j.right}
            y2={j.y}
            stroke="#e4b978"
            strokeWidth="1.3"
          />
        </g>
      ))}
    </g>
  );
}
export function Tip({ j }: { j: Joint }) {
  const rim = j.left <= j.right;
  return (
    <g
      data-stones-cut={j.index}
      data-pivot={j.pivot}
      data-load={j.load}
      data-left={j.left}
      data-right={j.right}
      pointerEvents="none"
    >
      {rim && (
        <>
          <line
            x1={j.left}
            x2={j.right}
            y1={j.y}
            y2={j.y}
            stroke="#ffd274"
            strokeWidth="4"
          />
          <circle
            data-stones-pivot=""
            cx={j.pivot}
            cy={j.y}
            r="5.8"
            fill="#ffc15b"
            stroke="#6b4432"
            strokeWidth="2"
          />
        </>
      )}
      <path
        d={'M' + j.load + ' ' + (j.y - 39) + 'v31m-6-8 6 8 6-8'}
        fill="none"
        stroke="#694638"
        strokeWidth="5"
      />
      <path
        d={'M' + j.load + ' ' + (j.y - 39) + 'v31m-6-8 6 8 6-8'}
        fill="none"
        stroke="#ffba76"
        strokeWidth="2.2"
      />
    </g>
  );
}
export function Cue({
  from,
  to,
}: {
  from: { x: number; y: number };
  to: { x: number; y: number };
}) {
  const q = { x: (from.x + to.x) / 2 - 15, y: Math.min(from.y, to.y) - 35 },
    a = Math.atan2(to.y - q.y, to.x - q.x),
    x = (n: number) => to.x - 12 * Math.cos(a + n),
    y = (n: number) => to.y - 12 * Math.sin(a + n);
  const d =
      'M' +
      from.x +
      ' ' +
      from.y +
      'Q' +
      q.x +
      ' ' +
      q.y +
      ' ' +
      to.x +
      ' ' +
      to.y,
    m =
      'M' +
      x(0.55) +
      ' ' +
      y(0.55) +
      'L' +
      to.x +
      ' ' +
      to.y +
      ' ' +
      x(-0.55) +
      ' ' +
      y(-0.55);
  return (
    <g
      data-stones-cue=""
      fill="none"
      pointerEvents="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} stroke="#594d40" strokeWidth="5" />
      <path d={d} stroke="#ffe5a0" strokeWidth="2.7" strokeDasharray="5 5" />
      <path d={m} stroke="#594d40" strokeWidth="6" />
      <path d={m} stroke="#ffe5a0" strokeWidth="3" />
    </g>
  );
}
export function Icon({ id }: { id: StoneId }) {
  return (
    <svg viewBox="-58 -40 116 47" aria-hidden="true">
      <Piece p={{ id, x: 0, y: 0 }} place="icon" />
    </svg>
  );
}
