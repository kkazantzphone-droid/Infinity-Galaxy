import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { pose, type Point } from './linkage';
import {
  fresh,
  lower,
  move,
  stars,
  inkNear,
  type Stroke,
  type Paper,
} from './paper';
import { armCopy } from './copy';
import art from './studio.webp';
import './arm.css';
function Ink({ strokes, copy }: { strokes: Stroke[]; copy: boolean }) {
  return (
    <g
      data-copy={copy}
      fill="none"
      stroke={copy ? '#30488e' : '#ac4f44'}
      strokeWidth={copy ? 0.42 : 0.25}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {strokes.map((s, i) => {
        const k = copy ? s.ratio : 1;
        const coords = s.points
          .map((p) => [p.x * k, p.y * k].join(','))
          .join(' ');
        const first = s.points[0];
        return (
          <g key={i}>
            <polyline points={coords} />
            {first && (
              <circle
                cx={first.x * k}
                cy={first.y * k}
                r=".18"
                fill="currentColor"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}
const directions = [
  [-1, 0, '◀'],
  [1, 0, '▶'],
  [0, -1, '▲'],
  [0, 1, '▼'],
] as const;
export function DrawingArm({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = armCopy(locale),
    [p, set] = useState(fresh),
    [saved, save] = useState<Stroke[][]>([]),
    [miss, say] = useState(false);
  const first = useRef<HTMLButtonElement>(null),
    again = useRef<HTMLButtonElement>(null),
    drag = useRef<{ id: number; base: Paper } | null>(null);
  const round = saved.length,
    done = round === 2,
    rig = pose(p.tip, p.ratio),
    goals = stars(round),
    ready =
      goals.every((s) => inkNear(p.strokes, s)) &&
      p.strokes.some((s) => s.points.length > 1);
  useLayoutEffect(() => {
    (done ? again : first).current?.focus({ preventScroll: true });
  }, [done, round]);
  function coords(e: PointerEvent<SVGSVGElement>): Point {
    const el = e.currentTarget,
      pt = el.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(el.getScreenCTM()?.inverse());
  }
  function keep() {
    if (!ready) {
      say(true);
      return;
    }
    save([...saved, p.strokes]);
    set(fresh());
    say(false);
  }
  const rod = (a: Point, b: Point) => (
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
  );
  return (
    <section
      onTouchEnd={(e) => {
        const b =
            e.target instanceof Element ? e.target.closest('button') : null,
          t = e.changedTouches[0];
        if (
          !b ||
          !t ||
          e.touches.length ||
          !b.contains(document.elementFromPoint(t.clientX, t.clientY))
        )
          return;
        e.preventDefault();
        b.click();
      }}
      className="linnea"
      data-drawing-arm=""
      data-stage={round}
      lang={locale}
    >
      <header>
        <img alt="" src={art} />
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-linnea-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {done ? (
        <div
          className="linnea-signs"
          style={{ backgroundImage: `url(${art})` }}
        >
          {saved.map((strokes, i) => (
            <svg key={i} viewBox="11 -15 25 27" aria-hidden="true">
              <path
                d="M13 -10.8 L23 -14 L34 -10.8"
                fill="none"
                stroke="#67472d"
                strokeWidth=".45"
              />
              <rect
                x="11.4"
                y="-11"
                width="24"
                height="22"
                rx="1"
                fill="#ffefca"
                stroke="#ae7443"
                strokeWidth=".65"
              />
              <circle cx="13" cy="-10.6" r=".4" fill="#725136" />
              <circle cx="34" cy="-10.6" r=".4" fill="#725136" />
              <Ink strokes={strokes} copy />
            </svg>
          ))}
        </div>
      ) : (
        <>
          <svg
            className="linnea-sheet"
            viewBox="-3 -12 40 36"
            data-down={p.down}
            data-strokes={p.strokes.length}
            aria-hidden="true"
            onPointerDown={(e) => {
              if (drag.current || e.button !== 0) return;
              const q = coords(e);
              if (q.x < 8 || q.x > 18 || Math.abs(q.y) > 6) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { id: e.pointerId, base: p };
              set(lower(move({ ...p, down: false }, q.x, q.y)));
              say(false);
            }}
            onPointerMove={(e) => {
              if (drag.current?.id !== e.pointerId) return;
              const q = coords(e);
              set((prev) => move(prev, q.x, q.y));
            }}
            onPointerUp={(e) => {
              if (drag.current?.id !== e.pointerId) return;
              const q = coords(e);
              set((prev) => ({ ...move(prev, q.x, q.y), down: false }));
              drag.current = null;
            }}
            onPointerCancel={(e) => {
              if (drag.current?.id === e.pointerId) {
                set(drag.current.base);
                drag.current = null;
              }
            }}
          >
            <rect
              x="8"
              y="-6"
              width="10"
              height="12"
              rx=".8"
              fill="#ffe2bc"
              stroke="#b5774e"
              strokeWidth=".2"
            />
            {goals.map((s, i) => (
              <text
                key={i}
                x={s.x}
                y={s.y + 0.6}
                textAnchor="middle"
                fontSize="1.7"
                fill={inkNear(p.strokes, s) ? '#177247' : '#af6d15'}
              >
                ★
              </text>
            ))}
            <Ink strokes={p.strokes} copy={false} />
            <Ink strokes={p.strokes} copy />
            {rig && (
              <g>
                <g
                  stroke="#967141"
                  opacity=".8"
                  strokeWidth=".64"
                  strokeLinecap="round"
                >
                  {rod({ x: 0, y: 0 }, rig.railPin)}
                  {rod(rig.elbow, rig.farJoint)}
                  {rod(rig.railPin, rig.nib)}
                  {rod(rig.farJoint, rig.nib)}
                </g>
                {[{ x: 0, y: 0 }, rig.elbow, rig.railPin, rig.farJoint].map(
                  (q, i) => (
                    <circle
                      key={i}
                      cx={q.x}
                      cy={q.y}
                      r=".49"
                      fill="#eaba59"
                      stroke="#715024"
                      strokeWidth=".2"
                    />
                  ),
                )}
                <circle cx={rig.nib.x} cy={rig.nib.y} r=".6" fill="#344b9c" />
                <circle
                  cx={p.tip.x}
                  cy={p.tip.y}
                  r=".72"
                  fill="#bb5448"
                  stroke="white"
                  strokeWidth=".2"
                />
              </g>
            )}
          </svg>
          <div className="linnea-controls">
            {directions.map(([dx, dy, icon], i) => (
              <button
                key={icon}
                data-step={i}
                aria-label={c.dirs[i]}
                onClick={() => {
                  set((prev) => move(prev, prev.tip.x + dx, prev.tip.y + dy));
                  say(false);
                }}
              >
                {icon}
              </button>
            ))}
            <button
              ref={first}
              data-nib=""
              aria-pressed={p.down}
              aria-label={c.nib}
              onClick={() => set(p.down ? { ...p, down: false } : lower(p))}
            >
              {p.down ? '✏️↓' : '✏️↑'}
            </button>
            <button
              data-size=""
              aria-label={c.size}
              onClick={() =>
                set({ ...p, ratio: p.ratio === 2 ? 1.5 : 2, down: false })
              }
            >
              {p.ratio === 2 ? '◦　◦' : '◦ ◦'}
            </button>
            <button
              data-undo=""
              aria-label={c.undo}
              onClick={() =>
                set({ ...p, down: false, strokes: p.strokes.slice(0, -1) })
              }
            >
              ↶
            </button>
            <button data-keep="" aria-label={c.keep} onClick={keep}>
              🖼️{ready ? ' ✓' : ''}
            </button>
          </div>
        </>
      )}
      <p role="status">{done ? c.end : miss ? c.miss : c.start}</p>
      {done && (
        <button
          ref={again}
          data-linnea-replay=""
          aria-label={c.again}
          onClick={() => {
            save([]);
            set(fresh());
            say(false);
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
