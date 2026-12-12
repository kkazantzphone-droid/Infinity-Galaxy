import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  active,
  begin,
  clamp,
  handTurn,
  knob,
  part,
  picture,
  type Point,
  type Setup,
} from './hinges';
import { Print, Toy } from './Toy';
import work from './work.webp';
import show from './show.webp';
type Hand = {
  id: number;
  orig: Setup;
  index: number;
  start: Point;
  anchor: Point;
  live: number;
  kind: 'knob' | 'clip';
  travel: number;
};
export function Field({
  g,
  zoom,
  update,
  select,
  hint,
  weak,
}: {
  g: Setup;
  zoom: boolean;
  update: (g: Setup) => void;
  select: (i: number) => void;
  hint: string;
  weak: (v: boolean) => void;
}) {
  const ref = useRef<SVGSVGElement>(null),
    hand = useRef<Hand | null>(null),
    [radius, setRadius] = useState(25),
    [held, setHeld] = useState<number | null>(null);
  const j = held ?? active(g),
    t = part(g.progress, j),
    grip = knob(j, t);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = () =>
      setRadius(Math.max(19, 23 / (el.getScreenCTM()?.a || 1)));
    resize();
    const o = new ResizeObserver(resize);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  function local(e: PointerEvent<SVGSVGElement>) {
    const inverse = e.currentTarget.getScreenCTM()?.inverse();
    return inverse
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse)
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    const p = local(e);
    if (!p || hand.current || e.button !== 0) return;
    const onKnob =
      g.phase !== 'running' && Math.hypot(p.x - grip.x, p.y - grip.y) <= radius;
    const closest = clamp(Math.round((p.y - 76) / 72), 0, 3);
    const clip =
      Math.hypot(p.x - 511, p.y - (76 + 72 * closest)) <= radius
        ? closest
        : null;
    const plaque = (e.target as Element).closest<SVGElement>(
      '[data-ladder-block]',
    );
    const choice = clip ?? (plaque ? Number(plaque.dataset.ladderBlock) : null);
    if (!onKnob && choice === null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      orig: g,
      id: e.pointerId,
      index: onKnob ? j : (choice ?? 0),
      start: p,
      anchor: grip,
      live: g.progress,
      travel: 0,
      kind: onKnob ? 'knob' : 'clip',
    };
    if (onKnob) setHeld(j);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current,
      p = local(e);
    if (!h || !p || e.pointerId !== h.id) return;
    const dx = p.x - h.start.x,
      dy = p.y - h.start.y;
    h.travel = Math.max(h.travel, Math.hypot(dx, dy));
    if (h.kind !== 'knob' || h.travel < 1.6) return;
    const f = handTurn(h.index, { x: h.anchor.x + dx, y: h.anchor.y + dy });
    const goal = begin(h.orig).goal;
    h.live =
      h.orig.direction === 1
        ? Math.min(h.index + f, goal)
        : Math.max(h.index + f, goal);
    update({ ...h.orig, progress: h.live });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (!cancel) move(e);
    hand.current = null;
    setHeld(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (h.kind === 'clip') {
      if (!cancel && h.travel < 11) select(h.index);
      return;
    }
    if (cancel) {
      update(h.orig);
      return;
    }
    if (h.travel < 2.2) {
      if (h.orig.phase === 'end') return;
      weak(false);
      update(begin(h.orig));
      return;
    }
    if ((h.live - h.orig.progress) * h.orig.direction < 0.11) {
      update(h.orig);
      weak(true);
      return;
    }
    weak(false);
    update(begin(h.orig, h.live));
  }
  const p = g.phase === 'ready' && held === null;
  return (
    <svg
      ref={ref}
      className="rikke-field"
      viewBox="0 0 600 400"
      role="img"
      aria-label={hint}
      data-ladder-field=""
      data-ladder-held={held !== null}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
    >
      <image href={zoom ? show : work} width="600" height="400" />
      <Toy g={g} cue={p} heldIndex={held} />
      <circle
        data-ladder-grip=""
        cx={grip.x}
        cy={grip.y}
        r={radius}
        fill="transparent"
        style={{ cursor: 'grab' }}
      />
      {[0, 1, 2, 3].map((i) => {
        const y = 76 + i * 72,
          selected = g.stop === i;
        return (
          <g key={i} data-ladder-clip={i} data-selected={selected}>
            <rect
              x="484"
              y={y - 22}
              width="54"
              height="44"
              rx="8"
              fill={selected ? '#fde099' : '#ddd7af'}
              stroke={selected ? '#ffec9d' : '#7f735b'}
              strokeWidth={selected ? 4 : 2}
            />
            <Print
              name={picture(g.project, i, g.angle > 0.5)}
              x={495}
              y={y - 17}
              width={32}
              height={33}
            />
            {selected && (
              <path
                d={`M486 ${y - 5}q-5-7-10-2l-5 5q-5 1-3 6l9 5 10 1 4-6-4-3q3-3-1-6Z`}
                fill="#d28955"
                stroke="#67482f"
                strokeWidth="1.5"
              />
            )}
            <circle
              data-ladder-clip-hit={i}
              cx="511"
              cy={y}
              r={radius}
              fill="transparent"
              style={{ cursor: 'pointer' }}
            />
          </g>
        );
      })}
    </svg>
  );
}
