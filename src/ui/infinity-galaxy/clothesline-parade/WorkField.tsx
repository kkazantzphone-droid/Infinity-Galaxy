import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import {
  carry,
  getTool,
  clamp,
  close,
  deg,
  full,
  pins,
  rope,
  spread,
  tail,
  test,
  type Job,
  type Point,
} from './peg';
import { Clothes, Line, Section } from './Paint';
import work from './work.webp';
import type { pegCopy } from './copy';
type Grip = 'tail' | 'back-tail' | 'coil' | 'cloth';
type Drag = {
  i: number;
  id: number;
  grip: Grip;
  start: Point;
  original: Job;
  current: Job;
  moved: boolean;
};
type Props = {
  j: Job;
  i: number;
  words: ReturnType<typeof pegCopy>;
  onView: (j: Job | null) => void;
  select: (i: number) => void;
  commit: (j: Job, reason?: string) => void;
};
export function WorkField({ j, i, words, onView, select, commit }: Props) {
  const ref = useRef<Drag | null>(null),
    svg = useRef<SVGSVGElement>(null);
  const [r, setR] = useState(46);
  const [dragging, setDragging] = useState(false);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el) return;
    const size = () => setR(23 / (el.getScreenCTM()?.a || 0.5));
    size();
    const ob = new ResizeObserver(size);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  function point(e: PointerEvent<SVGSVGElement>) {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : { x: 0, y: 0 };
  }
  const spots = j.tools.flatMap((t, idx) => [
    { q: tail(t), idx, grip: 'tail' as const },
    { q: tail(t, -1), idx, grip: 'back-tail' as const },
    { q: t, idx, grip: 'coil' as const },
  ]);
  function begin(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || ref.current) return;
    const n =
      e.target instanceof Element ? e.target.closest('[data-peg-grip]') : null;
    if (!n) return;
    let index = Number(n.getAttribute('data-index') ?? i),
      grip = n.getAttribute('data-peg-grip') as Grip;
    const pt = point(e);
    if (grip !== 'cloth') {
      const closest = spots
        .map((s) => ({ ...s, dist: Math.hypot(s.q.x - pt.x, s.q.y - pt.y) }))
        .sort((a, b) => a.dist - b.dist)[0];
      if (!closest) return;
      index = closest.idx;
      grip = closest.grip;
      select(index);
    }
    e.preventDefault();
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    ref.current = {
      i: index,
      id: e.pointerId,
      grip,
      start: pt,
      original: j,
      current: j,
      moved: false,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = ref.current;
    if (!d || d.id !== e.pointerId) return;
    const p = point(e),
      dx = p.x - d.start.x,
      dy = p.y - d.start.y;
    if (Math.hypot(dx, dy) > 2) d.moved = true;
    const t = getTool(d.original, d.i);
    if (!d.moved) return;
    if (d.grip === 'tail' || d.grip === 'back-tail') {
      const side = d.grip === 'tail' ? 1 : -1;
      const z = clamp((tail(t, side).x - t.x + dx) / (0.88 * side), 0, 38),
        a = clamp(
          deg(Math.acos(z / Math.hypot(38, 53)) - Math.atan2(53, 38)),
          0,
          full,
        );
      d.current = spread(d.original, d.i, a);
    } else if (d.grip === 'coil')
      d.current = carry(d.original, d.i, t.x + dx, t.y + dy);
    onView(d.current);
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const d = ref.current;
    if (!d || d.id !== e.pointerId) return;
    if (!cancel) move(e);
    ref.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    onView(null);
    if (cancel) return;
    let n = d.current,
      reason = '';
    if ((d.grip === 'tail' || d.grip === 'back-tail') && !d.moved)
      n =
        getTool(d.original, d.i).angle >= full - 1
          ? close(d.original, d.i)
          : spread(d.original, d.i);
    if (d.grip === 'coil' && d.moved) {
      n = close(d.current, d.i);
      if (getTool(n, d.i).state === 'free') reason = 'wood';
    }
    if (d.grip === 'cloth')
      n =
        d.original.mode === 'rack'
          ? test(d.original)
          : { ...d.original, mode: 'rack' };
    commit(n, reason);
  }
  const t = getTool(j, i),
    h = tail(t),
    dest =
      t.state === 'free' && !t.angle
        ? 'tail'
        : t.state === 'free'
          ? 'coil'
          : 'cloth';
  const to = tail({ ...t, angle: full });
  const d =
    dest === 'tail'
      ? `M${h.x} ${h.y} Q${(h.x + to.x) / 2} ${to.y - 3} ${to.x} ${to.y}`
      : dest === 'coil'
        ? `M${t.x} ${t.y} Q${t.x + 13} ${t.y + 24} ${i ? 408 : 328} 150`
        : 'M482 219Q495 242 482 257';
  return (
    <svg
      ref={svg}
      className="brina-field"
      viewBox="0 0 600 400"
      data-peg-field=""
      aria-label={words.garden}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={(endPointer) => end(endPointer)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
    >
      <defs>
        <marker
          id="brina-arr"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="4"
          markerHeight="4"
          orient="auto-start-reverse"
        >
          <path
            d="M1 1L9 5 1 9"
            fill="#ffef82"
            stroke="#674a29"
            strokeWidth="1.25"
          />
        </marker>
      </defs>
      <image href={work} width="600" height="400" />
      <g pointerEvents="none">
        {[137, 571].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path
              d="M-5 310 -6 157Q0 149 6 157L4 310Z"
              fill="#986b42"
              stroke="#62452e"
              strokeWidth="2"
            />
            <path d="M-2 160 0 296" stroke="#c89d6d" strokeWidth="2" />
            <ellipse
              cy="188"
              rx="8"
              ry="7"
              fill="#d2a15d"
              stroke="#523d29"
              strokeWidth="2"
            />
          </g>
        ))}
      </g>
      <Line lo={137} hi={571} />
      {j.mode === 'rack' && (
        <g
          data-peg-support=""
          data-peg-grip="cloth"
          transform="translate(458 184)"
        >
          <path
            d="M0 6 Q7 9 10 7L5 -3Q4 -8 8 -8 Q12 -7 18 2L22 -8Q25 -12 29 -6 Q33 1 31 16L53 37 39 50 12 27Q-1 22 -5 12Q-8 7 0 6Z"
            fill="#e1ae76"
            stroke="#6b4e38"
            strokeWidth="2.4"
          />
          <path
            d="M31 28l16 -10 17 20-20 15Z"
            fill="#a14d50"
            stroke="#683336"
            strokeWidth="2"
          />
        </g>
      )}
      <Clothes j={j} selected={i} />
      <Section job={j} ix={i} />
      {!dragging && dest === 'tail' && j.mode === 'rack' && (
        <g pointerEvents="none">
          <path
            d={`M${tail(t, -1).x - 2} ${tail(t, -1).y} Q${tail(t, -1).x + 11} ${tail(t, -1).y + 1} ${tail({ ...t, angle: full }, -1).x} ${tail({ ...t, angle: full }, -1).y}`}
            fill="none"
            stroke="#3b4937"
            strokeWidth="6"
          />
          <path
            d={`M${tail(t, -1).x - 2} ${tail(t, -1).y} Q${tail(t, -1).x + 11} ${tail(t, -1).y + 1} ${tail({ ...t, angle: full }, -1).x} ${tail({ ...t, angle: full }, -1).y}`}
            fill="none"
            stroke="#ffe98b"
            strokeWidth="2.7"
            markerEnd="url(#brina-arr)"
          />
        </g>
      )}
      {!dragging && j.mode === 'rack' && (
        <g data-peg-cue={dest} fill="none" pointerEvents="none">
          <path d={d} stroke="#3b4937" strokeWidth="7" strokeLinecap="round" />
          <path
            d={d}
            stroke="#ffe98b"
            strokeWidth="3.1"
            strokeDasharray="5 3"
            markerEnd="url(#brina-arr)"
          />
        </g>
      )}
      <rect
        data-peg-cloth-area=""
        data-peg-grip="cloth"
        x={j.mode === 'fall' ? 285 : 305}
        y={j.mode === 'fall' ? 271 : rope + 4}
        width="142"
        height={j.mode === 'fall' ? 62 : 92}
        fill="transparent"
      />
      {j.mode === 'rack' && (
        <circle
          data-peg-grip="cloth"
          cx="482"
          cy="214"
          r={r}
          fill="transparent"
        />
      )}
      {spots.map((s) => (
        <svg
          key={s.idx + s.grip}
          x={s.q.x}
          y={s.q.y}
          overflow="visible"
          width="1"
          height="1"
        >
          <circle
            data-peg-grip={s.grip}
            data-index={s.idx}
            data-x={s.q.x}
            data-y={s.q.y}
            r={r}
            cx="0"
            cy="0"
            fill="transparent"
          />
        </svg>
      ))}
      <g aria-hidden="true" pointerEvents="none">
        {pins(j).map((x) => (
          <circle key={x} cx={x} cy={rope} r="2" fill="#fff3cd" />
        ))}
      </g>
    </svg>
  );
}
