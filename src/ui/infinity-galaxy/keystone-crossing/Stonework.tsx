import {
  base,
  catchY,
  cx,
  dimensions,
  face,
  parts,
  pieceNumber,
  pointList,
  racks,
  seat,
  shape,
  stonePose,
  type Build,
  type Cap,
  type Part,
  type Point,
  type Visitor,
} from './arch';
import visitors from './visitors.webp';
export function Carving({ cap }: { cap: Cap }) {
  return cap === 'sun' ? (
    <g fill="none" stroke="#67472c" strokeWidth="2.4" strokeLinecap="round">
      <circle r="4" fill="#ffe196" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} transform={'rotate(' + i * 45 + ')'} d="M0-7V-10" />
      ))}
    </g>
  ) : (
    <g fill="none" stroke="#31594f" strokeWidth="2.3" strokeLinecap="round">
      <path d="M-5 9Q0 1 4-9M-2 5l-5-3m7-1 6-2m-5-1-5-3m7 0 5-3" />
    </g>
  );
}
export function Stone({
  v,
  i,
  cap,
  center,
  tilt,
  part,
}: {
  v: Visitor;
  i: number;
  cap: Cap;
  center: Point;
  tilt: number;
  part?: Part;
}) {
  const home = seat(v, i),
    left = face(v, i),
    right = face(v, i + 1),
    pts = shape(v, i, cap);
  return (
    <g
      transform={
        'translate(' + center.x + ' ' + center.y + ') rotate(' + tilt + ')'
      }
      data-arch-stone={part}
      data-arch-block={i}
    >
      <g transform={'translate(' + -home.x + ' ' + -home.y + ')'}>
        <polygon
          data-arch-outline=""
          points={pointList(pts)}
          fill={
            i === 2
              ? cap === 'sun'
                ? '#dca459'
                : '#a7c4a8'
              : i % 2
                ? '#a7a49f'
                : '#8c9295'
          }
          stroke="#554e49"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d={
            'M' +
            left[1].x +
            ' ' +
            left[1].y +
            'Q' +
            home.x +
            ' ' +
            (home.y - 20) +
            ' ' +
            right[1].x +
            ' ' +
            right[1].y
          }
          stroke="#fff4d6"
          strokeWidth="2"
          opacity=".8"
          fill="none"
        />
        <line
          data-arch-face-left=""
          x1={left[0].x}
          y1={left[0].y}
          x2={left[1].x}
          y2={left[1].y}
          stroke="#71645a"
          strokeWidth="1.7"
        />
        <line
          data-arch-face-right=""
          x1={right[0].x}
          y1={right[0].y}
          x2={right[1].x}
          y2={right[1].y}
          stroke="#726359"
          strokeWidth="1.7"
        />
        <g transform={'translate(' + home.x + ' ' + home.y + ')'}>
          {i === 2 ? (
            <Carving cap={cap} />
          ) : (
            <path
              d={i < 2 ? 'm-4 5 5-9 5 4' : 'm-5-1 5-4 5 8'}
              fill="none"
              stroke="#625c58"
              strokeWidth="1.6"
            />
          )}
        </g>
      </g>
      {part && (
        <ellipse rx="25" ry="20" data-arch-pick={part} fill="transparent" />
      )}
    </g>
  );
}
function Piers({ v }: { v: Visitor }) {
  return (
    <>
      {[0, 5].map((j) => {
        const [inner, outer] = face(v, j),
          dir = j === 0 ? -1 : 1;
        return (
          <g key={j} data-arch-pier={j === 0 ? 'left' : 'right'}>
            <path
              d={
                'M' +
                (outer.x + dir * 16) +
                ' ' +
                (outer.y + 3) +
                'L' +
                outer.x +
                ' ' +
                outer.y +
                ' ' +
                inner.x +
                ' ' +
                inner.y +
                ' ' +
                inner.x +
                ' ' +
                (base + 12) +
                ' ' +
                (outer.x + dir * 17) +
                ' ' +
                (base + 12) +
                'Z'
              }
              fill="#8f8575"
              stroke="#59574b"
              strokeWidth="2.3"
            />
            <path
              d={'M' + (inner.x + dir * 2) + ' ' + (base + 4) + 'h' + dir * 22}
              stroke="#c0ac91"
              strokeWidth="2"
            />
            <line
              data-arch-bearing=""
              x1={outer.x}
              y1={outer.y}
              x2={inner.x}
              y2={inner.y}
              stroke="#d3c09d"
              strokeWidth="3"
            />
          </g>
        );
      })}
    </>
  );
}
function Former({ v, drop }: { v: Visitor; drop: number }) {
  const d = dimensions(v),
    l = face(v, 0)[0],
    r = face(v, 5)[0],
    height = base - (d.cy - d.r),
    offset = (height + 17) * drop,
    clip = 'arch-waterline-' + v;
  const arch =
    'M' +
    l.x +
    ' ' +
    l.y +
    'A' +
    d.r +
    ' ' +
    d.r +
    ' 0 0 1 ' +
    r.x +
    ' ' +
    r.y +
    'L' +
    r.x +
    ' ' +
    (base + 12) +
    'H' +
    l.x +
    'Z';
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <rect x="150" y="130" width="420" height={base - 130 + 12} />
        </clipPath>
      </defs>
      <g clipPath={'url(#' + clip + ')'}>
        <g data-arch-former="" transform={'translate(0 ' + offset + ')'}>
          <path d={arch} fill="#b77c48" stroke="#6b4935" strokeWidth="3" />
          <path
            d={'M' + (l.x + 3) + ' ' + (base + 1) + 'H' + (r.x - 3)}
            fill="none"
            stroke="#e6b678"
            strokeWidth="7"
          />
          {[-0.62, -0.28, 0, 0.28, 0.62].map((f) => {
            const x = cx + (r.x - cx) * f,
              y = d.cy - Math.sqrt(d.r * d.r - (x - cx) ** 2);
            return (
              <g key={f}>
                <path
                  d={'M' + x + ' ' + (y + 3) + 'V' + (base + 9)}
                  stroke="#7f5336"
                  strokeWidth="2"
                />
                <circle cx={x + 3} cy={y + 8} r="2" fill="#795439" />
              </g>
            );
          })}
        </g>
      </g>
    </g>
  );
}
export function Structure({
  v,
  b,
  drop,
  line,
  building,
  drag,
}: {
  v: Visitor;
  b: Build;
  drop: number;
  line: Point[] | null;
  building: boolean;
  drag?: { part: Part; at: Point; tilt: number } | null;
}) {
  const floating = (p: Part) => {
    const pose =
      drag?.part === p
        ? { ...drag.at, tilt: drag.tilt }
        : stonePose(v, b, p, drop, !!line);
    return (
      <Stone
        key={p}
        v={v}
        i={pieceNumber[p]}
        cap={b.cap}
        center={pose}
        tilt={pose.tilt}
        part={p}
      />
    );
  };
  return (
    <>
      <Piers v={v} />
      {building && (
        <>
          <Former v={v} drop={drop} />
          {!line && drop > 0 && (
            <path
              data-arch-catch=""
              d={'M243 ' + (catchY + 4) + 'H467'}
              stroke="#a07043"
              strokeWidth="9"
              strokeLinecap="round"
            />
          )}
          {parts.map((p) => {
            const t = seat(v, pieceNumber[p]),
              rack = racks[p],
              k = pieceNumber[p],
              angle =
                ((p === 'left' ? 16 : p === 'right' ? -16 : 0) * Math.PI) / 180,
              rackY =
                rack.y +
                3 +
                Math.max(
                  ...shape(v, k, b.cap).map(
                    (q) =>
                      (q.x - t.x) * Math.sin(angle) +
                      (q.y - t.y) * Math.cos(angle),
                  ),
                );
            return (
              <g key={p}>
                <path
                  d={'M' + (rack.x - 28) + ' ' + rackY + 'h56'}
                  stroke="#865f42"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <g
                  transform={'translate(' + t.x + ' ' + t.y + ')'}
                  data-arch-seat={p}
                />
                <polygon
                  data-arch-guide={p}
                  points={pointList(shape(v, pieceNumber[p], b.cap))}
                  fill="#f3e7ae"
                  fillOpacity=".15"
                  stroke="#fdf1ae"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                  visibility={b.at[p] || drop > 0.005 ? 'hidden' : 'visible'}
                />
              </g>
            );
          })}
        </>
      )}
      {[0, 4].map((i) => (
        <Stone key={i} v={v} i={i} cap={b.cap} center={seat(v, i)} tilt={0} />
      ))}
      {parts.filter((p) => p !== drag?.part).map(floating)}
      {drag && floating(drag.part)}
      {line && building && drop > 0.25 && (
        <g data-arch-compression="">
          <polyline
            points={pointList(line)}
            fill="none"
            stroke="#fbd775"
            strokeWidth="3"
            strokeDasharray="2 5"
          />
          {line.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="2.5"
              fill="#ffe7a7"
              stroke="#7c6848"
              strokeWidth="1"
            />
          ))}
        </g>
      )}
    </>
  );
}
const portraits = [
  [76, 161, 87, 71],
  [317, 162, 86, 70],
  [506, 100, 188, 132],
  [765, 4, 150, 228],
] as const;
function Animal({ id, x, h }: { id: 0 | 1 | 2 | 3; x: number; h: number }) {
  const [u, v, w, height] = portraits[id],
    width = (w * h) / height;
  return (
    <svg
      data-arch-animal={id}
      x={x - width / 2}
      y={-h}
      width={width}
      height={h}
      viewBox={u + ' ' + v + ' ' + w + ' ' + height}
      overflow="hidden"
    >
      <image href={visitors} width="960" height="240" />
    </svg>
  );
}
export function VisitorArt({ visitor }: { visitor: Visitor }) {
  return visitor === 'ducks' ? (
    <>
      <Animal id={0} x={-80} h={18} />
      <Animal id={2} x={0} h={38} />
      <Animal id={1} x={80} h={18} />
    </>
  ) : (
    <Animal id={3} x={0} h={78} />
  );
}
export function Traveller({
  visitor,
  progress,
}: {
  visitor: Visitor;
  progress: number;
}) {
  const t = progress,
    y = base + (t <= 0.5 ? (0.5 - t) * 110 : (0.5 - t) * 196),
    scale = 1 + (0.5 - t) * 0.36,
    x = cx + Math.sin(t * 2 * Math.PI) * 9;
  return (
    <g
      data-arch-visitor={visitor}
      data-arch-progress={t}
      transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}
    >
      <path
        d={
          visitor === 'ducks'
            ? 'M-95 2q17 5 30 0m35 0q25 5 59 0m37 0q16 4 28 0'
            : 'M-22 2q17 6 42 0'
        }
        stroke="#cef2ea"
        strokeWidth="2"
        fill="none"
      />
      <VisitorArt visitor={visitor} />
    </g>
  );
}
