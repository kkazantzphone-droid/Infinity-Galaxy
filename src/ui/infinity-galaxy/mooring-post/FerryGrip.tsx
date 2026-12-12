import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Scene } from './FerryScene';
import {
  bank,
  boatX,
  clue,
  ends,
  guide,
  moveBoat,
  post,
  type Point,
  type Rig,
  type Trip,
} from './rig';
type Grip = 'boat' | 'dock' | 'wrap' | 'tail' | 'flow';
interface Hold {
  id: number;
  kind: Grip;
  from: Point;
  anchor: Point;
  original: Rig;
  live: Rig;
  moved: boolean;
}
function local(e: PointerEvent<SVGSVGElement>) {
  const inverse = e.currentTarget.getScreenCTM()?.inverse();
  return inverse
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse)
    : null;
}
export function FerryGrip({
  trip,
  update,
  tap,
  release,
  label,
}: {
  trip: Trip;
  update: (rig: Rig) => void;
  tap: (kind: Grip) => void;
  release: () => void;
  label: string;
}) {
  const field = useRef<SVGSVGElement>(null),
    hand = useRef<Hold | null>(null),
    [radius, setRadius] = useState(24),
    [holding, setHolding] = useState<Grip | null>(null);
  useLayoutEffect(() => {
    const svg = field.current;
    if (!svg) return;
    const size = () =>
      setRadius(Math.max(19, 23 / (svg.getScreenCTM()?.a || 1)));
    size();
    const observer = new ResizeObserver(size);
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);
  const rope = ends(trip),
    [lo, hi] = bank(trip.round),
    anchors: Record<Grip, Point> = {
      boat: { x: boatX(trip.position), y: 184 },
      dock: { x: boatX((lo + hi) / 2), y: 99 },
      wrap: rope.knot,
      tail: rope.tail,
      flow: { x: 134, y: 170 },
    };
  function target(p: Point, e: PointerEvent<SVGSVGElement>): Grip | null {
    const grips = Object.keys(anchors) as Grip[];
    let best: Grip | null = null,
      min = Infinity;
    for (const g of grips) {
      const d = Math.hypot(p.x - anchors[g].x, p.y - anchors[g].y);
      if (d <= radius && d < min) {
        best = g;
        min = d;
      }
    }
    return (
      best ??
      ((e.target as Element).closest<SVGElement>('[data-sigrid-hit]')?.dataset
        .sigridHit as Grip | undefined) ??
      null
    );
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (hand.current || e.button !== 0) return;
    const p = local(e);
    if (!p) return;
    const kind = target(p, e);
    if (!kind) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      kind,
      from: p,
      anchor: anchors[kind],
      original: trip,
      live: trip,
      moved: false,
    };
    setHolding(kind);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = hand.current,
      p = local(e);
    if (!g || e.pointerId !== g.id || !p) return;
    const dx = p.x - g.from.x,
      dy = p.y - g.from.y;
    if (!g.moved && Math.hypot(dx, dy) < 2.2) return;
    g.moved = true;
    if (g.kind === 'boat') {
      g.live = moveBoat(g.original, dx, trip.round);
    } else if (g.kind === 'wrap' || g.kind === 'tail') {
      g.live = guide(
        g.live,
        { x: g.anchor.x + dx, y: g.anchor.y + dy },
        g.kind,
      );
    } else {
      return;
    }
    update(g.live);
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const g = hand.current;
    if (!g || e.pointerId !== g.id) return;
    if (!cancel) move(e);
    hand.current = null;
    setHolding(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      update(g.original);
      return;
    }
    if (g.moved) release();
    else tap(g.kind);
  }
  const toggleAngle =
    (Math.atan2(post.k * Math.cos(rope.b), -Math.sin(rope.b)) * 180) / Math.PI;
  return (
    <svg
      ref={field}
      className="sigrid-field"
      viewBox="0 0 600 400"
      role="img"
      aria-label={label}
      data-sigrid-stage="working"
      data-sigrid-held={holding ?? ''}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => up(e, false)}
      onPointerCancel={(e) => up(e, true)}
      onLostPointerCapture={(e) => up(e, true)}
    >
      <Scene trip={trip} cue={holding ? undefined : clue(trip)}>
        <g fill="transparent" className="sigrid-hits">
          <rect
            data-sigrid-hit="boat"
            x={anchors.boat.x - 44}
            y="148"
            width="93"
            height="59"
            rx="14"
          />
          <rect
            data-sigrid-hit="dock"
            x={boatX(lo) - 5}
            y="116"
            width={(hi - lo) * 26 + 10}
            height="31"
          />
          <rect
            data-sigrid-hit="wrap"
            x={post.x - post.r}
            y="205"
            width="56"
            height="78"
            rx="12"
          />
          <rect
            data-sigrid-hit="tail"
            transform={`translate(${rope.tail.x} ${rope.tail.y}) rotate(${toggleAngle})`}
            x="-4"
            y="-10"
            width="44"
            height="20"
            rx="8"
          />
          {(Object.keys(anchors) as Grip[]).map((g) => (
            <circle
              key={g}
              data-sigrid-grip={g}
              cx={anchors[g].x}
              cy={anchors[g].y}
              r={radius}
            />
          ))}
        </g>
      </Scene>
    </svg>
  );
}
