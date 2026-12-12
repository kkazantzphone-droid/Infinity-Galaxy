import {
  bands,
  clamp,
  editable,
  inks,
  mixInk,
  paperHeight,
  travel,
  type Strip,
  type Ink,
} from './paper';
const bloom =
  Array.from({ length: 64 }, (_, i) => {
    const a = (2 * Math.PI * i) / 64;
    const r = 1.09 + 0.1 * Math.sin(a * 7) + 0.07 * Math.cos(a * 17);
    return (
      (i ? 'L' : 'M') +
      (r * Math.cos(a)).toFixed(3) +
      ' ' +
      (r * Math.sin(a)).toFixed(3)
    );
  }).join(' ') + 'Z';
export function Emblem({ ink }: { ink: Ink }) {
  return ink === 'berry' ? (
    <g stroke="#754254" strokeWidth="1.7">
      <path
        d="M-5-6q4 2 6 9m2-11Q0-3 1 4"
        fill="none"
        stroke="#69834c"
        strokeWidth="3"
      />
      <circle cx="-4" cy="3" r="4.3" fill="#b74376" />
      <circle cx="4" cy="5" r="5" fill="#84568c" />
      <circle cx="3" cy="3" r="1.1" fill="#f3c1bf" stroke="none" />
    </g>
  ) : (
    <g>
      <path
        d="M-8 7Q-12-5 9-9Q13 7-8 7Z"
        fill="#45917d"
        stroke="#3b6552"
        strokeWidth="1.8"
      />
      <path
        d="M-10 10Q-4 3 6-5m-6 7 6 1"
        stroke="#e4d271"
        fill="none"
        strokeWidth="1.8"
      />
    </g>
  );
}
export function Arrow({ d }: { d: string }) {
  return (
    <g
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} stroke="#56392d" strokeWidth="6" />
      <path d={d} stroke="#ffe698" strokeWidth="2.8" />
    </g>
  );
}
export function Hit({
  x,
  y,
  w,
  h,
  kind,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
}) {
  return (
    <foreignObject x={x} y={y} width={w} height={h} pointerEvents="none">
      <div className="walk-hit" data-walk-grip={kind} />
    </foreignObject>
  );
}
export function Ribbon({
  s,
  id,
  guide,
}: {
  s: Strip;
  id: string;
  guide?: number;
}) {
  const dist = travel(s),
    lab = inks[s.ink],
    front = s.front,
    wet = front > 0;
  return (
    <g
      data-walk-strip={id}
      data-ink={s.ink}
      data-front={front}
      data-share={s.share}
      data-spot-h={s.spot?.h ?? ''}
      data-spot-x={s.spot?.x ?? ''}
    >
      <path
        d="M-47-166Q-24-164-1-166T47-165L46-2 34-1 29-3 22 0 15-2 4 0-5-2-12 0-22-2-31 0-39-2-47 0Z"
        fill="#fff5d8"
        stroke="#aa8b61"
        strokeWidth="2"
      />
      {wet && (
        <path
          d={
            'M-45 0V' +
            -front +
            'Q-24 ' +
            (-front - 2) +
            ' 0 ' +
            -front +
            'T45 ' +
            -front +
            'V0Z'
          }
          fill="#c1dfd7"
          opacity=".58"
        />
      )}
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d={
            'm' +
            (-43 + ((i * 29) % 80)) +
            ' ' +
            (-12 - i * 12) +
            ' 2-1 2 1 3-1'
          }
          stroke="#a88a60"
          fill="none"
          strokeWidth=".8"
          opacity=".3"
        />
      ))}
      <g transform="translate(0 -151) scale(.8)">
        <Emblem ink={s.ink} />
      </g>
      {!!s.spot && !s.washed && (
        <g
          data-walk-origin=""
          transform={'translate(' + s.spot.x + ' ' + -s.spot.h + ')'}
        >
          <path d="M-15 0h-4m34 0h4" stroke="#766e5a" strokeWidth="1.7" />
        </g>
      )}
      {bands(s).map((b) => (
        <g key={b.kind}>
          <path
            data-walk-bloom={b.kind}
            transform={
              'translate(' +
              b.x +
              ' ' +
              -b.h +
              ') scale(' +
              b.rx +
              ' ' +
              b.ry +
              ')'
            }
            d={bloom}
            fill={b.paint}
            opacity=".53"
          />
          <ellipse
            data-walk-band={b.kind}
            data-rf={b.rf}
            data-share={b.mass}
            cx={b.x}
            cy={-b.h}
            rx={b.rx}
            ry={b.ry}
            fill={b.paint}
            opacity=".92"
          />
          <path
            d={
              'M' +
              (b.x - b.rx * 0.77) +
              ' ' +
              (-b.h + b.ry * 0.25) +
              'q' +
              b.rx * 0.22 +
              ' ' +
              b.ry * 0.36 +
              ' ' +
              b.rx * 0.4 +
              ' ' +
              b.ry * 0.12 +
              't' +
              b.rx * 0.42 +
              ' ' +
              b.ry * 0.04
            }
            stroke="#fff4d0"
            strokeWidth="1.4"
            fill="none"
            opacity=".24"
          />
          {b.kind === 'fast' ? (
            <circle
              cx={b.x + b.rx * 0.36}
              cy={-b.h - b.ry * 0.21}
              r={Math.min(1.7, b.ry * 0.27)}
              fill="#fff3d4"
              opacity=".32"
            />
          ) : (
            <path
              d={
                'M' +
                (b.x + b.rx * 0.17) +
                ' ' +
                (-b.h - b.ry * 0.3) +
                'l' +
                b.rx * 0.3 +
                ' ' +
                b.ry * 0.12
              }
              stroke="#fff3d4"
              strokeWidth="1.4"
              opacity=".33"
            />
          )}
        </g>
      ))}
      {s.spot && !s.washed && dist < 12 && (
        <ellipse
          data-walk-dot=""
          cx={s.spot.x}
          cy={-s.spot.h - dist * 0.32}
          rx="10.8"
          ry="8.5"
          fill={mixInk(s)}
          opacity={clamp(1 - dist / 12, 0, 1)}
        />
      )}
      {wet && (
        <path
          data-walk-front=""
          d={
            'M-45 ' +
            -front +
            'Q-24 ' +
            (-front - 2) +
            ' 0 ' +
            -front +
            'T45 ' +
            -front
          }
          stroke="#59a6a6"
          strokeWidth="2"
          fill="none"
          strokeDasharray="4 2"
        />
      )}
      {guide !== undefined && editable(s) && !s.spot && (
        <rect
          x="-37"
          y="-110"
          width="74"
          height="98"
          rx="4"
          fill="none"
          stroke="#997e65"
          strokeOpacity=".6"
          strokeWidth="1.3"
          strokeDasharray="2 5"
        />
      )}
      {guide !== undefined && editable(s) && !s.spot && (
        <g transform={'translate(0 ' + -guide + ')'}>
          <circle
            r="11"
            fill="none"
            stroke="#745394"
            strokeWidth="2.5"
            strokeDasharray="3 3"
          />
          <circle r="3" fill={lab.fast.paint} />
        </g>
      )}
    </g>
  );
}
export function WaterJar({
  front,
  cloud,
}: {
  front: boolean;
  cloud?: string | undefined;
}) {
  return front ? (
    <g pointerEvents="none">
      <path
        d="M264 252Q264 319 280 325q72 14 150 0 12-5 14-73"
        fill="none"
        stroke="#6fa9b2"
        strokeWidth="4"
      />
      <path
        d="M271 267q1 23 5 35m157-40-1 19"
        fill="none"
        stroke="#efffff"
        strokeWidth="3"
        opacity=".85"
      />
      <path
        data-walk-water=""
        d="M267 272q15-2 29 0t30 0t30 0t30 0t30 0t24 0"
        fill="none"
        stroke="#358b9a"
        strokeWidth="2.8"
      />
      {cloud && (
        <g data-walk-wash="" fill={cloud} opacity=".7">
          <path d="M322 276q12-9 24 1c10 8 21-4 31-2s15 12 3 16c-15 5-18-5-29 1-13 7-39-3-29-16z" />
          <path
            d="M342 290q-16 7 1 13t9 11m19-23q8 6 0 10"
            fill="none"
            stroke={cloud}
            strokeWidth="4"
          />
        </g>
      )}
    </g>
  ) : (
    <g>
      <ellipse cx="355" cy="326" rx="93" ry="8" fill="#593b29" opacity=".28" />
      <path
        d="M263 251q3 62 14 73 79 15 154 0 12-12 14-73z"
        fill="#c8e7e8"
        fillOpacity=".53"
        stroke="#99b7b3"
        strokeWidth="3"
      />
      <ellipse
        cx="354"
        cy="251"
        rx="91"
        ry="6.8"
        stroke="#d4eded"
        strokeWidth="3"
        fill="#93b9bd"
        fillOpacity=".4"
      />
      <path
        d="M266 272q89 9 176 0l-10 49q-71 15-155 0z"
        fill="#72bcc4"
        opacity=".73"
      />
    </g>
  );
}
export function PaperClip({ active }: { active: boolean }) {
  return (
    <g data-walk-clip="">
      <path
        d="M-26-171q-1-8 6-9h40q9 1 7 10l-2 10h-49z"
        fill="#be9154"
        stroke="#674b35"
        strokeWidth="2.4"
      />
      <path d="M-19-171h38" stroke="#ffe4a3" strokeWidth="3" />
      <ellipse cy="-175" rx="6" ry="4.5" fill="#664a35" />
      <circle cy="-176" r="2" fill="#e2c482" />
      {active && <Hit x={-43} y={-200} w={86} h={51} kind="clip" />}
    </g>
  );
}
export function Palette({ s, enabled }: { s: Strip; enabled: boolean }) {
  const x = 208 + ((s.share - 0.2) / 0.6) * 264,
    lab = inks[s.ink];
  return (
    <g data-walk-mix="">
      <rect
        x="179"
        y="338"
        width="324"
        height="32"
        rx="15"
        fill="#dec797"
        stroke="#725539"
        strokeWidth="2"
      />
      <path
        d="M208 354h264"
        stroke="#75553c"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M208 354h264"
        stroke="#faeac3"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {[
        ['slow', 202],
        ['fast', 478],
      ].map(([k, px]) => (
        <g key={k} transform={'translate(' + px + ' 350)'}>
          <path
            d="M-11 0-8-7H8l3 7 1 11q-13 7-24 0z"
            fill={lab[k as 'slow' | 'fast'].paint}
            stroke="#674b3e"
            strokeWidth="1.8"
          />
          <path d="M-8-7H8" stroke="#f8e6ab" strokeWidth="4" />
        </g>
      ))}
      <g data-walk-knob="" transform={'translate(' + x + ' 354)'}>
        <path
          d="M0-15Q13-4 13 3a13 10 0 0 1-26 0q1-8 13-18z"
          stroke="#533f4b"
          strokeWidth="2.2"
          fill={mixInk(s)}
        />
        <path
          d="M-7 1q1-6 5-8"
          stroke="#ffe9cc"
          strokeWidth="2.4"
          fill="none"
        />
      </g>
      {enabled && <Hit x={181} y={333} w={319} h={47} kind="mix" />}
    </g>
  );
}
export const clipOffset = paperHeight + 9;
