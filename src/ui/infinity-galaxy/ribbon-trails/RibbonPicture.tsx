import { useRef } from 'react';
import type { PointerEvent } from 'react';
import { stations, travel } from './trail';
import type { Ribbon, Spot } from './trail';

const samples = 72;
/** A paper strip projected into the picture plane, with its far edge drawn first. */
function project(t: number, offset: number, ribbon: Ribbon) {
  const turn = ribbon === 'ring' ? 0 : t / 2;
  const radius = 92 + offset * Math.sin(turn);
  return [
    132 + radius * Math.cos(t),
    73 + radius * 0.39 * Math.sin(t) + offset * Math.cos(turn),
  ];
}
function point(t: number, offset: number, ribbon: Ribbon) {
  return project(t, offset, ribbon).join(',');
}
export function RibbonPicture({
  ribbon,
  spot,
  prints,
  onWalk,
  onFlower,
}: {
  ribbon: Ribbon;
  spot: Spot;
  onWalk: ((spot: Spot) => void) | undefined;
  onFlower: ((spot: Spot) => void) | undefined;
  prints: readonly (Spot & { mark: string })[];
}) {
  const panels = Array.from({ length: samples }, (_, i) => i).sort(
    (a, b) =>
      Math.sin(((a + 0.5) * 2 * Math.PI) / samples) -
      Math.sin(((b + 0.5) * 2 * Math.PI) / samples),
  );
  function location(s: Spot) {
    return project(
      (s.station * 2 * Math.PI) / stations,
      s.reverse ? 7 : -7,
      ribbon,
    );
  }
  const gesture = useRef<{
    id: number;
    startX: number;
    startY: number;
    spot: Spot;
    moved: boolean;
    flower: Spot | null;
  } | null>(null);
  function coords(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    const at = coords(e);
    if (!at || !onWalk || gesture.current) return;
    const distance = (s: Spot) => {
      const [cx = 0, cy = 0] = location(s);
      return Math.hypot(at.x - cx, at.y - cy);
    };
    const flower = prints
      .filter((p) => ribbon === 'half-twist' || !p.reverse)
      .sort((a, b) => distance(a) - distance(b))[0];
    const hit = flower && distance(flower) < 15 ? flower : null;
    if (!hit && distance(spot) > 20) return;
    gesture.current = {
      id: e.pointerId,
      startX: at.x,
      startY: at.y,
      spot,
      moved: false,
      flower: hit,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current,
      at = coords(e);
    if (!g || g.id !== e.pointerId || !at) return;
    if (Math.hypot(at.x - g.startX, at.y - g.startY) > 6) g.moved = true;
    for (const direction of [1, -1] as const) {
      const next = travel(g.spot, ribbon, direction),
        [cx = 0, cy = 0] = location(next);
      if (Math.hypot(at.x - cx, at.y - cy) < 17) {
        g.spot = next;
        onWalk?.(next);
        break;
      }
    }
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    move(e);
    gesture.current = null;
    if (!g.moved && g.flower) onFlower?.(g.flower);
  }
  const [x, y] = location(spot);
  return (
    <svg
      viewBox="0 0 264 145"
      aria-hidden="true"
      style={{ touchAction: onWalk ? 'none' : 'auto' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        gesture.current = null;
      }}
    >
      {panels.map((i) => {
        const a = (i * 2 * Math.PI) / samples,
          b = ((i + 1) * 2 * Math.PI) / samples;
        return (
          <g key={i}>
            <polygon
              points={[
                point(a, -15, ribbon),
                point(b, -15, ribbon),
                point(b, 15, ribbon),
                point(a, 15, ribbon),
              ].join(' ')}
              fill={
                Math.cos(a / 2) < 0 && ribbon === 'half-twist'
                  ? '#d3938f'
                  : '#ffdd9b'
              }
            />
            {([-15, 15] as const).map((offset) => (
              <path
                key={offset}
                d={
                  'M' +
                  point(a, offset, ribbon) +
                  'L' +
                  point(b, offset, ribbon)
                }
                stroke="#855d46"
                strokeWidth="1.5"
              />
            ))}
          </g>
        );
      })}
      {prints.map((s) => {
        const [cx, cy] = location(s);
        return (
          <text
            key={s.station + '-' + s.reverse}
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#732e48"
            fontSize="12"
          >
            {s.mark}
          </text>
        );
      })}
      <g data-ladybird="" transform={'translate(' + x + ' ' + y + ')'}>
        <circle r="8" fill="#c94d3b" stroke="#382d29" strokeWidth="2" />
        <path d="M0 -7V7" stroke="#352e26" strokeWidth="2" />
        <circle cx="-4" cy="-2" r="1.6" />
        <circle cx="4" cy="2" r="1.6" />
        <circle cy="-8" r="3.1" fill="#352e26" />
      </g>
    </svg>
  );
}
