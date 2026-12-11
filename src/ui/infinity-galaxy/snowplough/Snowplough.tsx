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
  along,
  bank,
  fork,
  nextRoad,
  normal,
  opening,
  plough,
  roadTo,
  snowFront,
  start,
} from './snow';
import type { Point, Route, Side, Stretch } from './snow';
import { snowCopy } from './copy';
import village from './village.webp';
import parade from './parade.webp';
import './snowplough.css';

const clinic = roadTo('clinic'),
  library = roadTo('library');
const scenery = [...clinic, ...library.slice(2)];
const translate = (p: Point) => `translate(${p.x} ${p.y})`;
const heading = (r: Stretch) =>
  (Math.atan2(r.to.x - r.from.x, r.from.y - r.to.y) * 180) / Math.PI;
const point = (p: Point) => `${p.x},${p.y}`;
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
function Parcel({ route }: { route: Route }) {
  return route === 'clinic' ? (
    <g stroke="#48584a" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M-5 -7v-4h10v4" fill="none" />
      <rect x="-12" y="-7" width="24" height="17" rx="4" fill="#e1b46c" />
      <path
        d="M0 5C-11 -1 -4 -6 0 -2C5 -6 10 -1 0 5"
        fill="#ac554c"
        stroke="none"
      />
    </g>
  ) : (
    <g stroke="#4b5255" strokeWidth="1.7" strokeLinejoin="round">
      <path d="M-13 3 6 -1 13 3 -5 9 -13 7Z" fill="#daa055" />
      <path d="M-13 -2 5 -7 12 -3 -6 3 -13 1Z" fill="#6ba6a8" />
      <path d="M-13 -6 4 -11 11 -7 -6 -2 -13 -3Z" fill="#bc6659" />
      <path d="m-5 -3 13 -4m-13 9 14 -5" fill="none" stroke="#f8eaca" />
    </g>
  );
}
function Blade({ side }: { side: Side }) {
  return (
    <g transform={`rotate(${side === 'left' ? -24 : 24} 0 -22)`}>
      <path
        data-snow-blade={side}
        d="M-23 -26Q0 -32 23 -26L21 -17Q0 -23 -21 -17Z"
        fill="#edb957"
        stroke="#514b43"
        strokeWidth="2.5"
      />
      <path
        d="M-19 -25Q1 -29 20 -24"
        stroke="#ffdf91"
        strokeWidth="2"
        fill="none"
      />
    </g>
  );
}
function Vehicle({
  position,
  angle,
  side,
}: {
  position: Point;
  angle: number;
  side: Side;
}) {
  return (
    <g data-snow-plough="" transform={translate(position)}>
      <g transform={`rotate(${angle})`}>
        <ellipse cy="3" rx="21" ry="25" fill="#688692" opacity=".32" />
        {[-15, 15].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="-4" y="-14" width="8" height="34" rx="3" fill="#414b4a" />
            {[-10, -4, 2, 8, 14].map((y) => (
              <path key={y} d={`M-3 ${y}h6`} stroke="#9caaa3" strokeWidth="2" />
            ))}
          </g>
        ))}
        <rect
          x="-12"
          y="-18"
          width="24"
          height="37"
          rx="7"
          fill="#ae5440"
          stroke="#574836"
          strokeWidth="2"
        />
        <path d="M-10 -8 -7 -17H7L10 -8Z" fill="#d28750" />
        <path
          d="M-9 -5Q0 -9 9 -5V7H-9Z"
          fill="#52787a"
          stroke="#594d3b"
          strokeWidth="1.5"
        />
        <ellipse cy="7" rx="7" ry="8" fill="#f3e5c4" stroke="#735d47" />
        <path d="M-8 9Q-6 -1 1 1Q7 1 8 8Z" fill="#b74739" />
        <circle cx="3" cy="1" r="2.7" fill="#f7dec5" />
        <path
          d="M-7 -16 -12 -25 M7 -16 12 -25"
          stroke="#545552"
          strokeWidth="4"
        />
        <Blade side={side} />
      </g>
    </g>
  );
}
function Pile({
  p,
  index,
  side,
  scale = 1,
  loose = false,
}: {
  p: Point;
  index: number;
  side: Side;
  scale?: number;
  loose?: boolean;
}) {
  return (
    <g
      data-snow-bank={index}
      data-snow-front={loose ? '' : undefined}
      data-snow-side={side}
      transform={translate(p)}
    >
      <g transform={`scale(${scale})`}>
        <ellipse cy="3" rx="21" ry="6" fill="#64899e" opacity=".46" />
        <path
          d="M-22 2Q-22 -6 -15 -8Q-12 -17 -5 -14Q1 -24 9 -14Q16 -15 18 -7Q25 -5 22 2Q5 10 -22 2Z"
          fill="#f3f5e9"
          stroke="#779eac"
          strokeWidth="2.3"
        />
        <path
          d="M-19 0Q-10 4 -4 0M3 -12Q9 -9 11 -5M6 4Q13 4 17 1"
          stroke="#a7c7d0"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
function Door({
  p,
  index,
  route,
}: {
  p: Point;
  index: number;
  route: 'common' | Route;
}) {
  return (
    <g
      data-snow-door={index}
      data-snow-door-route={route}
      transform={translate(p)}
    >
      <path
        d="M-15 2v-25l15 -10 15 10V2Z"
        fill="#dbc79f"
        stroke="#715e4c"
        strokeWidth="2"
      />
      <path
        d="M-12 0v-21q12 -10 24 0V0Z"
        fill="#975448"
        stroke="#5d4c40"
        strokeWidth="2"
      />
      <path d="M-7 -1v-19M1 -1v-23" stroke="#b8775d" strokeWidth="1.4" />
      <circle cx="7" cy="-10" r="2.4" fill="#f8d777" />
      <path
        d="M-18 -24 0 -37 18 -24"
        fill="none"
        stroke="#68858c"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M-18 -26 0 -38 18 -26"
        fill="none"
        stroke="#f7f5e8"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </g>
  );
}
function Drift({ road }: { road: Stretch }) {
  return (
    <g>
      {[0.27, 0.53, 0.78].map((t, i) => (
        <g
          key={t}
          transform={`${translate(along(road, t))} rotate(${heading(road)})`}
        >
          <path
            d={`M-18 ${2 + i}q4 -8 12 -5q5 -7 12 -2q8 -3 13 6q-18 7 -37 1Z`}
            fill="#eef5f2"
            stroke="#a7bec4"
            strokeWidth="1.7"
          />
        </g>
      ))}
    </g>
  );
}
function Track({
  road,
  fraction,
  index,
}: {
  road: Stretch;
  fraction: number;
  index: number;
}) {
  const end = along(road, fraction),
    n = normal(road);
  return (
    <g>
      <polyline
        data-snow-track={index}
        points={point(road.from) + ' ' + point(end)}
        fill="none"
        stroke="#bccbc6"
        strokeWidth="41"
        strokeLinecap="round"
      />
      {[-10, 10].map((s) => (
        <line
          key={s}
          x1={road.from.x + s * n.x}
          y1={road.from.y + s * n.y}
          x2={end.x + s * n.x}
          y2={end.y + s * n.y}
          stroke="#8ba4a7"
          strokeWidth="3.5"
          strokeDasharray="5 3"
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
function Sled({
  p,
  angle,
  route,
  delivered,
}: {
  p: Point;
  angle: number;
  route: Route;
  delivered: boolean;
}) {
  return (
    <g data-snow-sled="" transform={translate(p)}>
      <g transform={`rotate(${angle})`}>
        <ellipse cy="5" rx="20" ry="22" fill="#789198" opacity=".32" />
        <path
          d="M-15 19v-36q0 -6 4 -8M15 19v-36q0 -6 4 -8"
          fill="none"
          stroke="#854f37"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect
          x="-12"
          y="-16"
          width="24"
          height="34"
          rx="5"
          fill="#bd6848"
          stroke="#68533b"
          strokeWidth="2"
        />
        {!delivered && (
          <g data-snow-parcel={route} transform="scale(.92)">
            <Parcel route={route} />
          </g>
        )}
      </g>
    </g>
  );
}
type Kind =
  | 'home'
  | 'left'
  | 'right'
  | 'push'
  | 'reverse'
  | 'send'
  | 'next'
  | 'replay'
  | Route;
function Icon({ kind }: { kind: Kind }) {
  return (
    <svg
      viewBox="-16 -16 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {kind === 'clinic' || kind === 'library' ? (
        <Parcel route={kind} />
      ) : kind === 'home' ? (
        <path d="m-13 -8 8 -3 10 4 8 -4v22l-8 3-10 -4-8 3Zm8 -3v21M5 -7v21" />
      ) : kind === 'left' || kind === 'right' ? (
        <g transform={kind === 'right' ? 'scale(-1 1)' : undefined}>
          <path
            d="M-11 0-5 -6v4q8 -2 11 -6q-1 10 -11 12v4Z"
            fill="currentColor"
            stroke="none"
          />
          <path d="m-5 12 17 -8" stroke="#efbc66" strokeWidth="4" />
        </g>
      ) : kind === 'send' ? (
        <>
          <path d="M-12 8h19q5 0 6 -5 M-7 6l-3 -8 10 -4 5 10" />
          <path d="m2 -10 9 -3 -2 9" />
        </>
      ) : kind === 'reverse' || kind === 'replay' ? (
        <>
          <path d="M-10 0a10 10 0 1 1 2 9M-11 -7v8h8" />
        </>
      ) : (
        <path
          d={
            kind === 'next' ? 'M-8 -10 8 0 -8 10Z' : 'M-9 5 -1 -9 7 5H3v9h-8V5Z'
          }
          fill="currentColor"
        />
      )}
    </svg>
  );
}
function observeMotion(callback: () => void) {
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
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
export function Snowplough({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, dispatch] = useReducer(plough, opening),
    [tipped, setTipped] = useState(false),
    [progress, setProgress] = useState<{ key: unknown; value: number }>({
      key: null,
      value: 0,
    });
  const root = useRef<HTMLElement>(null),
    svg = useRef<SVGSVGElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const input = useRef<{ id: number; start: Point; road: Stretch } | null>(
      null,
    ),
    focus = useRef<string | null>(null);
  const c = snowCopy(locale),
    id = useId(),
    animate = useSyncExternalStore(observeMotion, allowMotion, () => false);
  const phase = state.phase,
    count = state.cuts.length,
    moving = state.moving,
    delivery = phase === 'delivery' || phase === 'arrived',
    branch = state.route ?? 'clinic';
  const key = moving ?? (phase === 'delivery' ? state.stop : null),
    t = key !== null && key === progress.key ? progress.value : 0;
  const cutFraction = moving?.reverse ? 1 - t : t;
  const done = moving?.reverse ? state.cuts.slice(0, -1) : state.cuts;
  const last = state.cuts.at(-1),
    road =
      moving?.cut.road ??
      (phase === 'blocked' || phase === 'ready'
        ? last?.road
        : nextRoad(state)) ??
      last?.road ??
      clinic[0];
  const pos = moving
    ? along(moving.cut.road, cutFraction)
    : (last?.road.to ?? start);
  const leg = state.cuts[state.stop]?.road ?? last?.road,
    vehicleAngle = road ? heading(road) : 0;
  const cue =
    phase === 'blocked'
      ? 'reverse'
      : phase === 'ready'
        ? 'send'
        : phase === 'plough' && !count
          ? tipped
            ? 'push'
            : 'blade'
          : '';
  useLayoutEffect(() => {
    title.current?.focus();
  }, []);
  useLayoutEffect(() => {
    if (phase === 'moving' || !focus.current) return;
    const target = focus.current;
    focus.current = null;
    const selector =
      target === 'after'
        ? phase === 'blocked'
          ? '[data-snow-action="reverse"]'
          : phase === 'choose'
            ? 'button[data-snow-route]'
            : phase === 'ready'
              ? '[data-snow-action="send"]'
              : 'button[data-snow-side]'
        : target === 'ride'
          ? phase === 'arrived'
            ? '[data-snow-action="replay"]'
            : '[data-snow-action="next"]'
          : target;
    root.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [phase, state.stop]);
  useEffect(() => {
    if (!moving && phase !== 'delivery') return;
    if (phase === 'delivery' && !animate) return;
    const next = () => {
      if (
        !moving &&
        document.activeElement?.matches('[data-snow-action="next"]')
      )
        focus.current = 'ride';
      dispatch({ type: moving ? 'settle' : 'next' });
    };
    if (!animate) {
      const timeout = window.setTimeout(next, 180);
      return () => window.clearTimeout(timeout);
    }
    let raf = 0;
    const begin = performance.now(),
      duration = moving ? 640 : 850;
    function tick(now: number) {
      const value = Math.max(0, Math.min(1, (now - begin) / duration));
      setProgress({ key, value });
      if (value < 1) raf = requestAnimationFrame(tick);
      else next();
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [moving, phase, animate, key]);
  function push(from: HTMLButtonElement | null) {
    focus.current = from ? 'after' : null;
    dispatch({ type: 'push' });
  }
  function reverse(from: HTMLButtonElement | null) {
    focus.current = from ? 'after' : null;
    dispatch({ type: 'reverse' });
  }
  function steer(side: Side) {
    setTipped(true);
    dispatch({ type: 'tip', side });
  }
  function where(e: PointerEvent<HTMLButtonElement>) {
    const matrix = svg.current?.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function begin(e: PointerEvent<HTMLButtonElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      !road ||
      (phase !== 'plough' && phase !== 'blocked')
    )
      return;
    const p = where(e);
    if (!p || Math.hypot(pos.x - p.x, pos.y - p.y) > 60) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    input.current = { id: e.pointerId, start: p, road };
  }
  function gesture(e: PointerEvent<HTMLButtonElement>, release = false) {
    const d = input.current,
      p = where(e);
    if (!d || d.id !== e.pointerId || !p) return;
    const dx = p.x - d.start.x,
      dy = p.y - d.start.y,
      n = normal(d.road),
      across = dx * n.x + dy * n.y,
      forward = -dx * n.y + dy * n.x;
    if (
      Math.abs(across) > 12 &&
      Math.abs(across) > Math.abs(forward) * 1.12 &&
      phase === 'plough'
    ) {
      const side = across > 0 ? 'left' : 'right';
      if (state.side !== side || !tipped) steer(side);
    }
    if (release) {
      input.current = null;
      if (
        Math.abs(forward) > 30 &&
        Math.abs(forward) > Math.abs(across) * 1.08
      ) {
        if (forward > 0 && phase === 'plough') push(null);
        else if (forward < 0 && count) reverse(null);
      }
    }
  }
  function keyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      steer(e.key === 'ArrowLeft' ? 'left' : 'right');
    } else if (e.key === 'Backspace' && count) {
      e.preventDefault();
      reverse(e.currentTarget);
    } else if ((e.key === 'Enter' || e.key === ' ') && phase === 'plough') {
      e.preventDefault();
      push(e.currentTarget);
    }
  }
  const note =
    phase === 'moving'
      ? moving?.reverse
        ? c.backing
        : c.moving
      : phase === 'choose'
        ? c.fork
        : phase === 'blocked'
          ? c.blocked
          : phase === 'ready'
            ? c.ready
            : phase === 'delivery'
              ? c.ride
              : phase === 'arrived'
                ? branch === 'clinic'
                  ? c.clinicEnd
                  : c.libraryEnd
                : count || tipped
                  ? c.clear
                  : c.first;
  return (
    <section
      ref={root}
      className="snowplough"
      data-snowplough=""
      data-snow-phase={phase}
      data-snow-count={count}
      data-snow-route={state.route ?? ''}
      data-snow-side={state.side}
      data-snow-stop={state.stop}
      aria-labelledby={id}
      lang={locale}
    >
      <header className="snow-head">
        <h2 id={id} tabIndex={-1} ref={title}>
          {delivery ? c.ending : c.title}
        </h2>
        <Button
          data-snow-action="home"
          className="snow-home"
          aria-label={c.home}
          press={onHome}
        >
          <Icon kind="home" />
          <span>{c.home}</span>
        </Button>
      </header>
      <div className="snow-picture">
        <img
          data-snow-art=""
          src={delivery ? parade : village}
          alt=""
          draggable={false}
        />
        <svg
          ref={svg}
          data-snow-scene=""
          viewBox="0 0 600 400"
          className="snow-overlay"
          aria-hidden="true"
        >
          {scenery.map((r, i) => (
            <g key={i}>
              <line
                x1={r.from.x}
                y1={r.from.y}
                x2={r.to.x}
                y2={r.to.y}
                stroke="#e0e9e7"
                strokeOpacity=".80"
                strokeWidth="48"
                strokeLinecap="round"
              />
              <Drift road={r} />
            </g>
          ))}
          {done.map((cut, i) => (
            <Track key={i} index={i} road={cut.road} fraction={1} />
          ))}
          {moving && (
            <Track
              index={done.length}
              road={moving.cut.road}
              fraction={cutFraction}
            />
          )}
          {scenery.map(
            (r, i) =>
              r.door && (
                <Door
                  key={i}
                  index={i < 4 ? i : 3}
                  route={i === 1 ? 'common' : i === 3 ? 'clinic' : 'library'}
                  p={bank(r, r.door)}
                />
              ),
          )}
          {done.map((cut, i) => (
            <Pile
              p={bank(cut.road, cut.side)}
              index={i}
              side={cut.side}
              key={i}
            />
          ))}
          {moving && (
            <Pile
              loose
              p={snowFront(moving.cut, cutFraction)}
              index={done.length}
              side={moving.cut.side}
              scale={0.4 + 0.6 * cutFraction}
            />
          )}
          {phase === 'choose' && (
            <g
              transform={translate(fork)}
              fill="none"
              stroke="#966b40"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m-10 -14 -18 -9 5 13m-5 -13 13 -2M10 -14l18 -9 -5 13m5 -13 -13 -2" />
            </g>
          )}
          {!delivery && (
            <Vehicle
              position={pos}
              angle={vehicleAngle}
              side={
                moving?.cut.side ??
                (phase === 'blocked' ? (last?.side ?? state.side) : state.side)
              }
            />
          )}
          {delivery && leg && (
            <Sled
              route={branch}
              delivered={phase === 'arrived'}
              p={phase === 'arrived' ? leg.to : along(leg, t)}
              angle={heading(leg)}
            />
          )}
          {phase === 'arrived' && leg && (
            <g
              data-snow-delivered={branch}
              transform={`translate(${leg.to.x} ${leg.to.y - 31})`}
            >
              <circle r="18" fill="#fff0bc" stroke="#af893f" strokeWidth="2" />
              <Parcel route={branch} />
            </g>
          )}
        </svg>
        {(phase === 'plough' || phase === 'blocked') && (
          <button
            type="button"
            className="snow-touch"
            data-snow-control=""
            aria-label={c.scene}
            onKeyDown={keyDown}
            onPointerDown={begin}
            onPointerMove={(e) => gesture(e)}
            onPointerUp={(e) => gesture(e, true)}
            onPointerCancel={() => {
              input.current = null;
            }}
            onLostPointerCapture={() => {
              input.current = null;
            }}
          />
        )}
      </div>
      <div className="snow-note">
        <span aria-hidden="true">{c.blocked}</span>
        <p aria-live="polite">{note}</p>
      </div>
      <div className="snow-controls">
        {!delivery && phase !== 'choose' && phase !== 'ready' && (
          <div className="snow-blades" data-snow-cue={cue === 'blade'}>
            {(['left', 'right'] as const).map((s) => (
              <Button
                key={s}
                data-snow-side={s}
                disabled={phase !== 'plough'}
                aria-pressed={s === state.side}
                aria-label={c[s]}
                title={c[s]}
                press={() => steer(s)}
              >
                <Icon kind={s} />
                <span>{c[s]}</span>
              </Button>
            ))}
          </div>
        )}
        {(phase === 'plough' || phase === 'moving') && (
          <Button
            data-snow-action="push"
            data-snow-cue={cue === 'push'}
            disabled={phase === 'moving'}
            press={push}
          >
            <Icon kind="push" />
            {c.push}
          </Button>
        )}
        {count > 0 && !delivery && (
          <Button
            data-snow-action="reverse"
            disabled={phase === 'moving'}
            data-snow-cue={cue === 'reverse'}
            press={reverse}
          >
            <Icon kind="reverse" />
            {c.reverse}
          </Button>
        )}
        {phase === 'choose' &&
          (['clinic', 'library'] as const).map((r) => (
            <Button
              key={r}
              data-snow-route={r}
              press={(from) => {
                focus.current = from ? 'button[data-snow-side]' : null;
                dispatch({ type: 'choose', route: r });
              }}
            >
              <Icon kind={r} />
              {c[r]}
            </Button>
          ))}
        {phase === 'ready' && (
          <Button
            data-snow-action="send"
            data-snow-cue="true"
            press={(from) => {
              focus.current = from ? 'ride' : null;
              dispatch({ type: 'send' });
            }}
          >
            <Icon kind="send" />
            {c.send}
          </Button>
        )}
        {phase === 'delivery' && (
          <Button
            data-snow-action="next"
            press={(from) => {
              focus.current = from ? 'ride' : null;
              dispatch({ type: 'next' });
            }}
          >
            <Icon kind="next" />
            {c.next}
          </Button>
        )}
        {phase === 'arrived' && (
          <Button
            data-snow-action="replay"
            press={(from) => {
              focus.current = from ? 'h2' : null;
              setTipped(false);
              dispatch({ type: 'replay' });
            }}
          >
            <Icon kind="replay" />
            {c.replay}
          </Button>
        )}
      </div>
    </section>
  );
}
