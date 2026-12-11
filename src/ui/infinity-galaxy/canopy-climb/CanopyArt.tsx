import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  blossom,
  grip,
  knots,
  length,
  nearest,
  other,
  picturedMove,
  reach,
  shoulders,
  wrist,
} from './climbing';
import type { GripState, Hand, Point, Result } from './climbing';
import type { canopyCopy } from './copy';
import forest from './forest.webp';
import esme from './esme.webp';
import friends from './friends.webp';
import friend from './friend.webp';
import pink from './pink.webp';
import gold from './gold.webp';
import bough from './bough.webp';

const plants = { pink, gold };
const paths = [
  [-1, 0, 2, 4, 6, 8, 10, 11],
  [-2, 1, 3, 5, 7, 9, 10],
];
function endPoint(id: number) {
  return id === -1
    ? { x: -26, y: 74 }
    : id === -2
      ? { x: -27, y: 249 }
      : id === 11
        ? { x: 641, y: 134 }
        : grip(id);
}
function branch(a: Point, b: Point) {
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return (
    <image
      key={b.x + ',' + a.x}
      href={bough}
      x="-6"
      y="-26"
      height="37"
      width={length(a, b) + 12}
      preserveAspectRatio="none"
      transform={'translate(' + a.x + ' ' + a.y + ') rotate(' + angle + ')'}
    />
  );
}
function Paw({ p, hand }: { p: Point; hand: Hand }) {
  return (
    <g transform={'translate(' + p.x + ' ' + p.y + ')'} data-canopy-paw={hand}>
      <circle r="17" fill="#efe089" stroke="#674a39" strokeWidth="2" />
      <path
        d="M-11 0q1-12 9-9 10-3 15 7-3 8-11 8-8 0-13-6"
        fill="#b28861"
        stroke="#765c48"
        strokeWidth="2"
      />
      {[-7, 0, 7].map((x) => (
        <path
          key={x}
          d={'M' + x + ' 0q4 8-2 12 4-1 6-6 2-4 0-8'}
          fill="#faeac9"
          stroke="#8c7358"
          strokeWidth="1.5"
        />
      ))}
    </g>
  );
}
function TrailMark({ at, active }: { at: Point; active: boolean }) {
  return (
    <g
      transform={'translate(' + at.x + ' ' + at.y + ')'}
      fill={active ? '#ffe89a' : '#d99b69'}
      stroke={active ? '#694834' : '#776341'}
      strokeWidth="1.6"
    >
      <ellipse cy="3" rx={active ? 8 : 5} ry={active ? 6 : 3.5} />
      {[-5, 0, 5].map((x, i) => (
        <ellipse
          key={x}
          cx={x}
          cy={i === 1 ? -6 : -5}
          rx={active ? 2.8 : 1.9}
          ry={active ? 4 : 3}
        />
      ))}
    </g>
  );
}
function pointOnField(e: PointerEvent<HTMLDivElement>) {
  const matrix = e.currentTarget.querySelector('svg')?.getScreenCTM();
  if (!matrix) return null;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
    matrix.inverse(),
  );
  return { x: p.x, y: p.y };
}
interface Props {
  state: GripState;
  stops: number[];
  step: number;
  result: Result;
  c: ReturnType<typeof canopyCopy>;
  take: (id: number, hand?: Hand) => void;
  miss: () => void;
}
const names: Hand[] = ['left', 'right'];
type Gesture = { id: number; start: Point } & (
  { hand: Hand } | { node: HTMLButtonElement; index: number }
);
export function CanopyArt({
  state,
  stops,
  step,
  result,
  c,
  take,
  miss,
}: Props) {
  const gesture = useRef<Gesture | null>(null),
    handled = useRef(false);
  const [pulled, setPulled] = useState<{ hand: Hand; point: Point } | null>(
    null,
  );
  const hands = {
    left: grip(state.holds.left),
    right: grip(state.holds.right),
  };
  if (pulled) hands[pulled.hand] = pulled.point;
  const body = shoulders(hands.left, hands.right),
    cue = picturedMove(state);
  function start(e: PointerEvent<HTMLDivElement>) {
    if (
      state.resting ||
      gesture.current ||
      e.button !== 0 ||
      !e.isPrimary ||
      !(e.target instanceof Element)
    )
      return;
    handled.current = false;
    const p = pointOnField(e);
    if (!p) return;
    const node = e.target.closest<HTMLButtonElement>('[data-canopy-node]');
    const target = node?.dataset.canopyNode;
    const hand = names.find((h) =>
      target === undefined
        ? length(p, hands[h]) < 25
        : state.holds[h] === Number(target),
    );
    if (!hand && (!node || target === undefined)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (hand) gesture.current = { id: e.pointerId, hand, start: p };
    else if (node)
      gesture.current = {
        id: e.pointerId,
        node,
        index: Number(target),
        start: p,
      };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current,
      p = pointOnField(e);
    if (g?.id !== e.pointerId || !p || !('hand' in g)) return;
    const point = wrist(grip(state.holds[other(g.hand)]), p);
    setPulled({ hand: g.hand, point });
  }
  function end(e: PointerEvent<HTMLDivElement>, cancel: boolean) {
    const g = gesture.current;
    if (g?.id !== e.pointerId) return;
    const p = pointOnField(e);
    handled.current = true;
    gesture.current = null;
    setPulled(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel || !p) return;
    if ('node' in g) {
      if (
        g.node.contains(document.elementFromPoint(e.clientX, e.clientY)) &&
        length(g.start, p) <= 32
      )
        take(g.index);
      return;
    }
    if (length(g.start, p) < 10) {
      take(state.holds[g.hand]);
      return;
    }
    const id = nearest(p);
    if (id !== null) take(id, g.hand);
    else miss();
  }
  const home = grip(10),
    trail = stops.map(grip);
  const transform = (p: Point) => 'translate(' + p.x + ' ' + p.y + ')';
  return (
    <div
      className="canopy-scene"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => {
        if (gesture.current?.id === e.pointerId) {
          gesture.current = null;
          setPulled(null);
        }
      }}
      onClickCapture={(e) => {
        if (handled.current && e.detail !== 0) {
          e.stopPropagation();
          e.preventDefault();
          handled.current = false;
        }
      }}
    >
      <img
        src={forest}
        className="canopy-forest"
        alt={c.valley}
        draggable={false}
      />
      <svg
        className="canopy-overlay"
        data-canopy-field=""
        viewBox="0 0 600 400"
      >
        {paths.map((lane) => (
          <g key={lane[0]}>
            {lane
              .slice(1)
              .map((id, i) => branch(endPoint(lane[i] ?? id), endPoint(id)))}
          </g>
        ))}
        {knots.map((p, id) => (
          <g key={id} transform={transform(p)}>
            <ellipse
              cy="2"
              rx="14"
              ry="12"
              fill="#835b3e"
              stroke="#473c2c"
              strokeWidth="2.4"
            />
            <ellipse
              cy="0"
              rx="9"
              ry="7"
              stroke="#dbc996"
              fill="#aa8050"
              strokeWidth="2.7"
            />
          </g>
        ))}
        {[8, 9].map((id) => {
          const p = grip(id),
            flower = blossom(id);
          return (
            flower && (
              <image
                key={id}
                href={plants[flower]}
                width="47"
                height="47"
                x={p.x - 22}
                y={p.y - 43}
              />
            )
          );
        })}
        <g
          aria-label={state.resting ? c.friends : c.nest}
          transform={transform(home)}
        >
          <image
            href={state.resting ? friends : friend}
            x={state.resting ? -84 : -41}
            y={state.resting ? -82 : -63}
            width={state.resting ? 132 : 83}
            height={state.resting ? 90 : 65}
          />
        </g>
        <g data-canopy-trail="" data-stops={stops.join(',')}>
          {state.resting && (
            <>
              <polyline
                data-canopy-trace=""
                points={trail.map((p) => p.x + ',' + p.y).join(' ')}
                fill="none"
                stroke="#fbe4a5"
                strokeWidth="4"
                strokeDasharray="3 7"
                strokeLinecap="round"
              />
              {trail.map((p, i) => (
                <TrailMark key={i} at={p} active={i === step} />
              ))}
            </>
          )}
        </g>
        {state.resting && state.orchid && (
          <image
            data-canopy-keepsake={state.orchid}
            href={plants[state.orchid]}
            x={home.x + 6}
            y={home.y - 20}
            width="34"
            height="34"
          />
        )}
        {!state.resting && (
          <>
            {(pulled || result === 'far') && (
              <circle
                data-canopy-reach=""
                cx={
                  pulled
                    ? hands[other(pulled.hand)].x
                    : cue
                      ? hands[other(cue.hand)].x
                      : body.x
                }
                cy={
                  pulled
                    ? hands[other(pulled.hand)].y
                    : cue
                      ? hands[other(cue.hand)].y
                      : body.y
                }
                r={reach}
                fill="#f3e5a0"
                fillOpacity=".06"
                stroke="#84653b"
                strokeWidth="2.7"
                strokeDasharray="4 10"
              />
            )}
            {names.map((hand) => {
              const p = hands[hand],
                d =
                  'M' +
                  body.x +
                  ' ' +
                  body.y +
                  ' Q' +
                  (body.x * 0.5 + p.x * 0.5 + (p.x < body.x ? -8 : 8)) +
                  ' ' +
                  (body.y * 0.5 + p.y * 0.5 + 7) +
                  ' ' +
                  p.x +
                  ' ' +
                  p.y;
              return (
                <g key={hand} fill="none" strokeLinecap="round">
                  <path d={d} stroke="#654c3d" strokeWidth="17" />
                  <path d={d} stroke="#bc976f" strokeWidth="13" />
                  <path
                    d={d}
                    stroke="#d4b28e"
                    strokeWidth="5"
                    strokeDasharray="8 5"
                  />
                </g>
              );
            })}
            <g transform={transform(body)} data-canopy-shoulders="">
              <image href={esme} x="-31" y="-22" width="64" height="78" />
              {state.orchid && (
                <image
                  href={plants[state.orchid]}
                  x="11"
                  y="12"
                  width="25"
                  height="25"
                />
              )}
            </g>
            {names.map((hand) => (
              <Paw key={hand} p={hands[hand]} hand={hand} />
            ))}
            {cue && !pulled && (
              <g
                data-canopy-cue=""
                data-canopy-from={cue.hand}
                data-canopy-to={cue.id}
                fill="none"
                strokeLinecap="round"
              >
                <line
                  x1={hands[cue.hand].x}
                  y1={hands[cue.hand].y}
                  x2={grip(cue.id).x}
                  y2={grip(cue.id).y}
                  stroke="#614336"
                  strokeWidth="5"
                  strokeDasharray="1 13"
                />
                <circle
                  cx={grip(cue.id).x}
                  cy={grip(cue.id).y}
                  r="23"
                  stroke="#fff9bd"
                  strokeWidth="5"
                />
                <circle
                  cx={grip(cue.id).x}
                  cy={grip(cue.id).y}
                  r="26"
                  stroke="#876b42"
                  strokeWidth="2.5"
                  strokeDasharray="5 6"
                />
              </g>
            )}
          </>
        )}
      </svg>
      {!state.resting &&
        knots.map((p, id) => (
          <button
            type="button"
            className="canopy-grip"
            key={id}
            data-canopy-node={id}
            aria-label={
              id === 10
                ? c.nest
                : id === 8
                  ? c.pink
                  : id === 9
                    ? c.gold
                    : c.branch + ' ' + (id + 1)
            }
            aria-pressed={id === state.holds.left || id === state.holds.right}
            style={{ left: p.x / 6 + '%', top: p.y / 4 + '%' }}
            onClick={() => take(id)}
          />
        ))}
    </div>
  );
}
