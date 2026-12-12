import { useId, useRef, type PointerEvent } from 'react';
import { bands, period } from './screen';
import poses from './poses.webp';
import workshop from './workshop.webp';
import knob from './knob.webp';

function Painting({ round, pose }: { round: number; pose: number }) {
  return (
    <g data-nyla-pose={pose} data-animal={round ? 'bird' : 'rabbit'}>
      <svg
        x="15"
        y="1"
        width="54"
        height="45"
        viewBox={`${pose * 288} ${round * 240} 288 240`}
        overflow="hidden"
      >
        <image href={poses} width="1152" height="480" />
      </svg>
    </g>
  );
}

export function Proof({ round, pose }: { round: number; pose: number }) {
  return (
    <svg data-nyla-proof={pose} aria-hidden="true" viewBox="11 0 62 46">
      <Painting round={round} pose={pose} />
    </svg>
  );
}

export function Print({
  round,
  offset,
  width,
}: {
  round: number;
  offset: number;
  width: number;
}) {
  const maskId = useId(),
    visible = bands(offset, width);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 84 46"
      data-offset={offset}
      data-width={width}
      preserveAspectRatio="none"
    >
      <defs>
        {[0, 1, 2, 3].map((p) => (
          <mask
            key={p}
            id={maskId + p}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="84"
            height="46"
          >
            {visible
              .filter((b) => b.pose === p)
              .flatMap((b) =>
                Array.from({ length: 42 }, (_, i) => (
                  <rect
                    key={i + '-' + b.left}
                    x={i * 2 + b.left / 2}
                    y="0"
                    width={(b.right - b.left) / 2}
                    height="46"
                    fill="white"
                  />
                )),
              )}
          </mask>
        ))}
      </defs>
      <rect width="84" height="46" fill="#263951" />
      {[0, 1, 2, 3].map((p) => (
        <g key={p} mask={`url(#${maskId + p})`}>
          <rect width="84" height="46" fill="#485770" />
          <Painting round={round} pose={p} />
        </g>
      ))}
    </svg>
  );
}

export function Studio({
  round,
  offset,
  width,
  first,
  onMove,
  onCancel,
}: {
  round: number;
  offset: number;
  width: number;
  first: number | null;
  onMove: (n: number) => void;
  onCancel: (n: number) => void;
}) {
  const pointer = useRef<{
    id: number;
    start: number;
    inverse: DOMMatrix;
    offset: number;
    moved: boolean;
    restore: typeof onCancel;
  } | null>(null);
  const travel = 32,
    handleX = 174 + offset * travel;
  function down(e: PointerEvent<SVGGElement>) {
    if (!e.isPrimary || e.button !== 0 || pointer.current) return;
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const inverse = matrix.inverse(),
      p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointer.current = {
      id: e.pointerId,
      start: p.x,
      inverse,
      offset,
      moved: false,
      restore: onCancel,
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const g = pointer.current;
    if (g?.id !== e.pointerId) return;
    const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(g.inverse).x;
    const delta = x - g.start;
    if (Math.abs(delta) > 2) g.moved = true;
    if (g.moved)
      onMove(
        Math.max(
          0,
          Math.min(period, Math.round((g.offset + delta / travel) * 4) / 4),
        ),
      );
  }
  function end(e: PointerEvent<SVGGElement>) {
    const g = pointer.current;
    if (g?.id !== e.pointerId) return;
    move(e);
    pointer.current = null;
    if (!g.moved) onMove((g.offset + 0.5) % period);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const g = pointer.current;
    if (g?.id !== e.pointerId) return;
    pointer.current = null;
    g.restore(g.offset);
  }
  return (
    <svg
      className="nyla-studio"
      data-nyla-stage=""
      viewBox="0 0 600 400"
      aria-hidden="true"
    >
      <image href={workshop} width="600" height="400" />
      <svg
        x="155"
        y="61"
        width="402"
        height="202"
        viewBox="0 0 84 46"
        preserveAspectRatio="none"
        data-nyla-window=""
      >
        <Print round={round} offset={offset} width={width} />
      </svg>
      <path
        d="M167 277H310"
        fill="none"
        stroke="#674529"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <path
        d="M167 275H310"
        fill="none"
        stroke="#e8bd79"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {[0, 1, 2, 3, 4].map((n) => (
        <circle key={n} cx={174 + n * travel} cy="284" r="2.2" fill="#805239" />
      ))}
      <g
        data-nyla-drag=""
        className="nyla-drag"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <rect x="155" y="61" width="402" height="202" fill="transparent" />
        <g data-nyla-handle="" transform={`translate(${handleX} 275)`}>
          <circle
            cy="2"
            r="17"
            fill="#85432d"
            stroke="#5d3929"
            strokeWidth="2"
          />
          <image href={knob} x="-16" y="-17" width="32" height="32" />
          <rect
            x="-48"
            y="-47"
            width="96"
            height="94"
            fill="transparent"
            rx="14"
          />
        </g>
      </g>
      {first === null && offset === 0 && (
        <g
          pointerEvents="none"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M196 265h26m-8-7 9 7-9 7" stroke="#54372f" strokeWidth="6" />
          <path d="M196 265h26m-8-7 9 7-9 7" stroke="#fff1ba" strokeWidth="3" />
        </g>
      )}
      {first !== null && (
        <svg
          x="149"
          y="313"
          width="137"
          height="60"
          viewBox="0 0 84 46"
          data-nyla-proof={first}
        >
          <Painting round={round} pose={first} />
        </svg>
      )}
      {[220, 451].map((x) => (
        <g key={x} transform={`translate(${x} 315)`}>
          <path d="m0 0-3 6" stroke="#624333" strokeWidth="1.8" />
          <circle r="3.5" fill="#bd5a43" stroke="#7e4635" />
        </g>
      ))}
    </svg>
  );
}
