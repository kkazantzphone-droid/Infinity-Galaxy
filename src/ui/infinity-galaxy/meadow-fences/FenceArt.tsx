import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  coordinates,
  duck,
  fence,
  flock,
  grazingRoute,
  hull,
  nearRibbon,
  pegs,
  walk,
} from './pasture';
import type { Lamb, Point, Verdict } from './pasture';
import type { fenceCopy } from './copy';
import meadow from './meadow.webp';
import evening from './evening.webp';
import ivory from './cream.webp';
import soot from './charcoal.webp';
import flowers from './clover.webp';
import pond from './pond.webp';
const wool = { cream: ivory, charcoal: soot };
export function LambPortrait({ lamb, label }: { lamb: Lamb; label: string }) {
  return <img src={wool[lamb]} alt={label} draggable={false} />;
}
const lambs = ['cream', 'charcoal'] as const;
export type Pens = Partial<Record<Lamb, Point[]>>;
function Ribbon({
  loop,
  lamb,
  kept,
}: {
  loop: Point[];
  lamb: Lamb;
  kept: boolean;
}) {
  const points = coordinates(loop);
  const colour = lamb === 'cream' ? '#d56839' : '#46748c';
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polygon
        points={points}
        fill={colour}
        fillOpacity={kept ? 0.14 : 0.11}
        stroke="#543526"
        strokeWidth="8"
      />
      <polygon
        points={points}
        stroke={colour}
        strokeWidth="6"
        data-fence-boundary={kept ? lamb : undefined}
      />
      <polygon
        points={points}
        stroke="#fff1bd"
        strokeWidth="5"
        strokeDasharray="7 12"
      />
    </g>
  );
}
function coordinate(e: PointerEvent<HTMLDivElement>): Point {
  const matrix = e.currentTarget.querySelector('svg')?.getScreenCTM();
  if (!matrix) return { x: -1000, y: -1000 };
  const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    matrix.inverse(),
  );
  return { x: q.x, y: q.y };
}
export function FenceArt({
  lamb,
  pins,
  kept,
  dusk,
  progress,
  add,
  c,
  result,
}: {
  lamb: Lamb;
  pins: number[];
  kept: Pens;
  dusk: boolean;
  progress: number;
  add: (id: number) => void;
  c: ReturnType<typeof fenceCopy>;
  result: Verdict;
}) {
  const [finger, setFinger] = useState<Point | null>(null);
  const drag = useRef<{
    id: number;
    start: Point;
    band: boolean;
    peg: number | null;
  } | null>(null);
  const handled = useRef(false);
  const fixed = fence(pins),
    shown = finger ? hull([...fixed, finger]) : fixed;
  function start(e: PointerEvent<HTMLDivElement>) {
    if (
      dusk ||
      drag.current !== null ||
      !e.isPrimary ||
      e.button !== 0 ||
      !(e.target instanceof Element)
    )
      return;
    handled.current = false;
    const point = coordinate(e),
      band = nearRibbon(point, fixed);
    const peg =
      e.target.closest<HTMLElement>('[data-fence-peg]')?.dataset.fencePeg;
    if (!band && peg === undefined) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      start: point,
      band,
      peg: peg === undefined ? null : Number(peg),
    };
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel: boolean) {
    const gesture = drag.current;
    if (gesture?.id !== e.pointerId) return;
    handled.current = true;
    drag.current = null;
    setFinger(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) return;
    const point = coordinate(e);
    if (Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) < 12) {
      if (gesture.peg !== null) add(gesture.peg);
      return;
    }
    if (!gesture.band) return;
    const hits = pegs
      .map((p, id) => ({ id, d: Math.hypot(p.x - point.x, p.y - point.y) }))
      .sort((a, b) => a.d - b.d);
    if (hits[0] && hits[0].d <= 43) add(hits[0].id);
  }
  const anchorX = lamb === 'cream' ? 66 : 536,
    dir = lamb === 'cream' ? 1 : -1;
  return (
    <div
      className="fence-scene"
      onPointerDown={start}
      onPointerMove={(e) => {
        if (drag.current?.id === e.pointerId && drag.current.band)
          setFinger(coordinate(e));
      }}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => {
        if (drag.current?.id === e.pointerId) {
          drag.current = null;
          setFinger(null);
        }
      }}
      onClickCapture={(e) => {
        if (e.detail !== 0 && handled.current) {
          e.preventDefault();
          e.stopPropagation();
          handled.current = false;
        }
      }}
    >
      <img
        className="fence-meadow"
        src={dusk ? evening : meadow}
        alt={c.field}
        draggable={false}
      />
      <svg viewBox="0 0 600 400" data-fence-field="" className="fence-field">
        {lambs.map(
          (name) =>
            kept[name] && (
              <Ribbon key={name} loop={kept[name]} lamb={name} kept />
            ),
        )}
        {!dusk && <Ribbon loop={shown} lamb={lamb} kept={false} />}
        <image
          href={pond}
          x={duck.x - 40}
          y={duck.y - 32}
          width="80"
          height="62"
          preserveAspectRatio="none"
        />
        {result === 'pond' && !dusk && (
          <ellipse
            cx={duck.x}
            cy={duck.y}
            rx="44"
            ry="33"
            fill="none"
            stroke="#fff5aa"
            strokeDasharray="6 5"
            strokeWidth="4"
          />
        )}
        {lambs.map((name) => {
          const plant = flock[name].clover;
          const route = kept[name] ? grazingRoute(name, kept[name]) : null;
          const pos = dusk && route ? walk(route, progress) : flock[name].hoof;
          return (
            <g key={name}>
              {!dusk && name === lamb && (
                <g
                  fill="none"
                  stroke="#fff1b0"
                  strokeWidth="3"
                  strokeDasharray="5 6"
                >
                  <ellipse
                    cx={plant.x}
                    cy={plant.y}
                    rx="27"
                    ry="19"
                    strokeWidth={result === 'clover' ? 7 : 3}
                  />
                  <ellipse
                    cx={pos.x}
                    cy={pos.y}
                    rx="34"
                    ry="17"
                    strokeWidth={result === 'lamb' ? 7 : 3}
                  />
                </g>
              )}
              <g
                transform={
                  'translate(' +
                  plant.x +
                  ' ' +
                  plant.y +
                  ') scale(' +
                  (dusk ? 1 - progress * 0.44 : 1) +
                  ')'
                }
              >
                <image href={flowers} x="-20" y="-19" width="40" height="31" />
              </g>
              <g
                data-fence-grazer={name}
                data-route={coordinates(route ?? [pos])}
                transform={'translate(' + pos.x + ' ' + pos.y + ')'}
              >
                <ellipse rx="25" ry="5" fill="#343a1d" opacity=".24" />
                <image
                  href={wool[name]}
                  x="-31"
                  y="-49"
                  width="62"
                  height="51"
                  preserveAspectRatio="xMidYMax meet"
                />
              </g>
            </g>
          );
        })}
        {pegs.map((p, i) => (
          <g key={i} transform={'translate(' + p.x + ' ' + p.y + ')'}>
            <ellipse
              cx="4"
              cy="5"
              rx="12"
              ry="5"
              fill="#4a5329"
              opacity=".38"
            />
            <path
              d="M-7 2v-17q6-8 14-1V2q-6 7-14 0Z"
              fill="#a96c3e"
              stroke="#68442d"
              strokeWidth="2"
            />
            <ellipse cy="-15" rx="7" ry="3" fill="#e1b779" />
            <path
              d="M-6-4q6 4 12 0"
              fill="none"
              stroke={
                pins.includes(i) ||
                Object.values(kept).some((loop) => loop.includes(p))
                  ? '#fff0ae'
                  : '#cc945b'
              }
              strokeWidth="4"
            />
          </g>
        ))}
        {!dusk && !finger && pins.length === 2 && (
          <g
            data-fence-cue=""
            transform={'translate(' + anchorX + ' 204) scale(' + dir + ' 1)'}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
            pointerEvents="none"
          >
            <path
              d="M4-4Q56-42 108-98"
              stroke="#734428"
              strokeWidth="9"
              strokeDasharray="3 12"
            />
            <path
              d="M4-4Q56-42 108-98"
              stroke="#fff4b8"
              strokeWidth="5"
              strokeDasharray="3 12"
            />
            <path
              data-fence-arrowhead=""
              d="M99-100 112-104 109-90"
              stroke="#fff4b8"
              strokeWidth="6"
            />
            <path
              d="m13 14-8-12q-2-5 2-6l8 9-6-19q0-5 4-4l8 17-2-11q2-6 6-2l3 9 2-6q4-3 6 1l4 14q1 10-10 14Z"
              fill="#ffdfa1"
              stroke="#805034"
              strokeWidth="2.5"
            />
          </g>
        )}
        {!dusk &&
          !finger &&
          pins.length === 3 &&
          pins.some((id) => id === 2 || id === (lamb === 'cream' ? 1 : 3)) && (
            <ellipse
              cx={lamb === 'cream' ? 180 : 420}
              cy="313"
              rx="18"
              ry="17"
              stroke="#fff4b8"
              strokeWidth="5"
              strokeDasharray="4 5"
              fill="none"
              pointerEvents="none"
            />
          )}
        {!dusk && (
          <polygon
            points={coordinates(fixed)}
            data-fence-band=""
            fill="none"
            stroke="transparent"
            strokeWidth="43"
            pointerEvents="stroke"
            style={{ cursor: 'grab' }}
          />
        )}
      </svg>
      {!dusk &&
        pegs.map((p, id) => (
          <button
            type="button"
            key={id}
            className="fence-peg"
            data-fence-peg={id}
            aria-label={c.peg + ' ' + (id + 1)}
            aria-pressed={pins.includes(id)}
            style={{ left: p.x / 6 + '%', top: p.y / 4 + '%' }}
            onClick={() => add(id)}
          />
        ))}
    </div>
  );
}
