import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  centres,
  clamp,
  grip,
  hint,
  kinds,
  rotate,
  signed,
  upper,
  type Brew,
  type Point,
  type Scene,
  type Size,
} from './sand';
import { Cup, Gauge, Glassware, GuestPicture } from './Glassware';
import art from './work.webp';
export type Grip = Size | 'next' | 'serve';
type Hand = {
  id: number;
  grip: Grip;
  from: Point;
  anchor: Point;
  last: number;
  angle: number;
  distance: number;
};
const spoon = { x: 514, y: 330 },
  cup = { x: 521, y: 248 };
const angle = (p: Point, c: Point) => Math.atan2(p.y - c.y, p.x - c.x);
export function TeaField({
  brew,
  scene,
  pouring,
  inspect,
  disabled,
  act,
  gesture,
  handled,
  label,
}: {
  brew: Brew;
  scene: Scene;
  pouring: number;
  inspect: boolean;
  disabled: boolean;
  act: (k: Grip, sign?: 1 | -1, part?: number) => void;
  gesture: (held: boolean) => void;
  handled: () => void;
  label: string;
}) {
  const ref = useRef<SVGSVGElement>(null),
    hand = useRef<Hand | null>(null),
    [drag, setDrag] = useState<Hand | null>(null),
    [size, setSize] = useState(24);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () =>
      setSize(Math.max(19, 23 / (el.getScreenCTM()?.a || 1)));
    measure();
    const o = new ResizeObserver(measure);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const shown = { ...scene };
  if (drag && (drag.grip === 'small' || drag.grip === 'large'))
    shown[drag.grip] = {
      ...scene[drag.grip],
      angle: scene[drag.grip].angle + drag.angle,
    };
  function world(e: PointerEvent<SVGSVGElement>) {
    const q = e.currentTarget.getScreenCTM();
    return q
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(q.inverse())
      : null;
  }
  const at = (k: Grip): Point =>
    k === 'next' ? spoon : k === 'serve' ? cup : grip(k, shown[k].angle);
  function down(e: PointerEvent<SVGSVGElement>) {
    const p = world(e);
    if (!p || hand.current || e.button !== 0 || !e.isPrimary || disabled)
      return;
    const candidates: Grip[] = ['small', 'large', 'next', 'serve'];
    let k: Grip | null = null,
      best = Infinity;
    for (const v of candidates) {
      const pt = at(v),
        dist = Math.hypot(pt.x - p.x, pt.y - p.y);
      if (dist <= size && dist < best) {
        best = dist;
        k = v;
      }
    }
    if (!k) {
      const hit = (e.target as Element)
        .closest('[data-tea-turn-surface]')
        ?.closest<SVGGElement>('[data-tea-glass]');
      const value = hit?.dataset.teaGlass;
      if (
        (value === 'small' || value === 'large') &&
        Math.hypot(p.x - centres[value].x, p.y - centres[value].y) > 28
      )
        k = value;
    }
    if (!k) return;
    const anchor = best < Infinity ? at(k) : p;
    const h = {
      id: e.pointerId,
      grip: k,
      from: p,
      anchor,
      last: k === 'small' || k === 'large' ? angle(anchor, centres[k]) : 0,
      angle: 0,
      distance: 0,
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = h;
    setDrag({ ...h });
    gesture(true);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current,
      p = world(e);
    if (!h || !p || h.id !== e.pointerId) return;
    const dx = p.x - h.from.x,
      dy = p.y - h.from.y;
    h.distance = Math.max(h.distance, Math.hypot(dx, dy));
    if ((h.grip === 'small' || h.grip === 'large') && h.distance > 1.3) {
      const q = { x: h.anchor.x + dx, y: h.anchor.y + dy },
        c = centres[h.grip];
      if (Math.hypot(q.x - c.x, q.y - c.y) > 10) {
        const a = angle(q, c);
        h.angle = clamp(h.angle + signed(a - h.last), -Math.PI, Math.PI);
        h.last = a;
      }
    }
    setDrag({ ...h });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (!cancel) move(e);
    hand.current = null;
    setDrag(null);
    gesture(false);
    handled();
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) return;
    if (h.distance < 3) act(h.grip);
    else if (
      (h.grip === 'small' || h.grip === 'large') &&
      Math.abs(h.angle) >= Math.PI * 0.69
    )
      act(h.grip, h.angle < 0 ? -1 : 1, Math.abs(h.angle) / Math.PI);
  }
  const cue = hint(scene, brew.guest),
    turning = cue === 'small' || cue === 'large' ? cue : null;
  let mark = '';
  if (turning) {
    const c = centres[turning],
      start = shown[turning].angle;
    const arc = Array.from({ length: 28 }, (_, i) => {
      const a = rotate({ x: 0, y: -73 }, start + (i / 27) * 2.35);
      return { x: c.x + a.x, y: c.y + a.y };
    });
    const last = arc[27],
      near = arc[25];
    if (last && near) {
      const dx = last.x - near.x,
        dy = last.y - near.y,
        len = Math.hypot(dx, dy),
        u = dx / len,
        v = dy / len;
      mark =
        arc.map((pt, i) => (i ? 'L' : 'M') + pt.x + ' ' + pt.y).join('') +
        `m${-12 * u - 6 * v} ${-12 * v + 6 * u}L${last.x} ${last.y}l${-12 * u + 6 * v} ${-12 * v - 6 * u}`;
    }
  } else if (cue === 'next') mark = 'M465 336q17-13 37-8m-8-7 8 7-11 5';
  else if (cue === 'serve') mark = 'M473 264q12-19 30-18m-8-6 8 6-7 8';
  return (
    <svg
      ref={ref}
      data-tea-field=""
      data-tea-held={drag?.grip ?? ''}
      className="yrsa-field"
      viewBox="0 0 600 400"
      role="img"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
    >
      <image href={art} width="600" height="400" />
      <path
        d="M470 240q44-14 100 0l-4 9-93 1Zm10 8v22m76-22 1 19"
        fill="#ad8153"
        stroke="#67472f"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <GuestPicture guest={brew.guest} foot={{ x: 531, y: 241 }} size={136} />
      {kinds.map((k) => (
        <Glassware
          key={k}
          size={k}
          g={shown[k]}
          flow={upper(k, shown[k]) > 0 ? pouring : 0}
        />
      ))}
      <Cup
        guest={brew.guest}
        stamp={brew.stamp}
        time={scene.time}
        x={cup.x}
        y={cup.y}
      />
      <Gauge guest={brew.guest} time={scene.time} />
      <g
        data-tea-spoon=""
        transform={`translate(${spoon.x} ${spoon.y + (drag?.grip === 'next' ? 3 : 0)})`}
      >
        <path
          d="M-23 11l43-22"
          stroke="#643d28"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M-22 9l42-22"
          stroke="#e0b778"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <ellipse
          cx="-5"
          cy="0"
          rx="19"
          ry="12"
          transform="rotate(-25)"
          fill="#b28051"
          stroke="#5d3d2c"
          strokeWidth="2"
        />
        <path d="M-13 1q8-10 18-3-7 6-18 3Z" fill="#f3c467" />
        <circle cx="-10" cy="0" r="1" fill="#815536" />
      </g>
      {!drag && !pouring && !inspect && mark && (
        <g
          data-tea-cue={cue}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {['#49382e', '#ffe59a'].map((col, i) => (
            <path key={col} d={mark} stroke={col} strokeWidth={i ? 3.8 : 8} />
          ))}
        </g>
      )}
      {(['small', 'large', 'next', 'serve'] as const).map((k) => (
        <circle
          key={k}
          data-tea-grip={k}
          cx={at(k).x}
          cy={at(k).y}
          r={size}
          fill="transparent"
          style={{
            cursor: k === 'small' || k === 'large' ? 'grab' : 'pointer',
          }}
        />
      ))}
    </svg>
  );
}
