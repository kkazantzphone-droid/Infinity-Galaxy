import { useId } from 'react';
import {
  angle,
  exhibitPositions,
  type Revealed,
  outline,
  radius,
  sizes,
  walls,
  type FamilyToy,
  type Family,
  type Charm,
  type Size,
  type Layer,
  type Point,
} from './nesting';
import frontArt from './families.webp';
import backArt from './backs.webp';
export function PaintLibrary() {
  return (
    <defs>
      <image
        id="nest-front-art"
        href={frontArt}
        x="0"
        y="0"
        width="640"
        height="320"
        preserveAspectRatio="none"
      />
      <image
        id="nest-back-art"
        href={backArt}
        x="0"
        y="0"
        width="640"
        height="320"
        preserveAspectRatio="none"
      />
    </defs>
  );
}
const framing = {
  owl: { x: 52.8, right: 266.4, top: 18.4, seam: 192.8, base: 307.6 },
  fox: { x: 53.6, right: 266.4, top: 18.4, seam: 192, base: 306.8 },
};
export function Token({ kind }: { kind: Charm }) {
  const path =
    kind === 'star'
      ? 'M0-12 3.9-4.1 12-3 6 3.1 7.5 11 0 7.1 -7.5 11 -6 3.1 -12-3 -3.9-4.1Z'
      : kind === 'heart'
        ? 'M0 10C-22-3-7-19 0-8 9-19 21-4 0 10Z'
        : 'M-9 10Q-16-9 11-13Q16 6-9 10ZM-8 9L7-8';
  return (
    <g data-nest-charm={kind}>
      <path
        d={path}
        fill={
          kind === 'star' ? '#ffcd58' : kind === 'heart' ? '#dd6880' : '#72baa1'
        }
        stroke="#573a35"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="-2" cy="-4" r="1.5" fill="#fff6c9" />
    </g>
  );
}
function Half({
  family,
  size,
  cap,
  yaw = 0,
  charm,
  layer,
}: {
  family: Family;
  size: Size;
  cap: boolean;
  yaw?: number;
  charm?: Charm;
  layer?: Layer;
}) {
  const id = useId(),
    a = sizes[size],
    f = framing[family],
    w = f.right - f.x,
    sourceX = (family === 'fox' ? 320 : 0) + f.x,
    sourceY = cap ? f.top : f.seam,
    sourceH = cap ? f.seam - f.top : f.base - f.seam,
    y = cap ? -a.top : 0,
    h = cap ? a.top : a.base,
    rad = (angle(yaw) * Math.PI) / 180;
  const phi = ((angle(yaw) + 90) % 180) - 90,
    joinX = Math.sin((phi * Math.PI) / 180) * a.r,
    shrink = Math.cos((phi * Math.PI) / 180);
  const path = outline(size, cap),
    slices = angle(yaw) % 180 === 0 ? 1 : 24;
  return (
    <g
      data-nest-half={cap ? 'cap' : 'base'}
      data-nest-size={size}
      data-nest-family={family}
      data-nest-yaw={angle(yaw)}
      data-nest-layer={layer?.level}
      data-offset={layer?.offset}
      data-depth={layer?.depth}
      data-angle={layer?.angle}
    >
      <defs>
        <clipPath id={id}>
          <polygon points={path} />
        </clipPath>
      </defs>
      <polygon
        points={path}
        fill={family === 'owl' ? '#b17f54' : '#b36a3f'}
        stroke="#67472f"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${id})`}>
        {Array.from({ length: slices === 1 ? 1 : 16 }, (_, row) => {
          const rows = slices === 1 ? 1 : 16,
            fraction = (row + 0.5) / rows;
          const localY = y + (h * row) / rows;
          const half = rows === 1 ? a.r : radius(size, y + h * fraction);
          // The source is a painted silhouette. Sample each latitude from its own painted edges.
          const leftEdge = [
            0.04, 0.375, 0.506, 0.59, 0.65, 0.71, 0.745, 0.77, 0.79, 0.8, 0.81,
            0.81, 0.815, 0.84, 0.865, 0.9, 0.93, 0.96, 0.98, 0.995, 1,
          ];
          const rowAt = fraction * (leftEdge.length - 1),
            index = Math.floor(rowAt),
            tween = rowAt - index;
          const breadth =
            rows === 1
              ? 1
              : ((leftEdge[index] ?? 1) * (1 - tween) +
                  (leftEdge[index + 1] ?? 1) * tween) *
                0.975;
          const paintWidth = w * breadth;
          return Array.from({ length: slices }, (_, i) => {
            const l = -Math.PI / 2 + (Math.PI * i) / slices,
              r = -Math.PI / 2 + (Math.PI * (i + 1)) / slices,
              lo = Math.sin(l),
              hi = Math.sin(r),
              isBack = Math.cos((l + r) / 2 - rad) < 0;
            const source = (longitude: number) =>
              (1 + (isBack ? -1 : 1) * Math.sin(longitude - rad)) / 2;
            const u = source(l),
              v = source(r);
            return (
              <svg
                key={row + '-' + i}
                x={lo * half - 0.15}
                y={localY - 0.15}
                width={(hi - lo) * half + 0.4}
                height={h / rows + 0.4}
                viewBox={`${sourceX + (w - paintWidth) / 2 + Math.min(u, v) * paintWidth} ${sourceY + (sourceH * row) / rows} ${Math.max(0.05, Math.abs(v - u) * paintWidth)} ${sourceH / rows}`}
                preserveAspectRatio="none"
                overflow="hidden"
              >
                <use href={isBack ? '#nest-back-art' : '#nest-front-art'} />
              </svg>
            );
          });
        })}
        {size > 0 && (
          <g
            data-nest-seam-ink=""
            transform={`translate(${joinX} 0) scale(${(Math.max(0.12, shrink) * a.r) / 56} ${a.r / 56})`}
          >
            <path
              d={
                cap
                  ? 'M-8 0Q-12-10-4-18 7-14 8 0Z'
                  : 'M-8 0Q-7 9 2 15 10 8 8 0Z'
              }
              fill="#f3c35f"
              stroke="#67472c"
              strokeWidth="2"
            />
            <path
              d={cap ? 'M0 0L-3-13' : 'M0 0L2 11'}
              stroke="#744d2f"
              strokeWidth="1.7"
            />
          </g>
        )}
        {charm && (
          <g transform="translate(0 10) scale(.8)">
            <Token kind={charm} />
          </g>
        )}
      </g>
    </g>
  );
}
export function Cap({
  family,
  size,
  p,
  yaw,
  raised = false,
}: {
  family: Family;
  size: Size;
  p: Point;
  yaw: number;
  raised?: boolean;
}) {
  const r = sizes[size].r,
    w = walls[size];
  return (
    <g data-nest-wood="cap" transform={`translate(${p.x} ${p.y})`}>
      <Half family={family} size={size} cap yaw={yaw} />
      {raised && (
        <g>
          <ellipse
            rx={r}
            ry="4.3"
            fill="#b68e64"
            stroke="#5d402c"
            strokeWidth="1.5"
          />
          <ellipse rx={r - w} ry="2.7" fill="#64432e" />
        </g>
      )}
    </g>
  );
}
export function Mouth({ size, p }: { size: Size; p: Point }) {
  const r = sizes[size].r;
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <ellipse rx={r} ry="9" fill="#dfb780" stroke="#634230" strokeWidth="2" />
      <ellipse
        data-nest-opening=""
        rx={r - walls[size]}
        ry="6.8"
        fill="#513e35"
      />
    </g>
  );
}
export function Base({
  family,
  size,
  p,
  charm,
  layer,
}: {
  family: Family;
  size: Size;
  p: Point;
  charm?: Charm;
  layer?: Layer;
}) {
  return (
    <g data-nest-wood="base" transform={`translate(${p.x} ${p.y})`}>
      <Half
        family={family}
        size={size}
        cap={false}
        {...(charm ? { charm } : {})}
        {...(layer ? { layer } : {})}
      />
    </g>
  );
}
export function ClosedToy({
  t,
  size,
  foot,
}: {
  t: FamilyToy;
  size: Size;
  foot: Point;
}) {
  const p = { x: foot.x, y: foot.y - sizes[size].base },
    layer = t.layers.find((l) => l.level === size);
  return (
    <g data-nest-closed={size}>
      <Base
        family={t.family}
        size={size}
        p={p}
        {...(size === 0 ? { charm: t.charm } : {})}
        {...(layer ? { layer } : {})}
      />
      <Cap family={t.family} size={size} p={p} yaw={layer?.angle ?? 0} />
    </g>
  );
}
export function Exhibit({
  t,
  openness,
  placed = {},
}: {
  t: FamilyToy;
  openness: number;
  placed?: Revealed;
}) {
  const { outerBase, outerCap, midBase, midCap, tiny } = exhibitPositions(
      t,
      openness,
      placed,
    ),
    mid = t.layers.find((l) => l.level === 1),
    outer = t.layers.find((l) => l.level === 2),
    f = t.family;
  return (
    <g data-nest-exhibit="" data-open={openness}>
      <Mouth size={2} p={outerBase} />
      <Mouth size={1} p={midBase} />
      <ClosedToy
        t={t}
        size={0}
        foot={{ x: tiny.x, y: tiny.y + sizes[0].base }}
      />
      <Base family={f} size={1} p={midBase} {...(mid ? { layer: mid } : {})} />
      <Cap
        family={f}
        size={1}
        p={midCap}
        yaw={mid?.angle ?? 0}
        raised={openness > 2}
      />
      <Base
        family={f}
        size={2}
        p={outerBase}
        {...(outer ? { layer: outer } : {})}
      />
      <Cap
        family={f}
        size={2}
        p={outerCap}
        yaw={outer?.angle ?? 0}
        raised={openness > 0}
      />
    </g>
  );
}
