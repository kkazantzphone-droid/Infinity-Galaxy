import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  bake,
  bench,
  centre,
  contact,
  golden,
  opening,
  prep,
  shapes,
  slots,
  sockets,
} from './bake';
import type {
  Action as KitchenAction,
  Biscuit,
  Point,
  Shape,
  Slot,
} from './bake';
import { BiscuitArt, Crumbs } from './Biscuits';
import { outline } from './bake';
import { bakeryCopy } from './copy';
import oven from './oven.webp';
import display from './window.webp';
import './moon-bakery.css';

const plates: readonly [Point, Point, Point] = [
  { x: 213, y: 260 },
  { x: 353, y: 260 },
  { x: 492, y: 260 },
];
function Button({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  press: (from: HTMLButtonElement | null) => void;
}) {
  const finger = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        finger.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        finger.current = null;
      }}
      onTouchEnd={(e) => {
        const t = Array.from(e.changedTouches).find(
          (p) => p.identifier === finger.current,
        );
        finger.current = null;
        e.preventDefault();
        if (
          t &&
          !e.touches.length &&
          e.currentTarget.contains(
            document.elementFromPoint(t.clientX, t.clientY),
          )
        )
          press(null);
      }}
      onClick={(e) => press(e.detail === 0 ? e.currentTarget : null)}
    />
  );
}
type Kind =
  'home' | 'turn' | 'tick' | 'lift' | 'crumb' | 'open' | 'replay' | Shape;
