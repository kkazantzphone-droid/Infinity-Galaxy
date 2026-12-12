import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  arches,
  drawing,
  nib,
  receipts,
  routeLengths,
  slate,
  start,
  swim,
  travelPerDegree,
} from './drawing';
import type { Arch, Axis, Point, Sketch } from './drawing';
import studio from './studio.webp';
import parade from './parade.webp';
import foals from './foals.webp';

const colours = { fan: '#f5a294', pearl: '#81e3df' } as const;
const wheelCentre = { x: { x: 132, y: 325 }, y: { x: 324, y: 325 } };
function Archway({ id, lit }: { id: Arch; lit: boolean }) {
  const c = arches[id];
  return (
    <g
      transform={`translate(${c.x} ${c.y})`}
      data-sketch-arch={id}
      data-lit={lit}
    >
      <path
        d="M-19 18v-14a19 19 0 0 1 38 0v14"
        fill="none"
        stroke="#1b3646"
        strokeWidth="9"
        strokeLinecap="round"
      />
      <path
        d="M-19 18v-14a19 19 0 0 1 38 0v14"
        fill="none"
        stroke={colours[id]}
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      {id === 'fan' ? (
        <path
          d="M-8 -15q-13-10-8-15l8 5-2-10q6-5 10 5 5-9 10-4l-3 10 9-5q6 7-10 15Z"
          fill="#ec8c89"
          stroke="#502f54"
          strokeWidth="2"
        />
      ) : (
        <g>
          <path
            d="M-11 -17q9 8 22 0"
            fill="none"
            stroke="#e0b376"
            strokeWidth="5"
          />
          <circle
            cy="-23"
            r="8"
            fill="#e1fff6"
            stroke="#3d7c83"
            strokeWidth="2.5"
          />
        </g>
      )}
      {lit && (
        <path
          d="M13 -14q12-9 22-4l-5 5 7 4q-11-3-21 4Z"
          fill="#ffec9e"
          stroke="#7b633d"
          strokeWidth="1.5"
        />
      )}
    </g>
  );
}
function Trace({ points }: { points: readonly Point[] }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline
        points={points.map((p) => p.x + ',' + p.y).join(' ')}
        stroke="#11646d"
        strokeWidth="8"
      />
      <polyline
        data-sketch-line=""
        points={points.map((p) => p.x + ',' + p.y).join(' ')}
        stroke="#fef4a8"
        strokeWidth="4"
      />
    </g>
  );
}
function Wheel({
  axis,
  position,
  cue,
}: {
  axis: Axis;
  position: number;
  cue: boolean;
}) {
  const c = wheelCentre[axis],
    gold = axis === 'x';
  return (
    <g transform={`translate(${c.x} ${c.y})`} data-sketch-wheel={axis}>
      <ellipse
        rx="47"
        ry="43"
        cy="3"
        fill="#153e48"
        stroke="#d3b778"
        strokeWidth="3"
      />
      <g
        data-sketch-spindle={axis}
        transform={'rotate(' + (position - start[axis]) / travelPerDegree + ')'}
      >
        <path
          d="M0 -39C14-45 18-31 26-28 41-25 43-12 38-3 48 10 39 22 29 24 24 40 11 42 1 36-9 45-22 41-27 30-42 28-45 15-38 4-47-4-44-18-32-24-30-37-15-44 0-39Z"
          fill={gold ? '#eabb82' : '#89c5cf'}
          stroke="#3a555e"
          strokeWidth="2.5"
        />
        <path
          d="M-3 -27c-17 1-25 22-11 34 8 9 23 6 25-5 5-13-13-19-16-9-3 6 4 9 8 5"
          fill="none"
          stroke={gold ? '#8f5b52' : '#446e85'}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle
          cx="23"
          cy="-19"
          r="6.5"
          fill="#fff1b1"
          stroke="#705742"
          strokeWidth="2.5"
        />
      </g>
      <path
        d={
          gold
            ? 'M-14 3h28m-21-6-7 6 7 6m14-12 7 6-7 6'
            : 'M0 -13v26m-6-19 6-7 6 7m-12 13 6 7 6-7'
        }
        fill="none"
        stroke="#20393d"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {cue && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M-34-27q18-20 44-16m-6-7 8 8-11 5"
            stroke="#304753"
            strokeWidth="9"
          />
          <path
            data-sketch-cue=""
            d="M-34-27q18-20 44-16m-6-7 8 8-11 5"
            fill="none"
            stroke="#ffef9f"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}
export function Slate({
  sketch,
  turn,
  stroke,
}: {
  sketch: Sketch;
  turn: (axis: Axis, delta: number, id: number) => void;
  stroke: () => number;
}) {
  const fingers = useRef(new Map<number, { axis: Axis; angle: number }>()),
    active = useRef(0);
  const n = nib(sketch),
    points = useMemo(() => drawing(sketch), [sketch]),
    earned = receipts(sketch);
  function finger(e: PointerEvent<SVGSVGElement>, starting: boolean) {
    const svg = e.currentTarget,
      matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    const axis = starting
      ? p.x < (wheelCentre.x.x + wheelCentre.y.x) / 2
        ? 'x'
        : 'y'
      : fingers.current.get(e.pointerId)?.axis;
    if (!axis) return;
    const c = wheelCentre[axis],
      dx = p.x - c.x,
      dy = p.y - c.y,
      angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (starting) {
      if (
        e.button !== 0 ||
        Math.hypot(dx, dy) > 57 ||
        [...fingers.current.values()].some((entry) => entry.axis === axis)
      )
        return;
      if (!fingers.current.size) active.current = stroke();
      fingers.current.set(e.pointerId, { axis, angle });
      svg.setPointerCapture(e.pointerId);
      return;
    }
    const last = fingers.current.get(e.pointerId);
    if (!last || Math.hypot(dx, dy) < 8) return;
    const change = ((angle - last.angle + 540) % 360) - 180;
    fingers.current.set(e.pointerId, { axis, angle });
    turn(axis, change * travelPerDegree, active.current);
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    fingers.current.delete(e.pointerId);
  }
  const missing = (['fan', 'pearl'] as const).find(
    (id) => !earned.includes(id),
  );
  const cue =
    missing &&
    (Math.abs(n.x - arches[missing].x) >= Math.abs(n.y - arches[missing].y)
      ? 'x'
      : 'y');
  return (
    <div className="sketch-picture">
      <img alt="" src={studio} draggable={false} />
      <svg
        viewBox="0 0 600 400"
        aria-hidden="true"
        data-sketch-machine=""
        onPointerDown={(e) => finger(e, true)}
        onPointerMove={(e) => finger(e, false)}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      >
        <rect
          x={slate.left - 6}
          y={slate.top - 6}
          width={slate.right - slate.left + 12}
          height={slate.bottom - slate.top + 12}
          rx="8"
          fill="#18383e"
          fillOpacity=".52"
          stroke="#c49f66"
          strokeWidth="3"
        />
        <Trace points={points} />
        <Archway id="fan" lit={earned.includes('fan')} />
        <Archway id="pearl" lit={earned.includes('pearl')} />
        <g stroke="#c8af7b" fill="none" opacity=".8">
          <path d={`M${n.x} ${slate.top - 3} V${n.y}`} strokeWidth="2.5" />
          <path d={`M${slate.left - 3} ${n.y}H${n.x}`} strokeWidth="2.5" />
        </g>
        <g data-sketch-nib="" transform={`translate(${n.x} ${n.y})`}>
          <path
            d="M0 0 4-16l11-8 7 6-10 15Z"
            fill="#ffebbc"
            stroke="#674645"
            strokeWidth="2"
          />
          <path d="m9-14 6 6" stroke="#b88d55" strokeWidth="3" />
          <circle
            cx="19"
            cy="-22"
            r="6"
            fill="#edb4aa"
            stroke="#534556"
            strokeWidth="2.5"
          />
          <circle r="3.5" fill="#fff69c" />
        </g>
        {sketch.bumped && (
          <circle
            cx={n.x}
            cy={n.y}
            r="11"
            stroke="#ffb6a5"
            strokeDasharray="3 4"
            strokeWidth="3"
            fill="none"
          />
        )}
        <Wheel axis="x" position={n.x} cue={cue === 'x'} />
        <Wheel axis="y" position={n.y} cue={cue === 'y'} />
      </svg>
    </div>
  );
}

function Foal({
  index,
  point,
}: {
  index: 0 | 1;
  point: ReturnType<typeof swim>;
}) {
  return (
    <g
      data-parade-foal={index}
      data-route-x={point.x}
      data-route-y={point.y}
      transform={`translate(${point.x} ${point.y}) scale(${point.facing} 1)`}
    >
      <svg
        x={index === 0 ? -28 : -24.5}
        y={index === 0 ? -51 : -2}
        width={index === 0 ? 56 : 49}
        height={index === 0 ? 56 : 49}
        viewBox={index === 0 ? '0 0 100 100' : '100 0 100 100'}
        overflow="hidden"
      >
        <image
          href={foals}
          width="200"
          height="100"
          preserveAspectRatio="none"
        />
      </svg>
    </g>
  );
}
function Swimmers({
  points,
  lengths,
  step,
  motion,
}: {
  points: readonly Point[];
  lengths: readonly number[];
  step: number;
  motion: boolean;
}) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!motion) return;
    const startTime = performance.now();
    let handle = 0;
    function tick(now: number) {
      const t = Math.min(1, (now - startTime) / 3300);
      setProgress(t);
      if (t < 1) handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [motion]);
  const fraction = motion ? progress : step / 6,
    total = lengths.at(-1) ?? 0,
    along = fraction * (total + 30);
  return (
    <g data-distance={Math.min(total, along)}>
      <Foal index={0} point={swim(points, lengths, along)} />
      <Foal index={1} point={swim(points, lengths, along - 30)} />
    </g>
  );
}
export function ReefParade({
  sketch,
  step,
  motion,
}: {
  sketch: Sketch;
  step: number;
  motion: boolean;
}) {
  const points = drawing(sketch),
    lengths = routeLengths(points);
  return (
    <div className="sketch-picture">
      <img src={parade} alt="" draggable={false} />
      <svg viewBox="0 0 600 400" aria-hidden="true" data-sketch-parade="">
        <g transform="translate(-18 4) scale(1.31 1.12)">
          <Trace points={points} />
          <Archway id="fan" lit />
          <Archway id="pearl" lit />
          <Swimmers
            points={points}
            lengths={lengths}
            step={step}
            motion={motion}
          />
        </g>
      </svg>
    </div>
  );
}
