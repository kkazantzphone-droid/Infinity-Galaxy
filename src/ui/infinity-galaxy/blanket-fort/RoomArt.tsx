import { furniture } from './props';
import {
  bed,
  floor,
  height,
  lineY,
  peg,
  sagFor,
  width,
  type Arch,
  type Fort,
  type Room,
  type Side,
} from './drape';
function Chair({ s, side, active }: { s: Arch; side: Side; active: boolean }) {
  const x = s[side],
    y = peg(s.room, side),
    h = floor - y + 10,
    w = h * 0.64,
    flip = side === 'left' ? -1 : 1;
  return (
    <g
      data-fort-chair={side}
      data-fort-peg={x + ',' + y}
      transform={'translate(' + x + ' ' + y + ')'}
    >
      <ellipse
        cx={flip * w * 0.34}
        cy={h - 8}
        rx={w * 0.58}
        ry="6"
        fill="#6c5034"
        opacity=".3"
      />
      <image
        href={furniture.chair}
        transform={'scale(' + flip + ' 1)'}
        x={-w * 0.11}
        y="-5"
        width={w}
        height={h}
      />
      <rect
        x={flip === 1 ? -17 : -w * 0.91}
        y="-14"
        width={w + 13}
        height={h + 12}
        fill="transparent"
      />
      {active && (
        <path
          d="M-14 3q14-11 28 0"
          fill="none"
          stroke="#ffe29d"
          strokeWidth="4"
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
    </g>
  );
}
function Cloth({ s, sag }: { s: Arch; sag: number }) {
  const colours =
    s.room === 0
      ? ['#ead39b', '#507f78', '#c28e49']
      : ['#e6c19a', '#a35668', '#7b8b85'];
  const coords = (t: number, d: number) => {
    const x = s.left + (s.right - s.left) * t + 20 * d,
      y = lineY(s, t, sag) - 42 * d;
    return x.toFixed(2) + ' ' + y.toFixed(2);
  };
  const strip = (a: number, b: number, back: number, front: number) =>
    'M' +
    coords(a, back) +
    'L' +
    coords(b, back) +
    'L' +
    coords(b, front) +
    'L' +
    coords(a, front) +
    'Z';
  const roof = (d: number) =>
    Array.from(
      { length: 41 },
      (_, i) => (i ? 'L' : 'M') + coords(i / 40, d),
    ).join(' ');
  return (
    <g data-fort-cloth="" data-fort-sag={sag.toFixed(4)} pointerEvents="none">
      {(['left', 'right'] as const).map((side) => {
        const x = s[side],
          y = peg(s.room, side),
          d = side === 'left' ? -1 : 1;
        return (
          <g key={side}>
            <path
              d={
                'M' +
                x +
                ' ' +
                y +
                'l20-42q' +
                d * 16 +
                ' 12 ' +
                d * 29 +
                ' 88l-17 36Z'
              }
              fill={colours[1]}
              stroke="#5d5948"
              strokeWidth="1.5"
            />
            <path
              d={'M' + (x + d * 9) + ' ' + (y + 19) + 'l17-28m-11 50 17-28'}
              fill="none"
              stroke={colours[0]}
              strokeWidth="6"
            />
          </g>
        );
      })}
      {Array.from({ length: 32 }, (_, i) => {
        const a = i / 32,
          b = (i + 1) / 32,
          alternate = Math.floor(i / 3) % 2;
        return (
          <g key={i}>
            {[0, 1, 2].map((n) => (
              <path
                key={n}
                d={strip(a, b, (n + 1) / 3, n / 3)}
                fill={
                  alternate
                    ? n === 1
                      ? colours[2]
                      : colours[1]
                    : n === 1
                      ? colours[1]
                      : colours[0]
                }
                strokeWidth=".7"
                stroke={
                  alternate
                    ? n === 1
                      ? colours[2]
                      : colours[1]
                    : n === 1
                      ? colours[1]
                      : colours[0]
                }
              />
            ))}
          </g>
        );
      })}
      <path
        d={roof(1)}
        fill="none"
        stroke="#947957"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d={roof(0.52)}
        fill="none"
        stroke="#fff2c7"
        strokeWidth="2"
        opacity=".75"
      />
      <path
        d={roof(0)}
        data-fort-hem=""
        fill="none"
        stroke="#eac781"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {Array.from({ length: 29 }, (_, i) => {
        const t = i / 28,
          x = s.left + (s.right - s.left) * t,
          y = lineY(s, t, sag);
        return (
          <path
            key={i}
            d={'M' + x + ' ' + y + 'l-2 7m3-6 1 5'}
            stroke="#ead7a6"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        );
      })}
      {(['left', 'right'] as const).map((side) => (
        <g
          key={side}
          transform={
            'translate(' +
            s[side] +
            ' ' +
            peg(s.room, side) +
            ') rotate(' +
            (side === 'left' ? 16 : -16) +
            ')'
          }
        >
          <rect
            x="-4"
            y="-13"
            width="8"
            height="22"
            rx="3"
            fill="#c28953"
            stroke="#7d5838"
            strokeWidth="1.7"
          />
          <path d="M0-9v15m-4-1h8" stroke="#f6d29b" strokeWidth="1.6" />
        </g>
      ))}
    </g>
  );
}
function Toy({
  room,
  x,
  door,
  active,
}: {
  room: Room;
  x: number;
  door: Side;
  active: boolean;
}) {
  const h = height(room),
    w = width(room),
    dir = door === 'left' ? 1 : -1;
  return (
    <g
      data-fort-guest=""
      data-fort-x={x.toFixed(3)}
      transform={'translate(' + x + ' ' + floor + ')'}
    >
      <ellipse rx={w * 0.48} ry="5" fill="#746249" opacity=".28" />
      <image
        href={room === 0 ? furniture.bear : furniture.rabbit}
        x={-w / 2}
        y={-h}
        width={w}
        height={h}
        preserveAspectRatio="none"
        transform={'scale(' + dir + ' 1)'}
      />
      {active && (
        <rect
          x={-w / 2 - 5}
          y={-h - 3}
          width={w + 10}
          height={h + 8}
          fill="transparent"
        />
      )}
    </g>
  );
}
function Lamp({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} pointerEvents="none">
      {on && (
        <>
          <ellipse rx="39" ry="37" fill="#ffe4a3" opacity=".19" />
          <ellipse rx="20" ry="23" fill="#ffe096" opacity=".32" />
        </>
      )}
      <path
        d="M-6 11h12l-2 4h-8ZM-3 10V1h6v9M-10 1l4-13H6l4 13Z"
        stroke="#856845"
        strokeWidth="1.8"
        fill={on ? '#ffd477' : '#d7ad71'}
      />
    </g>
  );
}
function Cushion({ x, room }: { x: number; room: Room }) {
  return (
    <g
      data-fort-cushion=""
      transform={'translate(' + x + ' ' + (floor - 1) + ')'}
    >
      <path
        d="M-48-5Q-39-17-1-14 39-17 47-5q-5 12-45 11-42 2-50-11Z"
        fill={room === 0 ? '#b87969' : '#739a92'}
        stroke="#7e6a51"
        strokeWidth="2.4"
      />
      <path
        d="M-35-5q28-10 68-1"
        fill="none"
        stroke="#f4d0a6"
        strokeDasharray="3 5"
        strokeWidth="2"
      />
      <rect x="-52" y="-20" width="104" height="42" fill="transparent" />
    </g>
  );
}
export function RoomSet({ s }: { s: Fort }) {
  const sag = sagFor(s),
    c = bed(s, s.seat),
    cosy = s.phase === 'cosy';
  return (
    <>
      <Cushion x={c} room={s.room} />
      <Chair s={s} side="left" active={s.chair === 'left'} />
      <Chair s={s} side="right" active={s.chair === 'right'} />
      <Cloth s={s} sag={sag} />
      <Lamp x={c + 42} y={floor - 18} on={cosy} />
      <Toy room={s.room} x={s.guest} door={s.door} active />
      {s.note === 'brush' && (
        <path
          d={
            'M' +
            (s.guest - 9) +
            ' ' +
            (floor - height(s.room) - 9) +
            'l-5-7m12 6v-8m5 7 4-6'
          }
          fill="none"
          stroke="#ffdb92"
          strokeWidth="3"
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
      {(s.note === 'intro' || s.note === 'next' || s.note === 'brush') && (
        <g
          transform={
            'translate(' +
            s[s.chair] +
            ' ' +
            (peg(s.room, s.chair) - 18) +
            ') scale(' +
            (s.chair === 'left' ? 1 : -1) +
            ' 1)'
          }
          pointerEvents="none"
        >
          <path
            d="M-5 2h-38m9-7-10 7 10 7"
            stroke="#714b3e"
            strokeWidth="4.4"
            fill="none"
            strokeLinecap="round"
          />
          <path
            d="M-6 0h-37m8-6-9 6 9 6"
            stroke="#ffd99b"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      )}
    </>
  );
}
export function FortParty({ s, close }: { s: Fort; close: boolean }) {
  return (
    <>
      {s.saved.map((v, i) => {
        const active = s.chosen === i,
          centre = (v.left + v.right) / 2,
          scale = close ? 1.25 : 0.65;
        if (close && !active) return null;
        return (
          <g
            key={v.room}
            data-fort-kept={i}
            data-fort-layout={[
              v.left,
              v.right,
              v.sag.toFixed(3),
              v.guest.toFixed(3),
              v.door,
              v.seat.toFixed(4),
            ].join(',')}
            transform={
              'translate(' +
              (close ? 300 : i === 0 ? 149 : 450) +
              ' 245) scale(' +
              scale +
              ') translate(' +
              -centre +
              ' -250)'
            }
          >
            {active && (
              <ellipse
                cx={bed(v, v.seat)}
                cy="270"
                rx="129"
                ry="72"
                fill="#ffe1a3"
                opacity=".2"
              />
            )}
            <Cushion x={bed(v, v.seat)} room={v.room} />
            <Chair s={v} side="left" active={false} />
            <Chair s={v} side="right" active={false} />
            <Cloth s={v} sag={v.sag} />
            <Lamp x={bed(v, v.seat) + 39} y={floor - 17} on={active} />
            <Toy room={v.room} x={v.guest} door={v.door} active={false} />
            <rect
              x={centre - 219}
              y="67"
              width="438"
              height="270"
              fill="transparent"
            />
          </g>
        );
      })}
    </>
  );
}
