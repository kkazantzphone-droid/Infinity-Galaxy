import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { board, meadow, peg, hook, oda, tail } from './art';
import {
  corners,
  dye,
  edges,
  midpoint,
  strand as offset,
  pins,
  sites,
  type Band,
  type P,
  type Pin,
  type Edge,
} from './bands';
type Event = (e: PointerEvent<SVGSVGElement>) => void;
type Props = {
  work: Band;
  held: { edge: Edge; point: P } | undefined;
  done: boolean;
  raised: boolean;
  label: string;
  onDown: Event;
  onMove: Event;
  onUp: Event;
  onCancel: Event;
};
const marks = {
  sun: '☀',
  moon: '☾',
  leaf: '❧',
  shell: '◒',
  a: '',
  b: '',
  hook: '',
};
const nextTarget = (w: Band): Pin =>
  w.corners.includes('sun') || w.corners.includes('moon')
    ? w.corners.includes('leaf') || w.corners.includes('shell')
      ? 'hook'
      : 'leaf'
    : 'sun';
const xy = (p: P) => p.x.toFixed(2) + ' ' + p.y.toFixed(2);
export function Pegboard({
  work: w,
  held,
  done,
  raised,
  label,
  onDown,
  onMove,
  onUp,
  onCancel,
}: Props) {
  const ref = useRef<SVGSVGElement>(null),
    [grip, size] = useState(25);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const adjust = () => {
      const m = el.getScreenCTM();
      if (m) size(Math.max(24, 22.4 / m.a));
    };
    adjust();
    const ob = new ResizeObserver(adjust);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  const pts = sites(w.stage),
    sides = edges(w),
    sequence = corners(w),
    first = sides[0] ?? ['a', 'b'],
    guide = midpoint(w, first),
    next = pts[nextTarget(w)],
    target = sequence.find((is) => is === 'leaf' || is === 'shell') ?? 'b',
    root = pts[target],
    data = sequence.map((p) => xy(pts[p])).join(' ');
  const outline =
    sides
      .map((e, i) => {
        const [a, b] = offset(w, e),
          prior = sides[(i + sides.length - 1) % sides.length] ?? first,
          last = offset(w, prior)[1],
          mid =
            held?.edge[0] === e[0] && held.edge[1] === e[1] ? held.point : null;
        return (
          (i === 0 ? 'M' + xy(last) : '') +
          (e[0] === 'hook' ? 'L' + xy(a) : 'A9 9 0 0 1 ' + xy(a)) +
          (mid ? 'L' + xy(mid) : '') +
          'L' +
          xy(b)
        );
      })
      .join(' ') + 'Z';
  return (
    <svg
      ref={ref}
      data-band-scene=""
      viewBox="0 0 540 310"
      role="group"
      aria-label={label}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
      onLostPointerCapture={onCancel}
    >
      <title>{label}</title>
      <image
        href={done ? meadow : board}
        width="540"
        height="310"
        preserveAspectRatio="none"
      />
      {done ? (
        <>
          <image href={oda} x="13" y="215" width="72" height="85" />
          <g
            data-band-flying=""
            transform={
              raised
                ? 'translate(102 -26) scale(.79) rotate(6 260 155)'
                : 'translate(42 9) scale(.8)'
            }
          >
            {w.stage ? (
              <path
                d={`M${pts.a.x} ${pts.a.y - 8}V335`}
                stroke="#67492c"
                strokeWidth="7"
                strokeLinecap="round"
              />
            ) : (
              <>
                <path
                  d={`M${root.x} ${root.y}Q${root.x - 25} 310 38 340`}
                  fill="none"
                  stroke="#7e6a51"
                  strokeWidth="2"
                />
                <image
                  href={tail}
                  x={root.x - 12}
                  y={root.y - 3}
                  width="35"
                  height="69"
                  preserveAspectRatio="none"
                />
              </>
            )}
            <polygon
              data-band-fabric=""
              data-band-shape={sequence.join(',')}
              points={data}
              fill={dye[w.colour]}
              stroke="#f6db9c"
              strokeWidth="7"
            />
            <path
              d={'M' + xy(pts.a) + 'L' + xy(pts.b)}
              fill="none"
              stroke="#f8d7a2"
              strokeOpacity=".7"
              strokeWidth="3"
              strokeDasharray="5 3"
            />
            {sequence
              .filter((k) => k !== 'a' && k !== 'b')
              .map((k) => (
                <path
                  key={k}
                  d={`M${xy(pts[k])}Q${(pts[k].x + pts.a.x) / 2} ${(pts[k].y + pts.b.y) / 2} ${xy(pts.b)}`}
                  fill="none"
                  stroke="#fff0bd"
                  strokeOpacity=".45"
                  strokeWidth="1.7"
                  strokeDasharray="3 4"
                />
              ))}
            <path
              data-band-grip="fly"
              d={'M' + sequence.map((p) => xy(pts[p])).join('L') + 'Z'}
              fill="transparent"
            />
          </g>
        </>
      ) : (
        <>
          {pins
            .filter((p) => p !== 'hook' || !w.stage)
            .map((k) => (
              <g key={k} pointerEvents="none">
                <image
                  data-band-pin={k}
                  href={peg}
                  x={pts[k].x - 20}
                  y={pts[k].y - 23}
                  width="40"
                  height="41"
                  preserveAspectRatio="none"
                />
                {marks[k] && (
                  <text
                    x={pts[k].x}
                    y={pts[k].y + 4}
                    textAnchor="middle"
                    fill="#573e2b"
                    fontSize="18"
                    fontWeight="bold"
                  >
                    {marks[k]}
                  </text>
                )}
              </g>
            ))}
          {w.stage === 1 && (
            <g
              transform={`translate(${pts.hook.x - 35} ${pts.hook.y - 10}) rotate(${w.armed ? 0 : 145})`}
            >
              <image
                data-band-hook=""
                href={hook}
                x="-20.3"
                y="-22.6"
                width="67"
                height="46"
                preserveAspectRatio="none"
              />
            </g>
          )}
          <path
            data-band-material=""
            d={outline}
            fill="none"
            stroke="#603e39"
            strokeWidth="9"
            strokeLinejoin="round"
          />
          <path
            d={outline}
            fill="none"
            stroke={dye[w.colour]}
            strokeWidth={held ? 4.8 : 6.4}
            strokeLinejoin="round"
          />
          <path
            d={outline}
            fill="none"
            stroke="#ffe0ad"
            strokeWidth="1.5"
            strokeDasharray="3 4"
            strokeLinejoin="round"
          />
          {sides.map((e) => {
            const [a, b] = offset(w, e);
            return (
              <path
                key={e.join('-')}
                data-band-grip={'edge-' + e.join('-')}
                d={'M' + xy(a) + 'L' + xy(b)}
                stroke="transparent"
                strokeWidth={grip * 2}
                fill="none"
              />
            );
          })}
          {pins
            .filter((k) => k !== 'a' && k !== 'b')
            .map((k) => (
              <circle
                key={k}
                data-band-grip={'pin-' + k}
                cx={pts[k].x}
                cy={pts[k].y}
                r={grip}
                fill="transparent"
              />
            ))}
          {sequence.length === 2 && !held && (
            <g transform={`translate(${guide.x} ${guide.y})`}>
              <circle r="15" fill="none" stroke="#ffedbc" strokeWidth="3" />
              <path
                d="M7 25L-5 4q-5-7 0-10t7 2l6 9q2-6 7-2 2-3 5 0 4 0 5 5l1 10-6 8z"
                fill="#ffe2ae"
                stroke="#573b2c"
                strokeWidth="2.6"
              />
              <circle
                data-band-first=""
                data-band-grip={'edge-' + first.join('-')}
                r={grip}
                fill="transparent"
              />
            </g>
          )}
          {held && (
            <g pointerEvents="none">
              <circle
                cx={held.point.x}
                cy={held.point.y}
                r="9"
                fill="#f3d9ac"
                stroke="#6c4a34"
                strokeWidth="2"
              />
              <circle
                data-band-next=""
                cx={next.x}
                cy={next.y}
                r="23"
                fill="none"
                stroke="#ffedbc"
                strokeWidth="2.8"
                strokeDasharray="5 5"
              />
            </g>
          )}
        </>
      )}
    </svg>
  );
}
