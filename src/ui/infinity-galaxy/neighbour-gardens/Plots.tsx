import { memo } from 'react';
import type { Flower, GardenMap } from './plan';
import {
  bloomSize,
  cells,
  flowers,
  kinds,
  plot,
  touchingCorners,
  walls,
  type Garden,
  type Point,
  type Wall,
} from './planting';
import atlas from './flowers.webp';
import morning from './morning.webp';
import evening from './evening.webp';
export function Sprite({
  index,
  at,
  size,
  anchor = { x: 128, y: 128 },
}: {
  index: number;
  at: Point;
  size: number;
  anchor?: Point;
}) {
  const col = index % 3,
    row = Math.floor(index / 3);
  return (
    <svg
      aria-hidden="true"
      x={at.x - (size * anchor.x) / 256}
      y={at.y - (size * anchor.y) / 256}
      width={size}
      height={size}
      viewBox={`${col * 256} ${row * 256} 256 256`}
      overflow="hidden"
    >
      <image href={atlas} width="768" height="512" />
    </svg>
  );
}
export function Sprig({
  kind,
  root,
  size = bloomSize,
}: {
  kind: Flower;
  root: Point;
  size?: number;
}) {
  return (
    <Sprite
      index={kinds.indexOf(kind)}
      at={root}
      size={size}
      anchor={{ x: 128, y: 218 }}
    />
  );
}
export function Bee({
  head,
  held = false,
  facing = 1,
}: {
  head: Point;
  held?: boolean;
  facing?: number;
}) {
  return (
    <g
      data-tuva-bee=""
      data-head-x={head.x}
      data-head-y={head.y}
      data-facing={facing}
      data-held={held}
      transform={`translate(${head.x} ${head.y}) scale(${facing} 1)`}
    >
      <ellipse cx="-18" cy="13" rx="20" ry="5" fill="#362d23" opacity=".3" />
      <Sprite
        index={4}
        at={{ x: 0, y: 0 }}
        size={69}
        anchor={{ x: 204, y: 140 }}
      />
    </g>
  );
}
function StoneLine({ line, clash }: { line: Wall; clash: boolean }) {
  const { start, end, a, b } = line,
    length = Math.hypot(end.x - start.x, end.y - start.y),
    angle = end.x === start.x ? 90 : 0,
    colors = ['#aa9783', '#beac99', '#8a9380', '#b6a08b', '#989187'];
  return (
    <g
      data-tuva-wall=""
      data-a={a}
      data-b={b}
      data-clash={clash}
      data-x1={start.x}
      data-y1={start.y}
      data-x2={end.x}
      data-y2={end.y}
      transform={`translate(${start.x} ${start.y}) rotate(${angle})`}
    >
      <path
        d={`M0 1H${length}`}
        stroke="#514333"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {Array.from({ length: 6 }, (_, i) => {
        const grain = (i * 17 + start.x + start.y) % 5,
          step = length / 6,
          left = i * step + 1,
          right = (i + 1) * step - 1,
          h = 3 + grain * 0.36;
        return (
          <g key={i}>
            <path
              d={`M${left} 0q1 -${h} 4 -${h + 0.7}l${step - 10} -.7q4 1 4 5l-2 2-${step - 8} 1Z`}
              fill={colors[grain]}
              stroke="#6b6554"
              strokeWidth=".9"
            />
            <path
              d={`M${left + 3} ${-h + 1}q${step * 0.29} -1.3 ${right - left - 5} -.5`}
              fill="none"
              stroke="#ded0ac"
              strokeWidth="1.25"
            />
          </g>
        );
      })}
      {clash && (
        <>
          <path d={`M0 0H${length}`} stroke="#6f2948" strokeWidth="6" />
          <path
            d={`M0 0H${length}`}
            stroke="#ffeeae"
            strokeWidth="4"
            strokeDasharray="4.3 7"
          />
        </>
      )}
    </g>
  );
}
export const Plots = memo(function Plots({
  map,
  garden,
  twilight = false,
  search = null,
  hover = null,
}: {
  map: GardenMap;
  garden: Garden;
  twilight?: boolean;
  search?: Flower | null;
  hover?: number | null;
}) {
  const blossoms = flowers(map, garden),
    soil = ['#ffc47f', '#d3c28b', '#bac889', '#ffb297', '#d0b1ed', '#d5d9c2'];
  return (
    <g data-tuva-plots="">
      <image
        href={twilight ? evening : morning}
        x="0"
        y="-19"
        width="600"
        height="529"
        preserveAspectRatio="none"
      />
      {Array.from(new Set(map.flat())).map((id) => (
        <path
          key={id}
          data-tuva-soil={id}
          d={cells(map)
            .filter((t) => t.id === id)
            .map((t) => `M${t.x} ${t.y}h${plot.w}v${plot.h}h-${plot.w}Z`)
            .join('')}
          fill={hover === id ? '#fff5b3' : soil[id]}
          opacity={hover === id ? 0.36 : 0.15}
        />
      ))}
      {cells(map)
        .filter((t) => !garden.plants[t.id])
        .map((t) => (
          <g
            key={t.cell}
            transform={`translate(${t.x + plot.w / 2} ${t.y + plot.h * 0.65})`}
          >
            <ellipse rx="9" ry="3" fill="#473720" opacity=".75" />
            <path
              d="M-10 1q8 6 19 1"
              stroke="#cd9b72"
              fill="none"
              strokeWidth="1.6"
            />
          </g>
        ))}
      {walls(map).map((w) => (
        <StoneLine
          key={[w.start.x, w.start.y, w.end.x, w.end.y].join('-')}
          line={w}
          clash={
            w.b >= 0 &&
            !!garden.plants[w.a] &&
            garden.plants[w.a] === garden.plants[w.b]
          }
        />
      ))}
      {touchingCorners(map)
        .filter(
          (c) =>
            garden.plants[c.a] && garden.plants[c.a] === garden.plants[c.b],
        )
        .map((c) => (
          <g
            key={c.a + '-' + c.b}
            data-tuva-corner=""
            transform={`translate(${c.point.x} ${c.point.y})`}
          >
            <circle r="7" fill="#41614a" stroke="#ffe59e" strokeWidth="1.5" />
            <path
              d="m-4 0 2.4 2.6L4-3"
              stroke="#fff1a9"
              strokeWidth="1.6"
              fill="none"
            />
          </g>
        ))}
      {blossoms.map((t) => (
        <g
          key={t.cell}
          data-tuva-bloom=""
          data-bed-id={t.id}
          data-cell={t.cell}
          data-kind-name={t.kind}
          data-pollen-x={t.head.x}
          data-pollen-y={t.head.y}
          data-root-x={t.root.x}
          data-root-y={t.root.y}
          className={t.kind === search ? 'tuva-found' : undefined}
        >
          {t.kind === search && (
            <ellipse
              cx={t.head.x}
              cy={t.head.y}
              rx="29"
              ry="23"
              fill="#ffe997"
              opacity=".32"
              stroke="#fff1a8"
              strokeWidth="2.4"
            />
          )}
          <ellipse
            cx={t.root.x + 2}
            cy={t.root.y - 1}
            rx="19"
            ry="3.7"
            fill="#493923"
            opacity=".42"
          />
          <Sprig kind={t.kind} root={t.root} />
        </g>
      ))}
    </g>
  );
});
