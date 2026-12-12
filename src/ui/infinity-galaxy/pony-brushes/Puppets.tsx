import brush from './brush.webp';
import toys from './toys.webp';
import flowers from './flowers.webp';
import {
  fibre,
  flowerAt,
  line,
  origin,
  rootAt,
  threads,
  tip,
  type Flower,
  type Mane,
  type Point,
  type Pony,
} from './yarn';
export function Clip({
  kind,
  x,
  y,
  size = 45,
  mounted = false,
}: {
  kind: Flower;
  x: number;
  y: number;
  size?: number;
  mounted?: boolean;
}) {
  return (
    <svg
      data-brush-flower={mounted ? kind : undefined}
      data-x={x}
      data-y={y}
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      viewBox={kind === 'daisy' ? '0 0 200 200' : '200 0 200 200'}
      overflow="hidden"
    >
      <image href={flowers} width="400" height="200" />
    </svg>
  );
}
export function Toy({
  pony,
  x,
  y,
  size,
}: {
  pony: Pony;
  x: number;
  y: number;
  size: number;
}) {
  return (
    <svg
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={pony === 'cream' ? '0 0 400 400' : '400 0 400 400'}
      overflow="hidden"
    >
      <image href={toys} width="800" height="400" />
    </svg>
  );
}
function plies(points: Point[], side: number) {
  let distance = 0;
  return line(
    points.map((p, i) => {
      const before = points[i - 1] ?? p,
        after = points[i + 1] ?? p;
      distance += Math.hypot(p.x - before.x, p.y - before.y);
      const dx = after.x - before.x,
        dy = after.y - before.y,
        len = Math.hypot(dx, dy) || 1;
      const offset = 2.8 * Math.sin(distance * 0.72 + side * Math.PI);
      return { x: p.x - (offset * dy) / len, y: p.y + (offset * dx) / len };
    }),
  );
}
export function Puppet({ mane, id }: { mane: Mane; id: Pony | 'work' }) {
  const pin = flowerAt(mane);
  return (
    <g data-brush-pony={id} data-kind={mane.pony} pointerEvents="none">
      <Toy
        pony={mane.pony}
        x={origin.x}
        y={origin.y}
        size={400 * origin.scale}
      />
      {mane.locks.map((l, i) => {
        const a = rootAt(mane.pony, i),
          p = tip(mane, i),
          points = fibre(mane.pony, i, l),
          d = line(points),
          shade = threads[mane.pony][i % 2 === 0 ? 0 : 1];
        return (
          <g
            key={i}
            data-brush-lock={i}
            data-tangle={l.tangle}
            data-lean={l.lean}
            data-root-x={a.x}
            data-root-y={a.y}
            data-tip-x={p.x}
            data-tip-y={p.y}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <path
              d={d}
              stroke="#3b2b35"
              opacity=".22"
              strokeWidth="12.2"
              transform="translate(1 2)"
            />
            <path d={d} stroke={shade[0]} strokeWidth="10.9" />
            <path
              data-brush-fibre=""
              d={d}
              stroke={shade[1]}
              strokeWidth="8.1"
            />
            <path
              d={plies(points, 1)}
              stroke={shade[0]}
              opacity=".56"
              strokeWidth="1.8"
            />
            <path
              d={plies(points, 0)}
              stroke={shade[2]}
              opacity=".9"
              strokeWidth="1.9"
            />
            <path
              d={`M${a.x - 3} ${a.y + 2}q2 -6 6 -4`}
              stroke={shade[0]}
              strokeWidth="2.1"
            />
          </g>
        );
      })}
      {mane.flower && <Clip kind={mane.flower} x={pin.x} y={pin.y} mounted />}
    </g>
  );
}
export function HandBrush({ p }: { p: Point }) {
  return (
    <g
      data-brush-tool=""
      data-x={p.x}
      data-y={p.y}
      pointerEvents="none"
      transform={`translate(${p.x} ${p.y}) scale(-.23 .23)`}
    >
      <image href={brush} x="-160" y="-286" width="320" height="320" />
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
    <foreignObject x={x} y={y} width={w} height={h}>
      <div
        className="pony-hit"
        data-brush-grab={kind}
        data-brush-flower-pick={
          kind === 'daisy' || kind === 'poppy' ? kind : undefined
        }
      />
    </foreignObject>
  );
}
export function Arrow({ p }: { p: Point }) {
  const d = `M${p.x - 2} ${p.y + 9}q-11 20 -30 36m3 -11 -3 11 12 -2`;
  return (
    <g
      data-brush-cue="ends"
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} stroke="#3c3540" strokeWidth="7.5" />
      <path d={d} stroke="#ffe7a2" strokeWidth="3.7" />
    </g>
  );
}
