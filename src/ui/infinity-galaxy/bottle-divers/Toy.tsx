import type { Diver, Frame, Trip } from './buoyancy';
import { air, surface, toys, trace } from './buoyancy';
import pieces from './pieces.webp';
export type Piece = Diver | 'scallop' | 'spiral';
const index = { crab: 0, turtle: 1, scallop: 2, spiral: 3 };
// Normalized points on the painted figures’ seats and on the two actual shell rings.
const anchor = {
  crab: [0.5, 0.9],
  turtle: [0.53, 0.91],
  scallop: [0.518, 0.132],
  spiral: [0.511, 0.117],
} as const;
export function Art({
  piece,
  x,
  y,
  size,
}: {
  piece: Piece;
  x: number;
  y: number;
  size: number;
}) {
  const i = index[piece],
    a = anchor[piece];
  return (
    <svg
      data-diver-piece={piece}
      x={x - a[0] * size}
      y={y - a[1] * size}
      width={size}
      height={size}
      viewBox={(i % 2) * 360 + ' ' + Math.floor(i / 2) * 360 + ' 360 360'}
      overflow="hidden"
    >
      <image href={pieces} width="720" height="720" />
    </svg>
  );
}
export function Toy({ id, f }: { id: Diver; f: Frame }) {
  const volume = air(id, f.s, f.y),
    height = volume / 2,
    wet = -61 + height;
  return (
    <g data-diver-body={id} transform={'translate(0 ' + f.y + ')'}>
      <path
        d="M-18 -26Q-20 -13 -28 -13H-48L-51 -17"
        fill="none"
        stroke="#67452b"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <Art piece={id} x={-40} y={-14} size={64} />
      <rect
        data-diver-air=""
        data-volume={volume}
        x="-18"
        y="-61"
        height={height}
        width="36"
        fill="#ffe59e"
        fillOpacity=".9"
      />
      <rect
        data-diver-water=""
        x="-18"
        y={wet}
        width="36"
        height={41 - height}
        fill="#379eac"
        fillOpacity=".83"
      />
      <path d={'M-18 ' + wet + 'h36'} stroke="#ecffed" strokeWidth="2.6" />
      <path
        d="M-21 -19V-58Q-21 -65 -14 -65H14Q21 -65 21 -58V-19"
        fill="none"
        stroke="#493a37"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M-19 -22V-57Q-19 -63 -13 -63H13Q19 -63 19 -57V-22"
        fill="none"
        stroke="#f2d394"
        strokeWidth="2.5"
      />
      <path
        d="M-12 -54v10"
        stroke="#fff9d6"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M-23 -20h9m28 0h9M-14 -20l5 8v7Q-9 4 -4 4Q1 4 0 0"
        fill="none"
        stroke="#573e2b"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M-14 -21l6 9v8Q-8 3 -4 3Q0 3 0 0"
        fill="none"
        stroke="#ffda74"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle data-diver-hook="" cx="0" cy="0" r="1.6" fill="#ffdd81" />
    </g>
  );
}
export function Well({
  trip,
  at,
  kind,
  chart = false,
}: {
  trip: Trip;
  at: number;
  kind: string;
  chart?: boolean;
}) {
  const f = trip.frames[at] ?? trip.frames[0];
  if (!f) return null;
  const { id } = trip,
    shelf = toys[id].shelf;
  return (
    <g
      data-diver-well={kind}
      data-id={id}
      data-y={f.y}
      data-v={f.v}
      data-s={f.s}
      data-time={f.t}
      data-loaded={f.loaded}
      data-frame={at}
      data-count={trip.frames.length}
      data-mark={f.mark}
    >
      {chart && (
        <g transform="translate(36 0)">
          <path
            d={'M0 ' + surface + 'v178'}
            fill="none"
            stroke="#bfd8c6"
            strokeWidth="2"
          />
          <path
            data-diver-trace=""
            transform={'translate(0 ' + surface + ')'}
            d={trace(trip.frames, at)}
            fill="none"
            stroke={id === 'crab' ? '#ffba7d' : '#e0e884'}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      )}
      <g transform={'translate(0 ' + (shelf + 33) + ')'}>
        <path
          d="M51 -13L79 0L52 7Z"
          fill="#786044"
          stroke="#4c4039"
          strokeWidth="2"
        />
        <g
          data-diver-shelf=""
          transform={'rotate(' + (f.loaded ? -82 : 0) + ' 52 0)'}
        >
          <path
            d="M-17 0Q-20 -3 -12 -4L53 -4L55 3L-12 3Z"
            fill="#b68e59"
            stroke="#604a38"
            strokeWidth="1.5"
          />
        </g>
        <circle cx="52" r="4" fill="#e1b06a" />
      </g>
      <g
        data-diver-charm=""
        data-eye-y={f.loaded ? f.y : shelf}
        transform={'translate(0 ' + (f.loaded ? f.y : shelf) + ')'}
      >
        <Art
          piece={id === 'crab' ? 'scallop' : 'spiral'}
          x={0}
          y={0}
          size={43}
        />
      </g>
      <Toy id={id} f={f} />
    </g>
  );
}
export function Bottle({ s }: { s: number }) {
  const l = 182 + 38 * s,
    r = 518 - 38 * s;
  const outline =
    'M290 36H410V52Q411 57 431 62Q512 73 518 100C520 143 ' +
    r +
    ' 160 ' +
    r +
    ' 205S520 280 518 317Q517 351 485 357Q354 371 216 357Q183 351 182 317C178 280 ' +
    l +
    ' 251 ' +
    l +
    ' 205S178 142 182 100Q188 73 269 62Q289 56 290 51Z';
  return (
    <g data-diver-bottle="" data-s={s}>
      <defs>
        <clipPath id="diver-inner">
          <path d={outline} />
        </clipPath>
        <linearGradient id="diver-pool" x2="0" y2="1">
          <stop stopColor="#b2e2d4" />
          <stop offset=".5" stopColor="#80c7c3" />
          <stop offset="1" stopColor="#57a9b0" />
        </linearGradient>
      </defs>
      <ellipse
        cx="350"
        cy="359"
        rx="162"
        ry="12"
        fill="#315955"
        opacity=".27"
      />
      <path
        d={outline}
        fill="#c6edef"
        fillOpacity=".39"
        stroke="#577e7c"
        strokeWidth="6"
      />
      <g clipPath="url(#diver-inner)">
        <rect
          x="167"
          y={82 - 3 * s}
          width="365"
          height="290"
          fill="url(#diver-pool)"
          fillOpacity=".92"
        />
        <path
          d={
            'M178 ' +
            (83 - 3 * s) +
            'Q267 ' +
            (79 - 3 * s) +
            ' 347 ' +
            (83 - 3 * s) +
            'T522 ' +
            (82 - 3 * s)
          }
          stroke="#f0faf1"
          fill="none"
          strokeWidth="3"
        />
        <path
          d="M175 347Q229 336 285 350Q350 366 412 351T529 344V373H175Z"
          fill="#d5bb89"
        />
        <path
          d="M211 349q-2 -18 -7 -28q14 15 13 27m259 1q-2 -14 5 -31q-1 14 2 24q3 -11 9 -15"
          fill="none"
          stroke="#719766"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <path d={outline} stroke="#f4f3d9" strokeWidth="2.5" fill="none" />
      <rect
        x="284"
        y="25"
        width="131"
        height="17"
        rx="5"
        fill="#b87943"
        stroke="#654b37"
        strokeWidth="3"
      />
      <path d="M293 30h111m-109 7h107" stroke="#e1ad6e" strokeWidth="2" />
    </g>
  );
}