function Icon({ kind }: { kind: Kind }) {
  return (
    <svg
      viewBox="-16 -16 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {kind === 'moon' || kind === 'star' || kind === 'comet' ? (
        <path
          d={outline[kind]}
          transform="scale(.47)"
          fill="#edc58b"
          stroke="#986c42"
          strokeWidth="3.3"
        />
      ) : kind === 'home' ? (
        <path d="m-13 -8 8 -3 10 4 8 -4v22l-8 3-10 -4-8 3Zm8 -3v21M5 -7v21" />
      ) : kind === 'turn' || kind === 'replay' ? (
        <path d="M-11 0a11 11 0 1 1 2 9M-12 -7v8h8" />
      ) : kind === 'tick' ? (
        <path
          d="M-2 -15q4 8 0 11q5 -1 7 -8q1 7 6 13q5 14 -9 14q-15 0 -12 -11q0 -5 5 -9q-1 6 2 6q3 -3 1 -16Z"
          fill="#eead61"
          stroke="#915737"
        />
      ) : kind === 'lift' ? (
        <path
          d="M-6 10q-8 -8 -7 -12q1 -5 5 -1l3 3v-10q0 -6 6 -4q9 -2 9 8v10l-5 9 -10 -3Z"
          fill="#bfd0bf"
          stroke="#60756a"
        />
      ) : kind === 'crumb' ? (
        <g fill="#e1ae65" stroke="#916441" strokeWidth="2">
          <path d={outline.star} transform="translate(-4 2) scale(.38)" />
          <path d={outline.star} transform="translate(9 -6) scale(.2)" />
        </g>
      ) : (
        <>
          <path d="M-12 11v-23h24v23M0 -12v23M-12 -1h24M-15 12h30" />
          <path
            d="m6 2 1 -3 2 3 3 0-2 2 1 3-3 -1-2 1 0 -3-2 -2Z"
            fill="#f3c772"
            stroke="none"
          />
        </>
      )}
    </svg>
  );
}
function Spot({
  i,
  positioning,
  angle,
}: {
  i: Slot;
  positioning: boolean;
  angle: number;
}) {
  const a = (angle * Math.PI) / 180;
  return (
    <svg viewBox="-18 -14 36 28" aria-hidden="true">
      {positioning ? (
        <>
          <path d="M-16 7h32" stroke="#e0b778" strokeWidth="2" />
          {slots.map((j) => (
            <ellipse
              key={j}
              cx={(j - 1) * 11}
              cy="1"
              rx="4.4"
              ry="3.4"
              stroke="#ead1a0"
              fill={i === j ? '#edc56e' : 'none'}
              strokeWidth={i === j ? 2 : 1.2}
            />
          ))}
        </>
      ) : (
        <>
          <ellipse
            rx="15.5"
            ry="10.6"
            fill="#777973"
            stroke="#e4d8b8"
            strokeWidth="1.7"
          />
          {sockets.map((v, j) => (
            <circle
              key={j}
              cx={(v.x * Math.cos(a) - v.y * Math.sin(a)) * 0.18}
              cy={(v.x * Math.sin(a) + v.y * Math.cos(a)) * 0.14}
              r={i === j ? 3.5 : 1.6}
              fill={i === j ? '#ffde81' : '#c3c4b8'}
            />
          ))}
        </>
      )}
    </svg>
  );
}
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observe(callback: () => void) {
  const m = window.matchMedia('(prefers-reduced-motion: reduce)'),
    f = document.querySelector('.infinity-galaxy[data-motion]'),
    o = new MutationObserver(callback);
  m.addEventListener('change', callback);
  if (f) o.observe(f, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    m.removeEventListener('change', callback);
    o.disconnect();
  };
}
export function MoonBakery({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [s, act] = useReducer(bake, opening),
    [turn, setTurn] = useState<{ from: number; angle: number } | null>(null),
    [rim, setRim] = useState<number | null>(null),
    [held, setHeld] = useState<{ shape: Shape; p: Point } | null>(null);
  const root = useRef<HTMLElement>(null),
    scene = useRef<SVGSVGElement>(null),
    head = useRef<HTMLHeadingElement>(null),
    focus = useRef<string | null>(null);
  const draft = useRef<{
    id: number;
    start: Point;
    shape: Shape | null;
    socket: Slot | null;
    handle: boolean;
  } | null>(null);
  const continuation = useRef<{ from: number; to: number } | null>(null);
  const id = useId(),
    c = bakeryCopy(locale),
    animate = useSyncExternalStore(observe, allowMotion, () => false),
    phase = s.phase,
    turning = phase === 'turning',
    arrange = phase === 'arrange',
    finished = phase === 'window',
    active = s.pieces[s.selected],
    baking = !arrange && !finished;
  const angle =
      turning && turn?.from === s.angle ? turn.angle : (rim ?? s.angle),
    pieces = shapes.map((k) => s.pieces[k]),
    warming = pieces.some((q) => q.status === 'tray'),
    filled = pieces.every((q) => q.plate !== null);
  useLayoutEffect(() => {
    head.current?.focus();
  }, []);
  useLayoutEffect(() => {
    if (turning || !focus.current) return;
    const job = focus.current;
    focus.current = null;
    const target =
      job === 'auto'
        ? arrange
          ? filled
            ? '[data-bake-action="open"]'
            : 'button[data-bake-place]'
          : active.status === 'burnt'
            ? '[data-bake-action="crumb"]'
            : golden(active)
              ? '[data-bake-action="lift"]'
              : active.status === 'raw'
                ? 'button[data-bake-slot]:enabled'
                : '[data-bake-action="tick"]'
        : job;
    root.current?.querySelector<HTMLElement>(target)?.focus();
  }, [s, turning, arrange, filled, active]);
  useEffect(() => {
    if (!turning) return;
    const spin = continuation.current ?? { from: s.angle, to: s.angle + 180 },
      settle = () => {
        setTurn(null);
        continuation.current = null;
        act({ type: 'settle' });
      };
    if (!animate) {
      const timeout = window.setTimeout(settle, 150);
      return () => window.clearTimeout(timeout);
    }
    let raf = 0;
    const at = performance.now();
    function frame(now: number) {
      const t = Math.min(
        1,
        Math.max(0, now - at) /
          Math.max(150, (610 * Math.abs(spin.to - spin.from)) / 180),
      );
      setTurn({
        from: s.angle,
        angle: spin.from + (spin.to - spin.from) * t * t * (3 - 2 * t),
      });
      if (t === 1) settle();
      else raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [turning, s.angle, animate]);
  function perform(
    a: KitchenAction,
    from: HTMLButtonElement | null,
    target = 'auto',
  ) {
    focus.current = from ? target : null;
    act(a);
  }
  function position(b: Biscuit): Point {
    if (held?.shape === b.shape) return held.p;
    if (b.slot !== null) return contact(b.slot, angle);
    if (b.plate !== null) return (finished ? plates : prep)[b.plate];
    return bench[b.shape];
  }
  const ovenPress = {
    turn: (from: HTMLButtonElement | null) => perform({ type: 'turn' }, from),
    tick: (from: HTMLButtonElement | null) => perform({ type: 'tick' }, from),
    lift: (from: HTMLButtonElement | null) => perform({ type: 'lift' }, from),
    crumb: (from: HTMLButtonElement | null) => perform({ type: 'crumb' }, from),
  };
  function where(e: PointerEvent<HTMLButtonElement>) {
    const matrix = scene.current?.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function dropAt(p: Point) {
    const list = arrange ? prep : slots.map((i) => contact(i, angle));
    let best: Slot | null = null,
      min = 48;
    for (const i of slots) {
      const q = list[i];
      if (q) {
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < min) {
          min = d;
          best = i;
        }
      }
    }
    return best;
  }
  function begin(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || turning || finished) return;
    const p = where(e);
    if (!p) return;
    const at = pieces
        .map((b) => ({ b, p: position(b) }))
        .sort(
          (a, d) =>
            Math.hypot(p.x - a.p.x, p.y - a.p.y) -
            Math.hypot(p.x - d.p.x, p.y - d.p.y),
        )[0],
      socket = dropAt(p),
      closest = at ? Math.hypot(p.x - at.p.x, p.y - at.p.y) : Infinity;
    const socketP =
        socket === null
          ? null
          : arrange
            ? prep[socket]
            : contact(socket, angle),
      socketDistance = socketP
        ? Math.hypot(p.x - socketP.x, p.y - socketP.y)
        : Infinity;
    const target =
      closest <= Math.max(33, 22 / (scene.current?.getScreenCTM()?.a || 1)) &&
      closest <= socketDistance + 0.5
        ? at?.b.shape
        : null;
    const side = Math.hypot(p.x - centre.x, (p.y - centre.y) / 0.72),
      handle =
        baking && side >= 92 && side <= 140 && !target && socket === null;
    if (!target && socket === null && !handle) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    draft.current = {
      id: e.pointerId,
      start: p,
      shape: target ?? null,
      socket,
      handle,
    };
  }
  function drag(e: PointerEvent<HTMLButtonElement>, release = false) {
    const d = draft.current,
      p = where(e);
    if (!d || d.id !== e.pointerId || !p) return;
    const moved = Math.hypot(p.x - d.start.x, p.y - d.start.y) > 6;
    if (d.handle) {
      const bearing = (q: Point) =>
          (Math.atan2((q.y - centre.y) / 0.72, q.x - centre.x) * 180) / Math.PI,
        delta = ((bearing(p) - bearing(d.start) + 540) % 360) - 180;
      if (!release) {
        if (moved) setRim(s.angle + delta);
        return;
      }
      draft.current = null;
      setRim(null);
      if (Math.abs(delta) > 23) {
        continuation.current = {
          from: s.angle + delta,
          to: s.angle + Math.sign(delta) * 180,
        };
        setTurn({ from: s.angle, angle: s.angle + delta });
        perform({ type: 'turn' }, null);
      }
      return;
    }
    if (!release) {
      if (moved && d.shape && (arrange || s.pieces[d.shape].status === 'raw'))
        setHeld({ shape: d.shape, p });
      return;
    }
    draft.current = null;
    setHeld(null);
    const target = dropAt(p);
    if (d.shape) {
      if (
        moved &&
        target !== null &&
        (arrange || s.pieces[d.shape].status === 'raw')
      )
        perform(
          { type: arrange ? 'arrange' : 'place', slot: target, shape: d.shape },
          null,
        );
      else if (!moved) perform({ type: 'choose', shape: d.shape }, null);
    } else if (target !== null && d.socket === target)
      perform({ type: arrange ? 'arrange' : 'place', slot: target }, null);
  }
  function keyboard(e: KeyboardEvent<HTMLButtonElement>) {
    if (!baking || turning) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      perform({ type: 'turn' }, e.currentTarget, '[data-bake-control]');
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      perform({ type: 'tick' }, e.currentTarget, '[data-bake-control]');
    }
  }
  const note = finished
    ? c.window
    : s.note === 'turn'
      ? c.turnNote
      : s.note === 'crumb'
        ? c.crumbNote
        : c[s.note];
  const cue = finished
    ? ''
    : arrange
      ? filled
        ? 'open'
        : 'arrange'
      : active.status === 'burnt'
        ? 'crumb'
        : golden(active)
          ? 'lift'
          : s.note === 'warm' && Math.abs(active.left - active.right) > 0.5
            ? 'turn'
            : active.status === 'tray'
              ? 'tick'
              : '';
  return (
    <section
      className="moon-bakery"
      data-moon-bakery=""
      data-bake-phase={phase}
      data-bake-selected={s.selected}
      data-bake-angle={angle}
      data-bake-crumbs={s.crumbs.length}
      data-bake-ticks={s.ticks}
      data-bake-feedback={s.note}
      ref={root}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="bake-head">
        <h2 id={id} ref={head} tabIndex={-1}>
          {finished ? c.ending : c.title}
        </h2>
        <Button
          className="bake-home"
          data-bake-action="home"
          press={onHome}
          aria-label={c.home}
        >
          <Icon kind="home" />
          <span>{c.home}</span>
        </Button>
      </header>
      <div className="bake-picture">
        <img
          data-bake-art=""
          src={finished ? display : oven}
          alt=""
          draggable={false}
        />
        <svg
          data-bake-scene=""
          ref={scene}
          viewBox="0 0 600 400"
          className="bake-overlay"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id + '-iron'}>
              <stop stopColor="#747d79" />
              <stop offset=".58" stopColor="#90918a" />
              <stop offset="1" stopColor="#bd8b63" />
            </linearGradient>
          </defs>
          {baking && (
            <>
              <ellipse
                cx={centre.x}
                cy={centre.y + 5}
                rx="120"
                ry="87"
                fill="#534d47"
                stroke="#514438"
                strokeWidth="3"
              />
              <ellipse
                cx={centre.x}
                cy={centre.y}
                rx="118"
                ry="85"
                fill={`url(#${id}-iron)`}
                stroke="#d8ba91"
                strokeWidth="3.2"
              />
              <g
                data-bake-tray=""
                transform={`translate(${centre.x} ${centre.y}) scale(1 .72) rotate(${angle})`}
              >
                <circle
                  r="109"
                  fill="none"
                  stroke="#ddd1b1"
                  strokeOpacity=".67"
                  strokeWidth="2"
                />
                <circle
                  r="104"
                  fill="none"
                  stroke="#626e68"
                  strokeOpacity=".47"
                  strokeWidth="1.2"
                />
                <g data-bake-handle="" transform="translate(114 0)">
                  <path
                    d="M-3 -7h13q5 7 0 14H-3Z"
                    fill="#c59859"
                    stroke="#775e41"
                    strokeWidth="2"
                  />
                  <circle cx="7" r="2" fill="#795d3f" />
                </g>
                {slots.map((i) => (
                  <circle
                    key={i}
                    data-bake-socket={i}
                    cx={sockets[i].x}
                    cy={sockets[i].y}
                    r="28.4"
                    fill="#b9b3a0"
                    fillOpacity=".53"
                    stroke="#e1d3ac"
                    strokeWidth="1.9"
                    strokeDasharray="4.1 4.1"
                  />
                ))}
              </g>
            </>
          )}
          {arrange && (
            <g>
              <rect
                x="167"
                y="143"
                width="397"
                height="99"
                rx="16"
                fill="#aa8056"
                stroke="#71583f"
                strokeWidth="3"
              />
              <path
                d="M179 223q177 8 371 -1M182 153q176 -6 367 0"
                fill="none"
                stroke="#c19564"
                strokeWidth="3"
              />
              {prep.map((p, i) => (
                <g
                  key={i}
                  data-bake-dish={i}
                  transform={`translate(${p.x} ${p.y})`}
                >
                  <ellipse
                    rx="47"
                    ry="34"
                    fill="#ddd9bf"
                    stroke="#7d9183"
                    strokeWidth="3"
                  />
                  <ellipse
                    rx="38"
                    ry="26"
                    fill="#ede3c9"
                    stroke="#aab4a1"
                    strokeWidth="1.7"
                  />
                </g>
              ))}
            </g>
          )}
          {!finished && s.crumbs.length > 0 && (
            <path
              d="M133 347q22 9 46 0l-8 13q-16 5 -30 -1Z"
              fill="#7e9e9c"
              stroke="#556f6f"
              strokeWidth="2"
            />
          )}
          {s === opening && (
            <g data-bake-cue="place">
              <path
                d="M251 323Q292 292 355 240m-15 4 15 -4 -6 15"
                stroke="#77533a"
                strokeWidth="5.6"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M251 323Q292 292 355 240"
                stroke="#ffe096"
                strokeWidth="3"
                strokeDasharray="4 5"
                fill="none"
              />
              <path
                d="m340 244 15 -4 -6 15"
                stroke="#ffe096"
                strokeWidth="3"
                fill="none"
              />
            </g>
          )}
          {pieces.map((b) => (
            <BiscuitArt
              key={b.shape}
              b={b}
              p={position(b)}
              rotation={b.slot !== null ? angle : b.bakedAngle}
              depth={b.slot !== null ? 0.72 : finished ? 0.79 : 0.86}
              scale={finished ? 1.26 : 1}
              selected={
                !finished && !turning && b.shape === s.selected && s !== opening
              }
            />
          ))}
          <Crumbs crumbs={s.crumbs} window={finished} />
        </svg>
        {!finished && (
          <button
            type="button"
            className="bake-control"
            data-bake-control=""
            aria-label={c.control}
            onKeyDown={keyboard}
            onPointerDown={begin}
            onPointerMove={(e) => drag(e)}
            onPointerUp={(e) => drag(e, true)}
            onPointerCancel={() => {
              draft.current = null;
              setHeld(null);
              setRim(null);
            }}
            onLostPointerCapture={() => {
              draft.current = null;
              setHeld(null);
              setRim(null);
            }}
          />
        )}
      </div>
      {!finished && (
        <div className="bake-selectors">
          <div className="bake-shapes">
            {shapes.map((k) => (
              <Button
                key={k}
                data-bake-shape={k}
                aria-pressed={s.selected === k}
                disabled={turning}
                press={(from) => perform({ type: 'choose', shape: k }, from)}
              >
                <Icon kind={k} />
                <span>{c[k]}</span>
              </Button>
            ))}
          </div>
          <div className="bake-spots">
            {slots.map((i) => (
              <Button
                key={i}
                data-bake-slot={arrange ? undefined : i}
                data-bake-place={arrange ? i : undefined}
                disabled={
                  turning ||
                  (!arrange &&
                    (active.status !== 'raw' ||
                      pieces.some((p) => p.slot === i)))
                }
                aria-label={(arrange ? c.plate : c.slot) + ' ' + (i + 1)}
                press={(from) =>
                  perform(
                    { type: arrange ? 'arrange' : 'place', slot: i },
                    from,
                  )
                }
              >
                <Spot i={i} angle={s.angle} positioning={arrange} />
              </Button>
            ))}
          </div>
        </div>
      )}
      <div className="bake-note">
        {!finished &&
          [c.scorched, c.warm, c.crumbNote, c.display, c.start].map((v) => (
            <span key={v} aria-hidden="true">
              {v}
            </span>
          ))}
        <p aria-live="polite">{note}</p>
      </div>
      <div className="bake-actions">
        {baking &&
          (['turn', 'tick', 'lift', 'crumb'] as const).map((k) => (
            <Button
              key={k}
              data-bake-action={k}
              data-bake-cue={cue === k}
              disabled={
                turning ||
                (k === 'tick' && !warming) ||
                (k === 'lift' && active.status !== 'tray') ||
                (k === 'crumb' && active.status !== 'burnt')
              }
              press={ovenPress[k]}
            >
              <Icon kind={k} />
              <span>{c[k]}</span>
            </Button>
          ))}
        {arrange && (
          <Button
            data-bake-action="open"
            disabled={!filled}
            data-bake-cue={filled}
            press={(from) => perform({ type: 'open' }, from, 'h2')}
          >
            <Icon kind="open" />
            {c.open}
          </Button>
        )}
        {finished && (
          <Button
            data-bake-action="replay"
            press={(from) => perform({ type: 'replay' }, from, 'h2')}
          >
            <Icon kind="replay" />
            {c.replay}
          </Button>
        )}
      </div>
    </section>
  );
}
