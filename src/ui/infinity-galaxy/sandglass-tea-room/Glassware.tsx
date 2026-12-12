import { useId } from 'react';
import {
  centres,
  filling,
  goal,
  ink,
  upper,
  type Event,
  type Glass,
  type Guest,
  type Point,
  type Size,
  type Stamp,
} from './sand';
import guests from './guests.webp';
const coords = (p: Point[]) =>
  p.map((q) => q.x.toFixed(5) + ',' + q.y.toFixed(5)).join(' ');
export function GuestPicture({
  guest,
  foot,
  size,
}: {
  guest: Guest;
  foot: Point;
  size: number;
}) {
  return (
    <svg
      data-tea-guest={guest}
      x={foot.x - (size * 151) / 320}
      y={foot.y - (size * 297) / 320}
      width={size}
      height={size}
      viewBox={guest === 'mouse' ? '0 0 320 320' : '320 0 320 320'}
      overflow="hidden"
    >
      <image href={guests} width="640" height="320" />
    </svg>
  );
}
export function Glassware({
  size,
  g,
  flow = 0,
}: {
  size: Size;
  g: Glass;
  flow?: number;
}) {
  const id = useId(),
    small = size === 'small',
    c = centres[size],
    a = filling(size, g, 'a'),
    b = filling(size, g, 'b'),
    width = small ? 36 : 57,
    base = small ? '#efae45' : '#8ebad7',
    tint = small ? '#915b32' : '#526185',
    stroke = small ? '#ab7842' : '#73768e',
    lower = Math.cos(g.angle) >= 0 ? b : a,
    level = lower.sand.length ? Math.min(...lower.sand.map((q) => q.y)) : 64;
  return (
    <g
      data-tea-glass={size}
      data-angle={g.angle}
      data-a={a.mass}
      data-b={b.mass}
      data-upper={upper(size, g)}
      transform={`translate(${c.x} ${c.y})`}
    >
      <defs>
        <pattern id={id} width="17" height="13" patternUnits="userSpaceOnUse">
          <rect width="17" height="13" fill={base} />
          <path
            d="M1 3l1-.3m4.5-1.6 1 .2m3 5.2 .9-.6m3.3 5.2 1 .4m-12-2.6 .8-.4"
            stroke={tint}
            opacity=".53"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d="m3.5 5.9 1-.2m9-3 1 .5m-6 7.3.8-.5"
            stroke={small ? '#ffeb9c' : '#d5e8eb'}
            opacity=".8"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <ellipse cy="97" rx={width + 16} ry="6" fill="#513b29" opacity=".32" />
      <path
        d={`M-8 4h16l8 84h${width - 5}q6 0 8 8H-${width + 19}q2-8 8-8h${width - 5}Z`}
        fill="#a87a4c"
        stroke="#67472d"
        strokeWidth="2.4"
      />
      <path d="M-5 10 0 80" stroke="#d0a778" strokeWidth="2.2" />
      <circle r="9" fill="#886b48" stroke="#4f402e" strokeWidth="2" />
      {([a, b] as const).map((v, n) => (
        <g key={n} data-tea-turn-surface="">
          <polygon
            data-tea-chamber={n ? 'b' : 'a'}
            points={coords(v.poly)}
            fill="#e1f4e3"
            fillOpacity=".25"
            stroke="#d8e6d5"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <polygon
            data-tea-sand={n ? 'b' : 'a'}
            data-mass={v.mass}
            points={coords(v.sand)}
            fill={`url(#${id})`}
          />
        </g>
      ))}
      {flow > 0 && level > 5 && (
        <g data-tea-stream="">
          <path
            d={`M0 -5V${level}`}
            stroke={base}
            strokeWidth="1.7"
            opacity=".36"
            strokeLinecap="round"
          />
          {Array.from({ length: 10 }, (_, i) => {
            const serial = Math.floor(flow * 12) - i;
            if (serial < 0) return null;
            const age = flow - serial / 12,
              y = -5 + 172 * age * age;
            if (y >= level) return null;
            return (
              <ellipse
                key={serial}
                data-tea-grain={serial}
                cx={Math.sin(serial * 5.7) * 0.49}
                cy={y}
                rx="1.25"
                ry="1.7"
                fill={small ? '#ffcd71' : '#b9dae5'}
                stroke={tint}
                strokeWidth=".42"
              />
            );
          })}
        </g>
      )}
      <g data-tea-neck="" transform={`rotate(${(g.angle * 180) / Math.PI})`}>
        <path
          d={`M-${small ? 4 : 20 / 3} -5Q-1.6 -2.6 -1.6 0T-${small ? 4 : 20 / 3} 5M${small ? 4 : 20 / 3} -5Q1.6 -2.6 1.6 0T${small ? 4 : 20 / 3} 5`}
          fill="none"
          stroke="#d7e8d8"
          strokeWidth="1.55"
          strokeLinecap="round"
        />
      </g>
      <g
        data-tea-frame=""
        data-tea-turn-surface=""
        transform={`rotate(${(g.angle * 180) / Math.PI})`}
      >
        {[-1, 1].map((sign) => (
          <g key={sign}>
            <path
              d={`M${sign * (width + 4)} -65v130`}
              stroke="#503729"
              strokeWidth="5.6"
              strokeLinecap="round"
            />
            <path
              d={`M${sign * (width + 4) - 0.7} -64v128`}
              stroke={stroke}
              strokeWidth="2.8"
            />
            <rect
              x={-width - 7}
              y={sign > 0 ? 64 : -75}
              width={2 * width + 14}
              height="11"
              rx="4"
              fill={stroke}
              stroke="#563c30"
              strokeWidth="2.1"
            />
            <path
              d={`M${-width - 3} ${sign > 0 ? 66 : -73}h${2 * width + 6}`}
              stroke="#e5c494"
              strokeWidth="1.6"
            />
          </g>
        ))}
        <path
          d={`M${-width + 14} -57q-7 12 -3 19m2 5 2 4`}
          fill="none"
          stroke="#fff4d7"
          opacity=".72"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {Array.from({ length: small ? 3 : 5 }, (_, i) => (
          <path
            key={i}
            data-tea-carving=""
            d={
              small
                ? 'M-3.1 0 0-3.1 3.1 0 0 3.1Z'
                : 'M-3.2 1q2-6 6.4-2-2 5-6.4 2Z'
            }
            transform={`translate(${(i - (small ? 1 : 2)) * 10} 70)`}
            fill={small ? '#f7d27d' : '#d0e7e7'}
          />
        ))}
        <circle
          data-tea-nut=""
          cy="-73"
          r="13"
          fill={small ? '#c79353' : '#8e9ba8'}
          stroke="#493a32"
          strokeWidth="2.7"
        />
        <path
          d="M-6-75q5-6 12 0m-9 5 5-2"
          stroke="#f8dfa5"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
export function Cup({
  guest,
  stamp,
  time,
  x,
  y,
  scale = 1,
}: {
  guest: Guest;
  stamp: Stamp;
  time: number;
  x: number;
  y: number;
  scale?: number;
}) {
  const color = guest === 'mouse' ? '#dca456' : '#ac839b',
    brew = ink(guest, time);
  return (
    <g
      data-tea-cup={guest}
      data-ink={brew}
      data-stamp={stamp}
      transform={`translate(${x} ${y}) scale(${scale})`}
    >
      <ellipse cy="31" rx="48" ry="7" fill="#43352c" opacity=".29" />
      <ellipse
        cy="28"
        rx="47"
        ry="7"
        fill="#e1c49b"
        stroke="#775849"
        strokeWidth="2"
      />
      <path
        d="M30-8q24-9 20 9-3 15-22 14"
        stroke={color}
        fill="none"
        strokeWidth="7.5"
      />
      <path
        d="M-35-9Q-31 22-14 27q15 5 30 0Q31 22 35-9Z"
        fill={color}
        stroke="#614640"
        strokeWidth="2.3"
      />
      <path
        data-tea-window=""
        d="M-29-2Q-22 4 0 4t29-6q-5 20-16 24-13 4-25-.4Q-24 18-29-2Z"
        fill={brew}
        stroke="#edd2af"
        strokeWidth="1.7"
      />
      <path
        d="M-23 3q2 8 6 12"
        fill="none"
        stroke="#fff0d9"
        opacity=".77"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <ellipse
        cy="-9"
        rx="35"
        ry="9.5"
        fill="#e7d0ac"
        stroke="#715546"
        strokeWidth="2"
      />
      <ellipse data-tea-liquid="" cy="-8.5" rx="30" ry="6.8" fill={brew} />
      <path
        d="M-23-8q7-3 13-3"
        stroke="#ffdfa1"
        strokeWidth="1.1"
        fill="none"
      />
      <g
        data-tea-cup-mark={stamp}
        transform="translate(0 11)"
        fill="#ffebbc"
        stroke="#745642"
        strokeWidth="1.1"
      >
        {stamp === 'leaf' ? (
          <>
            <path d="M-9 4Q-8-8 10-7Q9 5-9 6Z" />
            <path d="m-8 5 14-9" fill="none" />
          </>
        ) : (
          <>
            <circle r="5.2" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <path
                key={a}
                transform={`rotate(${a})`}
                d="M0-7v-4"
                stroke="#ffe8a6"
                strokeWidth="2.3"
              />
            ))}
          </>
        )}
      </g>
    </g>
  );
}
export function Gauge({ guest, time }: { guest: Guest; time: number }) {
  const target = goal(guest);
  return (
    <g data-tea-strength="" transform="translate(170 351)">
      <rect
        x="-12"
        y="-25"
        width="275"
        height="37"
        rx="11"
        fill="#343f36"
        stroke="#d4ae7c"
        strokeWidth="2"
      />
      <path
        d="M0 0H253"
        stroke="#523b2b"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d={`M0 0H${Math.min(10, time) * 25}`}
        stroke={ink(guest, time)}
        strokeWidth="6"
        strokeLinecap="round"
      />
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          d={`M${(i + 1) * 25 - 8} -3q0-16 17-14-2 16-17 14Z`}
          fill={i + 1 <= time ? '#bad38d' : '#47483b'}
          stroke={i + 1 === target ? '#ffe87f' : '#a78961'}
          strokeWidth={i + 1 === target ? 3.2 : 1.3}
        />
      ))}
      <circle
        cx={Math.min(10, time) * 25}
        r="5"
        fill="#ffe4a0"
        stroke="#5f402c"
        strokeWidth="1.5"
      />
    </g>
  );
}
export function Receipt({
  events,
  position,
  x,
  y,
  width,
}: {
  events: Event[];
  position: number;
  x: number;
  y: number;
  width: number;
}) {
  const count = Math.max(1, events.length),
    step = 24;
  return (
    <svg
      data-tea-receipt=""
      x={x}
      y={y}
      width={width}
      height="32"
      viewBox={`0 0 ${count * step + 4} 27`}
      preserveAspectRatio="xMidYMid meet"
    >
      <rect
        x="1"
        y="1"
        width={count * step + 2}
        height="25"
        rx="7"
        fill="#564539"
        stroke="#e1c59a"
        strokeWidth="1.4"
      />
      {events.map((event, i) => (
        <g
          key={i}
          data-tea-mark={event.kind === 'flow' ? 'flow' : event.size}
          data-sign={event.kind === 'flip' ? event.sign : undefined}
          data-duration={event.kind === 'flow' ? event.duration : undefined}
          opacity={i < position ? 1 : 0.52}
          transform={`translate(${15 + i * step} 13)`}
        >
          {event.kind === 'flow' ? (
            <>
              <path
                d="M-7-8q7 6 14 0-1 8-7 9-5-1-7-9Z"
                fill="#e0b67c"
                stroke="#f8dca7"
              />
              {Array.from(
                { length: Math.min(5, Math.round(event.duration)) },
                (_, j) => (
                  <circle
                    key={j}
                    cx={(j - (Math.round(event.duration) - 1) / 2) * 3}
                    cy="7"
                    r="1.1"
                    fill="#f3ce83"
                  />
                ),
              )}
            </>
          ) : (
            <g transform={`scale(${event.sign} 1)`}>
              <path
                d="M-4-7h9l-3.7 6 3.7 7h-9l3.7-7Z"
                fill={event.size === 'small' ? '#f0b857' : '#9bcad9'}
                stroke="#efdab4"
                strokeWidth=".8"
              />
              <path
                d="M-7 5q-5-9 3-13m-4 0 4 0v4"
                stroke="#fff0bf"
                fill="none"
                strokeWidth="1.5"
              />
            </g>
          )}
        </g>
      ))}
    </svg>
  );
}
