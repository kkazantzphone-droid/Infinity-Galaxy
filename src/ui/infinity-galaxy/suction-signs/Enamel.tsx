import enamel from './tiles.webp';
import {
  IDS,
  HALF,
  R,
  LIFT,
  OPEN,
  handle,
  tab,
  surface,
  type TileId,
  type Tile,
  type Table,
  type Point,
} from './seal';
const enamelColour: Record<TileId, string> = {
  duck: '#4385b2',
  sun: '#efba48',
  apple: '#bb5450',
  leaf: '#669763',
};
export function SealLens({
  table,
  depth,
  opening,
  leaking,
}: {
  table: Table;
  depth: number;
  opening: number;
  leaking: boolean;
}) {
  const { load, cup } = table,
    base = load?.height ?? OPEN - depth,
    h = base + (OPEN - base) * opening,
    pressure = load ? load.pressure + (1 - load.pressure) * opening : 1,
    tile = load
      ? table.tiles.find((p) => p.id === load.id)
      : surface(table).tile,
    left = tile ? tile.x - cup.x - HALF : 0,
    right = tile ? tile.x - cup.x + HALF : 0,
    groove = tile ? tile.x - cup.x + 24 : 0,
    raised = load ? LIFT * (1 - opening) : 0;
  // A section through the cup and tile, in the same units as the working tool.
  return (
    <g pointerEvents="none" aria-hidden="true" data-suction-lens="">
      <defs>
        <clipPath id="suction-section-lens">
          <circle cx="181" cy="148" r="52" />
        </clipPath>
      </defs>
      <path
        d="M143 185l-17 20"
        fill="none"
        stroke="#67472f"
        strokeWidth="13"
        strokeLinecap="round"
      />
      <circle
        cx="181"
        cy="148"
        r="55"
        fill="#e1ba76"
        stroke="#554738"
        strokeWidth="3"
      />
      <g clipPath="url(#suction-section-lens)">
        <circle cx="181" cy="148" r="52" fill="#264d56" />
        <g transform="translate(181 170) scale(1.48)">
          <path d="M-46 5H46V35H-46Z" fill="#846749" />
          <path d="M-48 5H48" stroke="#d8bd8a" strokeWidth="2" />
          <g transform={`translate(0 ${-raised})`}>
            {tile && (
              <>
                <rect
                  x={left}
                  y="0"
                  width={right - left}
                  height="4.3"
                  fill={enamelColour[tile.id]}
                />
                <path
                  d={`M${left} 0H${groove - 1.5}v2.5h3V0H${right}`}
                  fill="none"
                  stroke="#f6d69d"
                  strokeWidth="1.5"
                />
              </>
            )}
            <path
              data-suction-section-air=""
              d={`M-20 0Q-16 ${-h * 0.17} -12 ${-h * 0.76}Q0 ${-h * 1.2} 12 ${-h * 0.76}Q16 ${-h * 0.17} 20 0Z`}
              fill="#9ad7d5"
              stroke="#d4f1d4"
              strokeWidth="2"
            />
            <path
              d={`M-17 0Q-9 ${-h * 0.83} 0 ${-h * 0.82}Q9 ${-h * 0.83} 17 0Z`}
              fill="#3c777c"
            />
            {Array.from(
              { length: Math.max(1, Math.round((h * pressure) / 3.5)) },
              (_, i) => (
                <circle
                  key={i}
                  cx={((i % 3) - 1) * 6.5 + (Math.floor(i / 3) % 2) * 2}
                  cy={-h * (0.15 + Math.floor(i / 3) * 0.17)}
                  r="1.05"
                  fill="#f3eeba"
                />
              ),
            )}
            {leaking && (
              <path
                d="M12 -3q13 2 17-11m-5 2l6-3 1 6"
                fill="none"
                stroke="#fff084"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>
      </g>
    </g>
  );
}
export function Face({
  id,
  x = -45,
  y = -45,
  size = 90,
}: {
  id: TileId;
  x?: number;
  y?: number;
  size?: number;
}) {
  const i = IDS.indexOf(id);
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={`${(i % 2) * 100} ${Math.floor(i / 2) * 100} 100 100`}
      overflow="hidden"
      aria-hidden="true"
    >
      <image
        href={enamel}
        width="200"
        height="200"
        preserveAspectRatio="none"
      />
    </svg>
  );
}
export function EnamelTile({
  tile,
  layer,
  above = 0,
}: {
  tile: Tile;
  layer: number;
  above?: number;
}) {
  const { id, x, y } = tile;
  return (
    <g
      data-suction-tile={id}
      data-x={x}
      data-y={y}
      data-layer={layer}
      transform={`translate(${x} ${y - above})`}
    >
      <rect
        x={-HALF}
        y={-HALF + 3}
        width="90"
        height="90"
        fill="#403526"
        stroke="#483120"
        strokeWidth="2"
      />
      <Face id={id} />
      <rect
        x="-45"
        y="-45"
        width="90"
        height="90"
        fill="none"
        stroke="#85683e"
        strokeWidth="2"
      />
      <path
        data-suction-groove={id}
        d="M24 -45V45"
        fill="none"
        stroke="#433949"
        strokeWidth="3"
      />
      <path d="M26 -45V45" stroke="#ffe8b1" strokeWidth="1.5" opacity=".8" />
    </g>
  );
}
export function AimArrow({ a, b }: { a: Point; b: Point }) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy) || 1;
  const nx = dx / len,
    ny = dy / len;
  const d = `M${a.x} ${a.y}L${b.x} ${b.y}m${-nx * 10 + ny * 7} ${-ny * 10 - nx * 7}l${nx * 10 - ny * 7} ${ny * 10 + nx * 7}l${-nx * 10 - ny * 7} ${-ny * 10 + nx * 7}`;
  return (
    <g
      data-suction-cue=""
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path d={d} stroke="#433e36" strokeWidth="9" />
      <path d={d} stroke="#fff591" strokeWidth="4.3" />
    </g>
  );
}
export function RubberCup({
  table,
  depth,
  opening,
  displayScale,
}: {
  table: Table;
  depth: number;
  opening: number;
  displayScale: number;
}) {
  const air = table.load,
    h0 = air?.height ?? OPEN - depth,
    h = h0 + (OPEN - h0) * opening;
  const elevated = (air ? LIFT : 0) * (1 - opening);
  const x = table.cup.x,
    y = table.cup.y - elevated,
    knob = handle(table, depth),
    lip = tab(table);
  return (
    <g
      data-suction-tool=""
      data-x={table.cup.x}
      data-y={table.cup.y}
      data-lift={elevated}
    >
      <g transform={`translate(${x} ${y})`} pointerEvents="none">
        <circle
          data-suction-rim=""
          r={R}
          fill={air ? '#9ce5df70' : '#b4eaf452'}
          stroke="#245861"
          strokeWidth="2.4"
        />
        <path
          data-suction-dome=""
          data-height={h}
          data-pressure={air ? air.pressure + (1 - air.pressure) * opening : 1}
          data-trapped={
            air
              ? h * (air.pressure + (1 - air.pressure) * opening)
              : OPEN - depth
          }
          d={`M-20 1 C-17 ${-h * 0.21} -13 ${-h} 0 ${-h} S17 ${-h * 0.21} 20 1 Q0 13 -20 1Z`}
          fill="#68c7c9"
          fillOpacity=".70"
          stroke="#1b525d"
          strokeWidth="3"
        />
        <path
          d={`M-13 -2 Q-10 ${-h * 0.7} -5 ${-h * 0.75}`}
          stroke="#e6ffeb"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M-2 ${-h + 1}V${-h - 10}H3V${-h + 1}`}
          fill="#e1ae53"
          stroke="#815329"
          strokeWidth="1.8"
        />
        <ellipse
          data-suction-knob=""
          cx="0"
          cy={-h - 9}
          rx="13"
          ry="9"
          fill="#bc733d"
          stroke="#573523"
          strokeWidth="3"
        />
        <path
          d={`M-7 ${-h - 10}Q-3 ${-h - 15} 5 ${-h - 13}`}
          fill="none"
          stroke="#fbe1a5"
          strokeWidth="2"
        />
        <path
          data-suction-lip=""
          d={`M15 5Q24 ${9 - opening * 19} ${32 + opening * 9} ${1 - opening * 17}`}
          fill="none"
          stroke="#634b2d"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d={`M15 5Q24 ${9 - opening * 19} ${32 + opening * 9} ${1 - opening * 17}`}
          fill="none"
          stroke="#ffd574"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {((depth > 5 && !air) || opening > 0.15) && (
          <path
            data-suction-air=""
            d={
              opening > 0.15
                ? 'M45 -3l-9 5m15 6l-12-1'
                : 'M-27 4l-10 4m5-15l-8-2M29 9l8 3'
            }
            stroke="#f9f4ab"
            strokeWidth="2.4"
            fill="none"
            strokeLinecap="round"
          />
        )}
      </g>
      <ellipse
        data-suction-grip="handle"
        cx={knob.x}
        cy={y - h - 9}
        rx={Math.max(16, 23 / displayScale)}
        ry={Math.max(12, 23 / displayScale)}
        fill="transparent"
      />
      {air && (
        <ellipse
          data-suction-grip="tab"
          cx={lip.x + opening * 9}
          cy={y + 1 - opening * 17}
          rx={Math.max(10, 22 / displayScale)}
          ry={Math.max(8, 22 / displayScale)}
          fill="transparent"
        />
      )}
    </g>
  );
}
