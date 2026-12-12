import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { ButtonHTMLAttributes, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  available,
  blend,
  corners,
  directions,
  dragFold,
  hinge,
  opening,
  panels,
  turnedTip,
  workFox,
} from './folding';
import type { Corner, Direction, FoxState, Ink, Point } from './folding';
import { foxCopy } from './copy';
import workshop from './workshop.webp';
import lanterns from './lanterns.webp';
import './paper-fox.css';

const points = (values: readonly Point[]) =>
  values.map((p) => p.join(',')).join(' ');
type Preview = { dir: Direction; amount: number };
const normalPose: Preview = { dir: 'out', amount: 0 };
const middle = (a: Point, b: Point) => blend(a, b, 0.5);

function inkTurn(a: Point, b: Point, amount: number) {
  // Orthographic projection of the paper turning in depth about its crease.
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (a[1] - b[1]) / length,
    ny = (b[0] - a[0]) / length;
  const shrink = Math.cos(amount * Math.PI) - 1;
  const xx = 1 + shrink * nx * nx,
    xy = shrink * nx * ny,
    yy = 1 + shrink * ny * ny;
  return `matrix(${xx} ${xy} ${xy} ${yy} ${a[0] - xx * a[0] - xy * a[1]} ${a[1] - xy * a[0] - yy * a[1]})`;
}

