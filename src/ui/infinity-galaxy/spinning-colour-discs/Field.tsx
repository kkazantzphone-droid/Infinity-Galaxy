import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  at,
  adjust,
  centre,
  crank,
  crankRadius,
  drive,
  film,
  matching,
  mixPaint,
  paint,
  seam,
  signed,
  tabRadius,
  target,
  turn,
  type Job,
  type Point,
} from './optics';
import { Badge, MatchGauge, Performer, Wheel } from './PaperWheel';
import work from './work.webp';
import show from './show.webp';
type Control = 'seam' | 'drive' | 'brake' | 'badge';
type Hand = {
  id: number;
  kind: Control;
  from: Point;
  anchor: Point;
  orig: Job;
  live: Job;
  lastAngle: number;
  travel: number;
};
const brake = { x: 156, y: 313 },
  badge = { x: 522, y: 271 },
  foot = { x: 506, y: 241 };
const bearing = (p: Point) => Math.atan2(p.y - centre.y, p.x - centre.x);
export function Field({
  g,
  zoom,
  write,
  holding,
  commit,
  act,
  hint,
  first,
}: {
  g: Job;
  zoom: boolean;
  write: (g: Job) => void;
  holding: (v: boolean) => void;
  commit: () => void;
  act: (c: Control) => void;
  hint: string;
  first: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null),
    hand = useRef<Hand | null>(null),
    [grip, setGrip] = useState<Control | null>(null),
    [r, setR] = useState(25);
  const here: Record<Control, Point> = {
    seam: at(seam(g), tabRadius),
    drive: at(crank(g), crankRadius),
    brake,
    badge,
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setR(Math.max(19, 23 / (el.getScreenCTM()?.a || 1)));
    measure();
    const o = new ResizeObserver(measure);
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
    const op = film(g.omega),
      possible: Control[] =
        op >= 0.99
          ? ['drive', 'brake', 'badge']
          : ['drive', 'seam', 'brake', 'badge'];
    let selected: Control | null = null,
      best = Infinity;
    for (const k of possible) {
      const d = Math.hypot(p.x - here[k].x, p.y - here[k].y);
      if (d <= r && d < best) {
        best = d;
        selected = k;
      }
    }
    let anchor = selected ? here[selected] : null;
    if (!selected && op < 0.9) {
      const radial = Math.hypot(p.x - centre.x, p.y - centre.y),
        a = seam(g);
      if (
        radial > 42 &&
        radial <= 117 &&
        Math.abs(signed(bearing(p) - a)) * radial < 11
      ) {
        selected = 'seam';
        anchor = at(a, radial);
      }
    }
    if (
      !selected &&
      !zoom &&
      (e.target as Element).closest('[data-disc-badge=costume]')
    ) {
      selected = 'badge';
      anchor = p;
    }
    if (!selected || !anchor) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      kind: selected,
      from: p,
      anchor,
      orig: g,
      live: g,
      lastAngle: bearing(anchor),
      travel: 0,
    };
    setGrip(selected);
    holding(true);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current,
      p = local(e);
    if (!h || !p || h.id !== e.pointerId) return;
    const dx = p.x - h.from.x,
      dy = p.y - h.from.y;
    h.travel = Math.max(h.travel, Math.hypot(dx, dy));
    if (h.travel < 1.6 || (h.kind !== 'drive' && h.kind !== 'seam')) return;
    const dest = { x: h.anchor.x + dx, y: h.anchor.y + dy };
    if (Math.hypot(dest.x - centre.x, dest.y - centre.y) < 7) return;
    const a = bearing(dest),
      delta = signed(a - h.lastAngle);
    h.lastAngle = a;
    if (h.kind === 'drive') h.live = drive(h.live, delta);
    else h.live = adjust(h.live, h.live.fraction + delta / turn);
    write(h.live);
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (!cancel) move(e);
    hand.current = null;
    setGrip(null);
    holding(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      write(h.orig);
      return;
    }
    if (h.travel < 3.1) {
      write(h.orig);
      act(h.kind);
    } else if (h.kind === 'drive' || h.kind === 'seam') commit();
  }
  const op = film(g.omega),
    sample = g.sample,
    sampleInk = sample
      ? mixPaint(g.dancer, sample.pair, sample.fraction)
      : '#6f6b61';
  return (
    <svg
      ref={ref}
      className="kaisa-field"
      viewBox="0 0 600 400"
      data-disc-field=""
      data-disc-held={grip ?? ''}
      aria-label={hint}
      role="img"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
    >
      <image href={zoom ? show : work} width="600" height="400" />
      <path
        d="M142 318q-6 10 5 14h41l17-26 16-33-10-6-21 37Z"
        stroke="#67472f"
        strokeWidth="2"
        fill="#c69a66"
      />
      <g
        data-disc-brake-pad=""
        transform={grip === 'brake' ? 'rotate(-6 196 292)' : undefined}
      >
        <path
          d="M155 311l53-34 21-24"
          stroke="#7f573a"
          strokeWidth="8"
          fill="none"
        />
        <path
          d="m219 258 11-16"
          stroke="#643e38"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <rect
          x="134"
          y="303"
          width="44"
          height="20"
          rx="8"
          fill="#c56c53"
          stroke="#693f33"
          strokeWidth="2"
        />
        <path
          d="M145 312h23"
          stroke="#f4c38b"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <Wheel g={g} held={grip} cue={first && grip === null} />
      <Performer
        dancer={g.dancer}
        foot={foot}
        size={146}
        color={paint(g.dancer, target(g.dancer))}
        kind="costume"
      />
      <path
        d="M445 290h118"
        stroke="#a57f51"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <Badge
        dancer={g.dancer}
        kind="sample"
        color={sampleInk}
        x={465}
        y={271}
        r={20}
      />
      <Badge
        dancer={g.dancer}
        kind="goal"
        color={paint(g.dancer, target(g.dancer))}
        x={badge.x}
        y={badge.y}
        r={25}
      />
      {matching(g) && (
        <path
          d="M488 272l4 4 9-11"
          fill="none"
          stroke="#fff1ba"
          strokeWidth="3.3"
          strokeLinecap="round"
        />
      )}
      {sample && !matching(g) && op > 0.98 && (
        <path
          data-disc-recover-arrow=""
          d="M183 337q-20 1-27-13m-2 8 2-8 9 2"
          fill="none"
          stroke="#ffe0a2"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <MatchGauge g={g} />
      <g fill="transparent">
        {(['seam', 'drive', 'brake', 'badge'] as const).map((k) => (
          <circle
            key={k}
            data-disc-grip={k}
            cx={here[k].x}
            cy={here[k].y}
            r={r}
            pointerEvents={op >= 0.99 && k === 'seam' ? 'none' : 'all'}
            style={{
              cursor: k === 'drive' || k === 'seam' ? 'grab' : 'pointer',
            }}
          />
        ))}
      </g>
    </svg>
  );
}
