import { coords, ids, localShape, type Id, type Tile } from './tiles';
import pieces from './pieces.webp';
const tileTransform = (p: Tile) =>
  'translate(' +
  p.x +
  ' ' +
  p.y +
  ') rotate(' +
  p.angle +
  ') scale(' +
  (p.flip ? -1 : 1) +
  ' 1)';
export function PaintedTile({
  tile,
  active = false,
  interactive = false,
}: {
  tile: Tile;
  active?: boolean;
  interactive?: boolean;
}) {
  const index = ids.indexOf(tile.id),
    points = coords(localShape(tile.id));
  return (
    <g
      transform={tileTransform(tile)}
      data-tan-tile={tile.id}
      data-slot={tile.slot ?? ''}
      data-x={tile.x}
      data-y={tile.y}
      data-angle={tile.angle}
      data-flip={tile.flip}
      data-stain={tile.stain}
    >
      {active && (
        <polygon
          points={points}
          fill="none"
          stroke="#fff1a4"
          strokeWidth="6"
          strokeLinejoin="round"
        />
      )}
      <polygon
        points={points}
        transform="translate(0 1.5)"
        fill="#5f3c2a"
        stroke="#664633"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <svg
        x="-72.5"
        y="-72.5"
        width="145"
        height="145"
        viewBox={index * 224 + ' ' + tile.stain * 224 + ' 224 224'}
        pointerEvents="none"
        data-tan-art=""
        overflow="hidden"
      >
        <image href={pieces} width="1568" height="672" />
      </svg>
      <polygon
        data-tan-piece=""
        data-tan-tool={interactive ? 'piece' : undefined}
        points={points}
        fill="transparent"
        stroke="transparent"
        strokeWidth={
          interactive
            ? !tile.slot && (tile.id === 'small' || tile.id === 'little')
              ? 42
              : 6
            : 0
        }
        pointerEvents={interactive ? 'all' : 'none'}
      />
    </g>
  );
}
export function Swatch({ id, stain = 0 }: { id: Id; stain?: number }) {
  const p = { id, x: 0, y: 0, angle: 0, stain, flip: false, slot: null },
    ps = localShape(id),
    xs = ps.map((v) => v.x),
    ys = ps.map((v) => v.y),
    dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys);
  return (
    <svg
      viewBox={[Math.min(...xs) - 2, Math.min(...ys) - 2, dx + 4, dy + 5].join(
        ' ',
      )}
      aria-hidden="true"
    >
      <PaintedTile tile={p} />
    </svg>
  );
}
