import {
  basePoint,
  cornerUV,
  corners,
  geometry,
  leg,
  reactions,
  stones,
  type Corner,
  type Picnic,
  type Point,
  type Table,
} from './table';
import foods from './foods.webp';
const marks = ['#b5dfcd', '#f4be5c', '#d7adec', '#fc9e88'];
const points = (p: Point[]) => p.map((q) => q.x + ',' + q.y).join(' ');
export function Food({
  kind,
  x,
  y,
  size = 69,
}: {
  kind: Picnic;
  x: number;
  y: number;
  size?: number;
}) {
  return (
    <svg
      data-table-food={kind}
      x={x - size / 2}
      y={y - (size * 231) / 240}
      width={size}
      height={size}
      viewBox={kind === 'tea' ? '0 0 240 240' : '240 0 240 240'}
      style={{ overflow: 'hidden' }}
    >
      <image href={foods} width="480" height="240" />
    </svg>
  );
}
export function CornerMark({
  i,
  x,
  y,
  r = 8,
}: {
  i: Corner;
  x: number;
  y: number;
  r?: number;
}) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + r / 8 + ')'}
      stroke="#493a29"
      strokeWidth="1.7"
      fill={marks[i]}
    >
      {i === 0 ? (
        <circle r="7" />
      ) : i === 1 ? (
        <path d="m0 -8 8 8 -8 8 -8 -8Z" />
      ) : i === 2 ? (
        <path d="m0 -8 8 14h-16Z" />
      ) : (
        <path d="M-6 -6h12v12H-6Z" />
      )}
    </g>
  );
}
function Cue({
  x,
  y,
  horizontal = false,
}: {
  x: number;
  y: number;
  horizontal?: boolean;
}) {
  return (
    <g
      data-table-cue={horizontal ? 'slide' : 'press'}
      transform={
        'translate(' + x + ' ' + y + ')' + (horizontal ? ' rotate(-90)' : '')
      }
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      pointerEvents="none"
    >
      <path d="M0 -34 V-7 m-9 -9 9 10 9 -10" stroke="#483823" strokeWidth="9" />
      <path
        d="M0 -34 V-7 m-9 -9 9 10 9 -10"
        stroke="#fff4a8"
        strokeWidth="4.3"
      />
    </g>
  );
}
export function TableArt({
  kind,
  table,
  selected = 3,
  cue = '',
  active = false,
  heldDish = null,
}: {
  kind: Picnic;
  table: Table;
  selected?: Corner;
  cue?: string;
  active?: boolean;
  heldDish?: Point | null;
}) {
  const g = geometry(kind, table),
    loads = reactions(kind, table),
    surface = (u: number, v: number, h = leg) => g.project(u, v, h);
  const shape = (h: number) =>
    corners.map((i) => {
      const p = cornerUV(i);
      return surface(p.x * 1.065, p.y * 1.1, h);
    });
  const top = shape(leg),
    front = top.map((q) => ({ x: q.x, y: q.y + 6 })),
    gapFoot = g.low[g.gap[g.low[0]] >= g.gap[g.low[1]] ? 0 : 1],
    cap = kind === 'tea' ? '#6a9da7' : '#cd8e80',
    edge = kind === 'tea' ? '#356579' : '#945b50';
  const plate =
    heldDish ??
    (table.dish ? surface(table.dish.x, table.dish.y) : { x: 509, y: 353 });
  return (
    <g
      data-table-drawing={kind}
      data-shims={table.shims.join(',')}
      data-lean={table.lean}
      data-flat={g.flat}
      data-delta={g.delta}
      data-load-x={table.load.x}
      data-load-y={table.load.y}
    >
      {corners.map((i) => {
        const p = basePoint(i),
          y = p.y - stones[kind][i],
          w = table.shims[i],
          tip = p.x + (56 * w) / 24,
          L = tip - 56,
          u = cornerUV(i),
          toe = surface(u.x, u.y, 0);
        return (
          <g
            key={i}
            data-table-bearing={i}
            data-height={g.h[i]}
            data-ground={stones[kind][i]}
            data-shim={w}
            data-gap={g.gap[i]}
            data-load={loads[i]}
          >
            <path
              d={
                'M' +
                (p.x - 76) +
                ' ' +
                y +
                ' l16 -7 57 1 32 6 -4 13 -25 6 -62 -7Z'
              }
              fill="#9caaa0"
              stroke="#58695d"
              strokeWidth="2"
            />
            <path
              d={'M' + (p.x - 75) + ' ' + y + ' l15 -6 56 1 31 5 -34 4 -54 -1Z'}
              fill="#c6cec0"
            />
            <path
              d={'M' + (p.x - 55) + ' ' + (y + 6) + ' l8 1 7 -1 m33 4 9 -2'}
              fill="none"
              stroke="#78887f"
              strokeWidth="2"
            />
            <path
              data-table-wedge={i}
              d={'M' + L + ' ' + y + ' v-24 l56 24Z'}
              fill="#d89a43"
              stroke="#744822"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d={'M' + (L + 4) + ' ' + (y - 17) + ' l27 12 -23 -4'}
              fill="none"
              stroke="#f4c278"
              strokeWidth="2"
            />
            <circle
              cx={L + 9}
              cy={y - 10}
              r="5"
              fill="#946021"
              stroke="#e9b86a"
              strokeWidth="2"
            />
            <path
              data-table-cap={i}
              d={'M' + (toe.x - 9) + ' ' + (toe.y + g.gap[i]) + ' h18'}
              stroke="#81683f"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {g.gap[i] > 0.7 && (
              <g data-table-gap={i} stroke="#614155" pointerEvents="none">
                <path
                  d={'M' + (toe.x + 12) + ' ' + toe.y + ' v' + g.gap[i]}
                  strokeDasharray="3 2"
                  strokeWidth="2"
                />
                <path
                  d={
                    'M' +
                    (toe.x + 9) +
                    ' ' +
                    toe.y +
                    ' h6 m-6 ' +
                    g.gap[i] +
                    ' h6'
                  }
                  fill="none"
                  strokeWidth="2"
                />
              </g>
            )}
          </g>
        );
      })}
      {[0, 1, 3, 2].map((k) => {
        const i = k as Corner,
          p = cornerUV(i),
          a = surface(p.x, p.y, leg - 3),
          z = surface(p.x, p.y, 0);
        return (
          <g key={i} data-table-leg={i}>
            <path
              d={
                'M' +
                (a.x - 6) +
                ' ' +
                a.y +
                ' L' +
                (z.x - 4) +
                ' ' +
                (z.y - 3) +
                ' Q' +
                z.x +
                ' ' +
                (z.y + 2) +
                ' ' +
                (z.x + 4) +
                ' ' +
                (z.y - 3) +
                ' L' +
                (a.x + 7) +
                ' ' +
                a.y +
                'Z'
              }
              fill={edge}
              stroke="#543e2e"
              strokeWidth="1.7"
            />
            <path
              d={
                'M' +
                (a.x - 2) +
                ' ' +
                (a.y + 4) +
                ' L' +
                (z.x - 1) +
                ' ' +
                (z.y - 7)
              }
              stroke={cap}
              strokeWidth="2.4"
            />
            <circle
              data-table-toe={i}
              data-x={z.x}
              data-y={z.y}
              cx={z.x}
              cy={z.y - 3}
              r="3"
              fill="#705029"
            />
            {loads[i] > 0.008 && (
              <path
                data-table-pressure={i}
                d={'M' + (z.x - 5) + ' ' + (z.y + 2) + ' h10'}
                stroke="#f4b044"
                strokeWidth={2 + loads[i] * 3}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
      <polygon
        points={points(front)}
        fill={edge}
        stroke="#513e2e"
        strokeWidth="3"
      />
      <polygon
        data-table-top=""
        points={points(top)}
        fill={cap}
        stroke="#573e2c"
        strokeWidth="2.7"
        strokeLinejoin="round"
      />
      {[-0.52, 0, 0.53].map((v) => (
        <polyline
          key={v}
          points={points([surface(-1.04, v), surface(1.03, v)])}
          fill="none"
          stroke={edge}
          strokeWidth="1.5"
        />
      ))}
      {[-0.72, 0.1, 0.76].map((x, i) => (
        <polyline
          key={x}
          points={points([
            surface(x - 0.15, 0.32),
            surface(x, 0.28),
            surface(x + 0.13, 0.34 + i * 0.014),
          ])}
          fill="none"
          stroke="#ffe0ab"
          opacity=".65"
          strokeWidth="1.5"
        />
      ))}
      {corners.map((i) => {
        const p = cornerUV(i),
          a = surface(p.x, p.y);
        return (
          <g
            key={i}
            data-table-corner={i}
            data-x={a.x}
            data-y={a.y}
            transform={'translate(' + a.x + ' ' + a.y + ')'}
          >
            {active && selected === i && (
              <ellipse
                rx="15"
                ry="11"
                fill="none"
                stroke="#fff3ba"
                strokeWidth="3"
              />
            )}
            <CornerMark i={i} x={0} y={0} r={8} />
            {active && (
              <circle data-table-press={i} r="45" fill="transparent" />
            )}
          </g>
        );
      })}
      {active &&
        corners.map((i) => {
          const p = basePoint(i),
            y = p.y - stones[kind][i],
            x = p.x + (56 * table.shims[i]) / 24 - 47;
          return (
            <g
              key={i}
              data-table-handle={i}
              data-x={x}
              data-y={y - 10}
              transform={'translate(' + x + ' ' + (y - 10) + ')'}
            >
              <circle data-table-grip={i} r="45" fill="transparent" />
            </g>
          );
        })}
      {(active || table.dish) && (
        <g
          data-table-serving=""
          data-x={plate.x}
          data-y={plate.y}
          data-u={table.dish?.x}
          data-v={table.dish?.y}
        >
          <Food
            kind={kind}
            x={plate.x}
            y={plate.y}
            size={active && !table.dish && !heldDish ? 65 : 72}
          />
          {active && (
            <rect
              data-table-food-grip=""
              x={plate.x - 47}
              y={plate.y - 80}
              width="94"
              height="94"
              fill="transparent"
            />
          )}
        </g>
      )}
      {active && cue === 'press' && (
        <Cue {...surface(cornerUV(gapFoot).x, cornerUV(gapFoot).y)} />
      )}
      {active && cue === 'shim' && !g.flat && (
        <Cue
          x={basePoint(gapFoot).x + (56 * table.shims[gapFoot]) / 24 - 47}
          y={basePoint(gapFoot).y - stones[kind][gapFoot] - 10}
          horizontal
        />
      )}
      {active && cue === 'serve' && g.flat && !table.dish && !heldDish && (
        <path
          data-table-cue="serve"
          d={'M495 297 Q476 206 410 190 m12 -4 -13 3 6 12'}
          fill="none"
          stroke="#925b32"
          strokeWidth="4.2"
          strokeDasharray="7 4"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}