function Print({ ink }: { ink: Ink }) {
  return ink === 'dots' ? (
    <g fill="#fff1cd">
      <circle cx="7" cy="8" r="2.7" />
      <circle cx="18" cy="19" r="1.7" />
    </g>
  ) : (
    <g fill="#406e6b">
      <path d="M5 15Q4 5 15 4q0 10-10 11Z" />
      <path d="M14 23q-1-7 7-8 0 7-7 8Z" />
    </g>
  );
}
function Stamps({ id, ink }: { id: string; ink: Ink }) {
  return (
    <defs>
      <pattern
        id={id + '-ink'}
        width="25"
        height="24"
        patternUnits="userSpaceOnUse"
      >
        <Print ink={ink} />
      </pattern>
    </defs>
  );
}
function Flap({
  corner,
  pose,
  id,
}: {
  corner: Corner;
  pose: Preview;
  id: string;
}) {
  const { dir, amount } = pose,
    [a, b] = hinge(corner, dir),
    tip = turnedTip(corner, dir, amount);
  const back = amount > 0.5;
  const vertices = [a, b, tip],
    patch = points(vertices);
  const ca = blend(tip, a, 0.26),
    cb = blend(tip, b, 0.26),
    pa = blend(a, tip, 0.18),
    pb = blend(b, tip, 0.18);
  const centre = blend(middle(a, b), tip, 0.4);
  return (
    <g>
      <polygon
        data-fox-flap={corner}
        data-fox-face={back ? 'back' : 'front'}
        data-fox-angle={Math.round(amount * 1800) / 10}
        points={patch}
        fill={back ? '#f2d5a5' : '#c47a44'}
        stroke="#78543c"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      {back ? (
        <>
          {corner === 'nose' ? (
            <g>
              <polygon
                points={points([
                  blend(blend(a, b, 0.2), tip, 0.5),
                  blend(blend(a, b, 0.8), tip, 0.5),
                  blend(middle(a, b), tip, 0.31),
                ])}
                fill="#50423c"
              />
              <polyline
                points={points([
                  blend(blend(a, b, 0.33), tip, 0.21),
                  blend(middle(a, b), tip, 0.15),
                  blend(middle(a, b), tip, 0.33),
                  blend(middle(a, b), tip, 0.15),
                  blend(blend(a, b, 0.67), tip, 0.21),
                ])}
                fill="none"
                stroke="#75553e"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </g>
          ) : (
            <polygon
              points={points([ca, cb, blend(tip, middle(a, b), 0.76)])}
              fill="#bf8568"
            />
          )}
          <path
            d={`M${pa.join(',')}L${pb.join(',')}`}
            stroke="#b48b60"
            strokeWidth="1.3"
            strokeDasharray="3 3"
          />
        </>
      ) : (
        <polygon
          points={points([a, b, panels[corner].tip])}
          transform={inkTurn(a, b, amount)}
          fill={`url(#${id}-ink)`}
          opacity=".55"
        />
      )}
      {back && corner !== 'nose' && (
        <path
          d={`M${centre.join(',')}L${blend(centre, tip, 0.38).join(',')}`}
          stroke="#a36d53"
          strokeWidth="2"
        />
      )}
      <line
        data-fox-hinge={corner}
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke="#78583e"
        strokeWidth="1.5"
        strokeDasharray={amount === 0 ? '5 5' : undefined}
      />
    </g>
  );
}
function materialPose(
  state: FoxState,
  corner: Corner,
  preview: Preview | null,
): Preview {
  if (state.folded.includes(corner)) return { dir: 'out', amount: 1 };
  if (state.selected !== corner) return normalPose;
  if (preview) return preview;
  return state.pose === 'wrong' ? { dir: 'in', amount: 1 } : normalPose;
}
function Sheet({
  state,
  preview,
  id,
}: {
  state: FoxState;
  preview: Preview | null;
  id: string;
}) {
  const poses = corners.map((c) => materialPose(state, c, preview));
  return (
    <g data-fox-mask="" data-fox-ink={state.ink}>
      <Stamps id={id} ink={state.ink} />
      <polygon
        points="283,94 341,112 399,94 391,187 414,202 268,202 291,187"
        fill="#c47a44"
        stroke="#80573c"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {corners.map((corner, i) => {
        const pose = poses[i] ?? normalPose,
          panel = panels[corner],
          [a, b] = hinge(corner, pose.dir);
        const fixed = points([panel.base[0], panel.base[1], b, a]);
        return (
          <g key={corner}>
            <polygon
              points={fixed}
              fill="#c47a44"
              stroke="#a16b46"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <polygon points={fixed} fill={`url(#${id}-ink)`} opacity=".55" />
          </g>
        );
      })}
      <path
        data-fox-face-print={state.ink}
        d="M283 111q28-8 58 8 30-16 58-8l-9 27-25 8-24-11-24 11-25-8Z"
        fill={`url(#${id}-ink)`}
      />
      <path
        d="M271 203q34-18 66 21-13 8-29 12Zm141 0q-34-18-66 21 13 8 29 12Z"
        fill="#ead1a0"
      />
      <path
        d="M282 197q16 4 25 12m-28-5 18 9m103-16q-16 4-25 12m28-5-18 9"
        stroke="#7c604b"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <g fill="#453e37" stroke="#765338" strokeWidth="1.3">
        <ellipse cx="296" cy="166" rx="8" ry="10" />
        <ellipse cx="386" cy="166" rx="8" ry="10" />
      </g>
      <g fill="#fff4d3">
        <circle cx="299" cy="163" r="2.5" />
        <circle cx="383" cy="163" r="2.5" />
      </g>
      <path
        d="M303 151q-8-7-15-2m91 2q8-7 15-2"
        stroke="#795439"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      {corners.map((corner, i) => (
        <Flap
          key={corner}
          corner={corner}
          pose={poses[i] ?? normalPose}
          id={id}
        />
      ))}
    </g>
  );
}
function Ghosts({ corner }: { corner: Corner }) {
  return (
    <g fill="none" strokeLinecap="round" pointerEvents="none">
      {directions.map((dir) => {
        const [a, b] = hinge(corner, dir),
          goal = panels[corner][dir];
        return (
          <g key={dir}>
            <polygon
              points={points([a, b, goal])}
              stroke="#574435"
              strokeWidth="4.3"
              strokeDasharray="5 6"
              opacity=".8"
            />
            <polygon
              points={points([a, b, goal])}
              stroke={dir === 'out' ? '#fff1c5' : '#cae8df'}
              strokeWidth="2.3"
              strokeDasharray="5 6"
            />
            <line
              data-fox-crease={dir}
              x1={a[0]}
              y1={a[1]}
              x2={b[0]}
              y2={b[1]}
              stroke="#664834"
              strokeWidth="2.6"
              strokeDasharray="6 5"
            />
            <g
              data-fox-destination={dir}
              transform={`translate(${goal.join(',')})`}
            >
              <circle
                r="9"
                stroke="#684e39"
                fill={dir === 'out' ? '#ffe5a7' : '#cde8de'}
                strokeWidth="2.2"
              />
              <path
                d={dir === 'out' ? 'm-4 2 4-5 4 5' : 'm-4-1 4 4 4-4'}
                stroke="#5d4c37"
                strokeWidth="2"
              />
            </g>
          </g>
        );
      })}
    </g>
  );
}
function Tool({
  name,
}: {
  name: 'home' | 'out' | 'in' | 'undo' | 'raise' | 'replay' | 'dots' | 'leaves';
}) {
  return (
    <svg
      viewBox="0 0 40 34"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {name === 'home' && (
        <>
          <path
            d="m3 8 11-5 12 5 11-5v21l-11 5-12-5-11 5Z"
            fill="#f3ddb0"
            stroke="#514333"
            strokeWidth="2"
          />
          <path d="M14 4v19m12-14v19" stroke="#b48b60" strokeWidth="1.6" />
          <path
            d="m7 19 5-6 8 3 11-5"
            stroke="#497b61"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
        </>
      )}
      {(name === 'dots' || name === 'leaves') && (
        <>
          <path
            d="M6 4h27v26H6Z"
            fill="#b77344"
            stroke="#654b35"
            strokeWidth="1.6"
          />
          <g transform="translate(7 5)" stroke="none">
            <Print ink={name} />
          </g>
        </>
      )}
      {(name === 'out' || name === 'in') && (
        <>
          <path
            d={name === 'out' ? 'm5 23 10-17 8 20Z' : 'm4 10 20 3-10 14Z'}
            fill={name === 'out' ? '#ffe1a1' : '#c0d8c6'}
            stroke="#68503b"
            strokeWidth="1.7"
          />
          <path
            d={
              name === 'out'
                ? 'M24 26q9-5 7-18m-5 5 5-7 5 6'
                : 'M9 29q18 5 22-13m-7 2 9-4 1 9'
            }
          />
        </>
      )}
      {name === 'undo' && <path d="M7 16h15q12 0 9 10m-15-18-9 8 9 8" />}
      {name === 'raise' && (
        <>
          <path
            d="m5 5 11 7h8L35 5l-3 15-12 8L8 20Z"
            fill="#d09456"
            stroke="#674b35"
            strokeWidth="1.8"
          />
          <path d="m13 17 2 1m10 0 2-1m-9 6h4m-2 5v4" />
        </>
      )}
      {name === 'replay' && (
        <path d="M32 12C24-1 7 4 8 18s19 18 25 5m0-19v9H23" />
      )}
    </svg>
  );
}
function Press({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  press: (from: HTMLButtonElement | null) => void;
}) {
  const touch = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        touch.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        touch.current = null;
      }}
      onTouchEnd={(e) => {
        const finger = Array.from(e.changedTouches).find(
          (p) => p.identifier === touch.current,
        );
        touch.current = null;
        // Consume this tap before replacing Raise with Replay under the same finger.
        e.preventDefault();
        if (!finger || e.touches.length) return;
        if (
          e.currentTarget.contains(
            document.elementFromPoint(finger.clientX, finger.clientY),
          )
        )
          press(null);
      }}
      onClick={(e) => press(e.detail === 0 ? e.currentTarget : null)}
    />
  );
}
export function PaperFox({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(workFox, opening),
    [preview, setPreview] = useState<Preview | null>(null);
  const id = useId(),
    copy = foxCopy(locale),
    scene = useRef<HTMLDivElement>(null),
    root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const drag = useRef<{
    pointer: number;
    corner: Corner;
    start: Point;
    moved: boolean;
  } | null>(null);
  const startAmount = useRef(0),
    focusFrom = useRef<HTMLElement | null>(null);
  const folding = state.pose === 'folding',
    parade = state.pose === 'parade',
    selected = state.selected;
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [parade]);
  useLayoutEffect(() => {
    const from = focusFrom.current;
    if (!from || folding) return;
    focusFrom.current = null;
    if (from.isConnected && document.activeElement !== from) return;
    const next =
      state.pose === 'selected'
        ? '[data-fox-action="out"]'
        : state.pose === 'wrong'
          ? '[data-fox-action="undo"]'
          : state.pose === 'ready'
            ? '[data-fox-action="raise"]'
            : '[data-fox-corner]';
    root.current?.querySelector<HTMLButtonElement>(next)?.focus();
  }, [state, folding]);
  useEffect(() => {
    if (!folding) return;
    const end = state.undoing ? 0 : 1,
      begin = startAmount.current,
      dir = state.direction;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      scene.current?.closest('[data-motion="off"]');
    let frame = 0,
      timer = 0;
    const settle = () => {
      setPreview(null);
      act({ type: 'settle' });
    };
    if (reduced) {
      timer = window.setTimeout(settle, 150);
    } else {
      const start = performance.now(),
        duration = 150 + Math.abs(end - begin) * 330;
      function turn(now: number) {
        const t = Math.max(0, Math.min(1, (now - start) / duration)),
          ease = t * t * (3 - 2 * t);
        if (t === 1) {
          settle();
          return;
        }
        setPreview({ dir, amount: begin + (end - begin) * ease });
        frame = requestAnimationFrame(turn);
      }
      frame = requestAnimationFrame(turn);
    }
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [folding, state.direction, state.undoing]);
  function fold(dir: Direction, from: HTMLElement | null, amount = 0) {
    if (state.pose !== 'selected') return;
    focusFrom.current = from;
    startAmount.current = amount;
    setPreview({ dir, amount });
    act({ type: 'fold', direction: dir });
  }
  function position(e: PointerEvent<HTMLDivElement>): Point {
    const b = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - b.left) * 600) / b.width,
      ((e.clientY - b.top) * 400) / b.height,
    ];
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      !(state.pose === 'choose' || state.pose === 'selected')
    )
      return;
    const p = position(e),
      button = (e.target as Element).closest<HTMLElement>('[data-fox-corner]');
    if (!button && selected) {
      const landing = directions
        .map((dir) => ({
          dir,
          distance: Math.hypot(
            p[0] - panels[selected][dir][0],
            p[1] - panels[selected][dir][1],
          ),
        }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (landing && landing.distance <= 37) {
        fold(landing.dir, null);
        return;
      }
    }
    const corner = button?.dataset.foxCorner as Corner | undefined;
    if (!corner || !available(state, corner)) return;
    focusFrom.current = null;
    act({ type: 'select', corner });
    setPreview(null);
    drag.current = { pointer: e.pointerId, corner, start: p, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const live = drag.current;
    if (!live || live.pointer !== e.pointerId) return;
    const p = position(e);
    if (
      !live.moved &&
      Math.hypot(p[0] - live.start[0], p[1] - live.start[1]) < 7
    )
      return;
    live.moved = true;
    setPreview(dragFold(live.corner, p));
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const live = drag.current;
    if (!live || live.pointer !== e.pointerId) return;
    drag.current = null;
    if (!live.moved) return;
    const result = dragFold(live.corner, position(e));
    if (result.lands) fold(result.dir, null, result.amount);
    else setPreview(null);
  }
  function cancel() {
    if (drag.current) {
      drag.current = null;
      setPreview(null);
    }
  }
  const canSelect = state.pose === 'choose' || state.pose === 'selected';
  const message = parade
    ? copy.parade
    : state.pose === 'ready'
      ? copy.ready
      : state.pose === 'wrong'
        ? copy.wrong
        : folding
          ? state.undoing
            ? copy.back
            : copy.moving
          : state.pose === 'selected'
            ? copy.selected
            : state.folded.length === 2
              ? copy.bottom
              : state.folded.length === 1
                ? copy.next
                : copy.choose;
  return (
    <section
      ref={root}
      className="paper-fox"
      data-paper-fox=""
      data-fox-phase={state.pose}
      data-fox-selected={selected ?? ''}
      data-fox-pattern={state.ink}
      data-fox-ears={state.folded.filter((c) => c !== 'nose').length}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="fox-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {parade ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          data-fox-action="home"
          className="fox-home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Tool name="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div
        ref={scene}
        className="fox-picture"
        data-fox-scene=""
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <img
          data-fox-art=""
          src={parade ? lanterns : workshop}
          alt={parade ? copy.parade : ''}
          draggable={false}
        />
        <svg
          data-fox-track=""
          aria-hidden="true"
          className="fox-overlay"
          viewBox="0 0 600 400"
        >
          <g
            transform={
              parade
                ? 'translate(316 192.5) scale(.73) translate(-341 -262)'
                : undefined
            }
          >
            <Sheet state={state} preview={preview} id={id} />
          </g>
          {selected && state.pose === 'selected' && (
            <Ghosts corner={selected} />
          )}
        </svg>
        {canSelect &&
          corners
            .filter((c) => available(state, c))
            .map((c, index) => (
              <button
                type="button"
                key={c}
                className="fox-corner"
                data-fox-corner={c}
                data-fox-cue={state.pose === 'choose' && index === 0}
                aria-label={copy[c]}
                aria-pressed={selected === c}
                style={{
                  left: panels[c].tip[0] / 6 + '%',
                  top: panels[c].tip[1] / 4 + '%',
                }}
                onClick={(e) => {
                  if (e.detail === 0) {
                    focusFrom.current = e.currentTarget;
                    setPreview(null);
                    act({ type: 'select', corner: c });
                  }
                }}
              >
                <span />
              </button>
            ))}
      </div>
      <div className="fox-controls">
        {state.pose === 'choose' && state.folded.length === 0 && (
          <div className="fox-papers" role="group" aria-label={copy.ink}>
            {(['dots', 'leaves'] as const).map((ink) => (
              <Press
                key={ink}
                data-fox-paper={ink}
                aria-label={copy[ink]}
                aria-pressed={state.ink === ink}
                press={() => act({ type: 'ink', ink })}
              >
                <Tool name={ink} />
              </Press>
            ))}
          </div>
        )}
        {state.pose === 'selected' &&
          directions.map((dir) => (
            <Press
              key={dir}
              data-fox-action={dir}
              aria-label={
                selected === 'nose'
                  ? dir === 'out'
                    ? copy.snout
                    : copy.side
                  : copy[dir]
              }
              press={(from) => fold(dir, from)}
            >
              <Tool name={dir} />
              <span>
                {selected === 'nose'
                  ? dir === 'out'
                    ? copy.snout
                    : copy.side
                  : copy[dir]}
              </span>
            </Press>
          ))}
        {state.pose === 'wrong' && (
          <Press
            data-fox-action="undo"
            data-fox-cue="true"
            press={(from) => {
              focusFrom.current = from;
              startAmount.current = 1;
              setPreview({ dir: 'in', amount: 1 });
              act({ type: 'undo' });
            }}
          >
            <Tool name="undo" />
            {copy.undo}
          </Press>
        )}
        {state.pose === 'ready' && (
          <Press
            data-fox-action="raise"
            data-fox-cue="true"
            press={() => act({ type: 'raise' })}
          >
            <Tool name="raise" />
            {copy.raise}
          </Press>
        )}
        {parade && (
          <Press data-fox-action="replay" press={() => act({ type: 'replay' })}>
            <Tool name="replay" />
            {copy.replay}
          </Press>
        )}
      </div>
      <p className="fox-status" role="status" aria-atomic="true">
        {message}
      </p>
    </section>
  );
}
