import {
  floorWidth,
  rim,
  weights,
  type Boat,
  type Hull,
  type Passenger,
  type Stop,
  type Side,
} from './hull';
import { pictures } from './pictures';
import silver from './silver.webp';
export function Dock({ stop }: { stop: Stop }) {
  return stop === 'reeds' ? (
    <g fill="none" stroke="#31624e" strokeWidth="2.8" strokeLinecap="round">
      <path d="M5 28q4-9 2-18m5 17 2-22m3 22 5-15m-11 13-7-8m12 7 9-7" />
      <path d="m8 13-1-6m7 1 1-5m6 11 2-5" stroke="#987143" strokeWidth="4.3" />
    </g>
  ) : (
    <g stroke="#49533c" strokeLinecap="round">
      <path d="m15 26 2-16 6-4m-6 7-6-4" strokeWidth="3" fill="none" />
      <path
        d="M4 20Q1 6 13 4q13-8 15 9l-3 9-1-12-5 10 1-13-5 12V8L8 21l2-11Z"
        fill="#74945d"
        stroke="#537650"
        strokeWidth="1.5"
      />
    </g>
  );
}
export function Toy({
  id,
  x,
  y,
  w,
  active = true,
}: {
  id: Passenger;
  x: number;
  y: number;
  w: number;
  active?: boolean;
}) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'} opacity={active ? 1 : 0.7}>
      <ellipse cy="1" rx={w * 0.4} ry={w * 0.09} fill="#343f46" opacity=".27" />
      <image
        href={pictures[id]}
        x={-w / 2}
        y={-w * 0.86}
        width={w}
        height={w * 0.88}
      />
    </g>
  );
}
export function Vessel({
  h,
  cargo,
  afloat = false,
  wet = false,
  editing = false,
  waterline = 0,
  uid,
}: {
  h: Hull;
  cargo: Passenger[];
  afloat?: boolean;
  wet?: boolean;
  editing?: boolean;
  waterline?: number;
  uid: string;
}) {
  const l = rim(h, 'left'),
    r = rim(h, 'right'),
    b = floorWidth / 2,
    polygon = [l.x + ',' + l.y, -b + ',0', b + ',0', r.x + ',' + r.y].join(' ');
  const hullPath =
    'M' + l.x + ' ' + l.y + 'L' + -b + ' 0H' + b + 'L' + r.x + ' ' + r.y;
  const low = l.y > r.y ? l : r;
  return (
    <g data-foil-outline={polygon} data-foil-waterline={waterline}>
      <defs>
        <pattern
          id={'foil-texture-' + uid}
          patternUnits="userSpaceOnUse"
          width="93"
          height="62"
        >
          <image
            href={silver}
            width="93"
            height="62"
            preserveAspectRatio="none"
          />
        </pattern>
        <clipPath id={'foil-hold-' + uid}>
          <polygon points={polygon} />
        </clipPath>
      </defs>
      <polygon points={polygon} fill="#e2eded" fillOpacity=".70" />
      <path
        d={hullPath}
        stroke="#526778"
        strokeWidth="8"
        fill="none"
        strokeLinejoin="round"
      />
      <path
        d={hullPath}
        stroke={'url(#foil-texture-' + uid + ')'}
        strokeWidth="6"
        fill="none"
        strokeLinejoin="round"
      />
      {cargo.map((id, i) => {
        const w = 28 + weights[id] / 290,
          space = Math.min(31, 92 / Math.max(1, cargo.length - 1));
        return (
          <g key={id} data-foil-seated={id}>
            <Toy
              id={id}
              x={(i - (cargo.length - 1) / 2) * space}
              y={-2}
              w={w}
            />
          </g>
        );
      })}
      <path
        d={
          hullPath +
          'l-3 -1L' +
          (b - 3) +
          ' -6H' +
          (-b + 4) +
          'L' +
          l.x +
          ' ' +
          l.y +
          'Z'
        }
        fill={'url(#foil-texture-' + uid + ')'}
      />
      {afloat && (
        <g>
          <path
            d={
              'M' +
              (l.x - 28) +
              ' ' +
              -waterline +
              'h26m' +
              (r.x - l.x + 3) +
              ' 0h26'
            }
            fill="none"
            stroke="#edf9f7"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          {wet && (
            <g data-foil-overflow={l.y > r.y ? 'left' : 'right'}>
              <g
                transform={
                  'translate(' +
                  low.x +
                  ' ' +
                  low.y +
                  ') scale(' +
                  (low === l ? 1 : -1) +
                  ' 1)'
                }
                aria-hidden="true"
              >
                <path
                  d="M-20-3q4-14 11-11 5 1 11 11 6 8 16 8-7 6-16 0-5-3-9-11-3-5-7 3Z"
                  fill="#40aac1"
                  stroke="#286c86"
                  strokeWidth="1.8"
                />
                <path
                  d="M-8-16q-6-4-4-9 5 1 6 7Zm10 2q-1-8 4-10 2 6-2 10Zm9 7q4-7 9-5-1 5-7 7Z"
                  fill="#b9f1f0"
                  stroke="#337994"
                  strokeWidth="1.5"
                />
              </g>
              <rect
                x="-140"
                y={-waterline * 0.7}
                width="280"
                height="150"
                fill="#388ea6"
                fillOpacity=".78"
                clipPath={'url(#foil-hold-' + uid + ')'}
              />
              <path
                d={
                  'M' +
                  (low.x + (low === l ? -12 : 12)) +
                  ' ' +
                  -waterline +
                  'Q' +
                  low.x +
                  ' ' +
                  (low.y - 11) +
                  ' ' +
                  (low.x + (low === l ? 11 : -11)) +
                  ' ' +
                  (low.y + 5) +
                  'T' +
                  low.x * 0.6 +
                  ' -6'
                }
                fill="none"
                stroke="#bceff0"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      )}
      {editing &&
        (['left', 'right'] as const).map((side: Side) => {
          const pt = rim(h, side);
          return (
            <g
              key={side}
              data-foil-rim={side}
              transform={'translate(' + pt.x + ' ' + pt.y + ')'}
            >
              <circle r="9" fill="#f3c55f" stroke="#6b4c29" strokeWidth="2" />
              <circle r="4" fill="#f5f8ee" stroke="#736e58" />
              <circle r="17" fill="transparent" />
            </g>
          );
        })}
    </g>
  );
}
export function FairBoats({ boats, pick }: { boats: Boat[]; pick: number }) {
  return (
    <g>
      {boats.map((boat, i) => {
        const x = i === 0 ? 162 : 463,
          scale = i === pick ? 1.16 : 0.92,
          base = 215 + scale * boat.water.draft;
        return (
          <g
            key={boat.stop}
            data-foil-made={boat.stop}
            data-foil-shape={boat.hull.left + ',' + boat.hull.right}
            data-foil-friends={boat.cargo.join(' ')}
            data-foil-depth={boat.water.draft}
            data-foil-viewed={String(i === pick)}
          >
            <ellipse
              cx={x}
              cy={base + 12}
              rx={107 * scale}
              ry="8"
              fill="#95775e"
              opacity=".26"
            />
            <g
              transform={
                'translate(' + x + ' ' + base + ') scale(' + scale + ')'
              }
            >
              <Vessel
                h={boat.hull}
                cargo={boat.cargo}
                afloat
                waterline={boat.water.draft}
                uid={'fair-' + i}
              />
            </g>
            <g transform={'translate(' + (x - 19) + ' 265) scale(1.3)'}>
              <circle
                cx="15"
                cy="15"
                r="15"
                fill={i === pick ? '#f8deb0' : '#efe7c9'}
                stroke="#735d47"
              />
              <Dock stop={boat.stop} />
            </g>
            <rect
              x={x - 117}
              y="120"
              width="234"
              height="192"
              fill="transparent"
            />
          </g>
        );
      })}
    </g>
  );
}
