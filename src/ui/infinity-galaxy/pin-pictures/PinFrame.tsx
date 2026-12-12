import type { ReactNode } from 'react';
import { memo } from 'react';
import { centres, project, cols, type Relief } from './pegs';
const coord = (x: number, y: number, side: boolean, z = 0) => {
  const p = project({ x, y }, z, side);
  return p.x + ',' + p.y;
};
function outline(w: number, h: number, side: boolean, z: number) {
  return [
    [-w + 6, -h],
    [w - 6, -h],
    [w, -h + 6],
    [w, h - 6],
    [w - 6, h],
    [-w + 6, h],
    [-w, h - 6],
    [-w, -h + 6],
  ]
    .map(([x = 0, y = 0]) => coord(x, y, side, z))
    .join(' ');
}
const Pins = memo(function Pins({
  heights,
  side,
  placing,
}: {
  heights: number[];
  side: boolean;
  placing: boolean;
}) {
  return (
    <g pointerEvents="none">
      {centres.map((p, i) => {
        const z = heights[i] ?? 0,
          foot = project(p, 0, side),
          head = project(p, z, side);
        const left = i % cols ? (heights[i - 1] ?? 0) : 0,
          above = heights[i - cols] ?? 0;
        const light = Math.max(
          32,
          Math.min(83, 43 + z * 1.05 + (z - left) * 1.3 + (z - above) * 0.95),
        );
        return (
          <g
            key={i}
            data-pin-index={i}
            data-height={z}
            opacity={placing && !z ? 0.25 : 1}
          >
            <line
              data-pin-shaft=""
              x1={foot.x}
              y1={foot.y}
              x2={head.x}
              y2={head.y}
              stroke={z ? '#925b36' : '#22444b'}
              strokeWidth={side ? 4.8 : 5.7}
            />
            <ellipse
              data-pin-head=""
              cx={head.x}
              cy={head.y}
              rx={z > 0 ? 4.7 : 3.85}
              ry={(z > 0 ? 4.7 : 3.85) * (side ? 0.55 : 1)}
              fill={
                z > 0
                  ? 'hsl(' + Math.round(28 + z * 0.44) + ' 78% ' + light + '%)'
                  : '#3e5e62'
              }
              stroke={z > 0 ? '#523b32' : '#1c373d'}
              strokeWidth={z > 0 ? 0.6 : 0.85}
            />
          </g>
        );
      })}
    </g>
  );
});
export function PinFrame({
  relief,
  id,
  side = false,
  placing = false,
  children,
}: {
  relief: Relief;
  id: string;
  side?: boolean;
  placing?: boolean;
  children?: ReactNode;
}) {
  return (
    <g
      data-pin-relief={id}
      data-shape={relief.shape}
      data-x={relief.pose.x}
      data-y={relief.pose.y}
      data-angle={relief.pose.angle}
      data-side={side}
    >
      <g pointerEvents="none">
        <polygon
          points={outline(159, 93, side, -6)}
          fill="#553126"
          stroke="#382a26"
          strokeWidth="2"
        />
        <polygon
          points={outline(159, 93, side, 0)}
          fill="#c38a53"
          stroke="#775035"
          strokeWidth="2"
        />
        <polygon
          points={outline(151, 85, side, 0)}
          fill="#23424a"
          stroke="#624633"
          strokeWidth="2"
        />
        {[-1, 1].flatMap((a) =>
          [-1, 1].map((b) => {
            const p = project({ x: a * 153, y: b * 87 }, 0, side);
            return (
              <circle
                key={a + ',' + b}
                cx={p.x}
                cy={p.y}
                r="2"
                fill="#ffda91"
                stroke="#735236"
                strokeWidth=".7"
              />
            );
          }),
        )}
      </g>
      {children}
      <Pins heights={relief.heights} side={side} placing={placing} />
    </g>
  );
}
