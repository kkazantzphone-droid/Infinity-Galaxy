import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useSyncExternalStore,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { cinemaCopy } from './copy';
import {
  adjustment,
  filmLength,
  legs,
  makeFilm,
  nextZone,
  opening,
  stepSize,
} from './frames';
import type { Legs, Pose } from './frames';
import studio from './studio.webp';
import show from './show.webp';
import './flipbook-cinema.css';

const arrows = {
  left: [-1, 0],
  up: [0, -1],
  down: [0, 1],
  right: [1, 0],
} as const;
type Direction = keyof typeof arrows;
const arrowKeys: Record<string, Direction | undefined> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
const hindLegs: Record<Legs, readonly [string, string]> = {
  tuck: [
    'M-7 -16 L-14 -7 L-4 -5 L-12 -1 L-17 -2',
    'M-5 -14 L-13 -6 L-1 -4 L-6 -1 L-12 0',
  ],
  spring: [
    'M-8 -16 L-24 -13 L-14 -3 L-20 1 L-27 0',
    'M-5 -14 L-19 -12 L-9 -3 L-13 1 L-20 1',
  ],
  stretch: [
    'M-9 -16 L-20 -9 L-30 -6 L-36 0 L-42 -1',
    'M-5 -14 L-16 -5 L-24 -2 L-29 3 L-36 2',
  ],
};
function Frog({
  pose,
  role,
}: {
  pose: Pose;
  role?: 'live' | 'onion' | 'print' | 'projection';
}) {
  return (
    <g
      transform={`translate(${pose.x} ${pose.y})`}
      data-cinema-frog={role}
      data-cinema-x={pose.x}
      data-cinema-y={pose.y}
      data-cinema-legs={pose.legs}
      strokeLinejoin="round"
      strokeLinecap="round"
      opacity={role === 'onion' ? 0.3 : 1}
    >
      {hindLegs[pose.legs].map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="#284b38" strokeWidth={i ? 6.6 : 6} />
          <path
            d={d}
            data-cinema-joint={i}
            fill="none"
            stroke={i ? '#b8cd68' : '#80a95a'}
            strokeWidth={i ? 3.9 : 3.3}
          />
        </g>
      ))}
      <path
        d="M-17 -13 L-12 -23 L0 -27 L8 -26 L13 -32 L19 -30 L21 -24 L25 -21 L23 -16 L11 -13 L4 -6 L-10 -6Z"
        fill="#86c686"
        stroke="#284b38"
        strokeWidth="2"
      />
      <path d="M-14 -13 L-3 -23 L4 -18 L-2 -10Z" fill="#63a875" />
      <path
        d="M3 -14 L9 -8 L15 -5 L18 -6 M14 -5 L17 -3"
        stroke="#294c38"
        strokeWidth="4"
        fill="none"
      />
      <path
        d="M3 -14 L9 -8 L15 -5 L18 -6"
        stroke="#c6d783"
        strokeWidth="2"
        fill="none"
      />
      <circle
        cx="15"
        cy="-25"
        r="4.3"
        fill="#ffe49a"
        stroke="#30553c"
        strokeWidth="1.2"
      />
      <circle cx="16" cy="-25.2" r="1.8" fill="#302e25" />
      <path
        d="M15 -17.7 Q19 -16.3 23 -19"
        fill="none"
        stroke="#34583a"
        strokeWidth="1.2"
      />
    </g>
  );
}
function Pond() {
  return (
    <g>
      <path d="M0 0H300V152H0Z" fill="#f3ddb0" />
      <circle cx="265" cy="24" r="13" fill="#ffeaa1" />
      <path
        d="M0 81 37 60 66 66 104 48 143 70 176 57 210 66 245 49 300 69V112H0Z"
        fill="#d2cea0"
      />
      <path d="M0 83Q56 74 102 83T201 82T300 77V152H0Z" fill="#88b8aa" />
      <path
        d="M0 92Q46 83 92 94T183 92T300 91 M7 138Q46 132 89 139T172 138T262 137 M95 111q18 -4 39 0 M165 121q15 -3 32 0 M10 99q14 -3 28 0"
        fill="none"
        stroke="#cbdddd"
        strokeWidth="1.7"
      />
      {[48, 249].map((x) => (
        <g key={x} transform={`translate(${x} 117)`}>
          <path
            d="M-31 2Q-34 -8 -9 -12Q10 -16 29 -6L11 -1L31 -2Q34 7 11 10Q-13 14 -31 2Z"
            fill="#759b67"
            stroke="#4e765a"
            strokeWidth="1.6"
          />
          <path
            d="M-24 0Q-7 -4 10 -1M-3 -1l-6 -7"
            fill="none"
            stroke="#adc383"
            strokeWidth="1.3"
          />
        </g>
      ))}
      <path
        d="M1 151Q1 133 6 120L7 142L14 128L10 147L17 141L14 152 M286 152L282 135L292 145L291 127L297 137L300 126V152"
        fill="#60856f"
      />
    </g>
  );
}
type IconName =
  | 'home'
  | 'record'
  | 'retake'
  | 'project'
  | 'next'
  | 'play'
  | 'replay'
  | Direction;
function Icon({ name }: { name: IconName }) {
  if (name in arrows) {
    const turn = { left: 180, up: -90, down: 90, right: 0 }[name as Direction];
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          transform={`rotate(${turn} 16 16)`}
          d="M4 13H18V6L29 16 18 26V19H4Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === 'home' ? (
        <path d="M3 8l8 -3 10 4 8 -4v22l-8 3-10 -4-8 3Zm8 -3v21M21 9v21" />
      ) : name === 'record' ? (
        <>
          <path d="M3 10h6l3 -4h9l3 4h5v17H3Z" />
          <circle cx="16" cy="18" r="5" />
        </>
      ) : name === 'retake' || name === 'replay' ? (
        <>
          <path d="M9 10a10 10 0 1 1-2 14M9 4v7H2" />
          {name === 'retake' && <path d="M13 14h8v8h-8Z" />}
        </>
      ) : name === 'project' ? (
        <>
          <rect x="3" y="13" width="17" height="13" rx="2" />
          <circle cx="8" cy="8" r="4" />
          <circle cx="17" cy="7" r="5" />
          <path d="m20 17 9 -5v13l-9 -5ZM10 26l-3 4m8 -4 3 4" />
        </>
      ) : (
        <>
          <path d="m6 5 17 11-17 11Z" fill="currentColor" />
          {name === 'next' && <path d="M26 5v22" />}
        </>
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
const reducedQuery = '(prefers-reduced-motion: reduce)';
function observeMotion(callback: () => void) {
  const media = window.matchMedia(reducedQuery),
    flight = document.querySelector('.infinity-galaxy[data-motion]');
  media.addEventListener('change', callback);
  const observer = new MutationObserver(callback);
  if (flight)
    observer.observe(flight, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
  return () => {
    media.removeEventListener('change', callback);
    observer.disconnect();
  };
}
function motionAllowed() {
  return (
    !window.matchMedia(reducedQuery).matches &&
    !document.querySelector('.infinity-galaxy[data-motion="off"]')
  );
}
function Crank({
  index,
  label,
  step,
}: {
  index: number;
  label: string;
  step: (by: number) => void;
}) {
  const turn = useRef<{
    id: number;
    angle: number;
    remaining: number;
    travel: number;
  } | null>(null);
  function angle(e: PointerEvent<HTMLButtonElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return (
      (Math.atan2(
        e.clientY - b.top - b.height / 2,
        e.clientX - b.left - b.width / 2,
      ) *
        180) /
      Math.PI
    );
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const t = turn.current;
    if (!t || t.id !== e.pointerId) return;
    const a = angle(e),
      diff = ((a - t.angle + 540) % 360) - 180;
    t.angle = a;
    t.remaining += diff;
    t.travel += Math.abs(diff);
    if (Math.abs(t.remaining) >= 78) {
      const by = Math.sign(t.remaining);
      t.remaining -= by * 90;
      step(by);
    }
  }
  return (
    <button
      type="button"
      data-cinema-crank=""
      className="cinema-crank"
      aria-label={label}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        turn.current = {
          id: e.pointerId,
          angle: angle(e),
          remaining: 0,
          travel: 0,
        };
      }}
      onPointerMove={move}
      onPointerUp={(e) => {
        if (turn.current?.id !== e.pointerId) return;
        move(e);
        const t = turn.current;
        turn.current = null;
        if (
          t &&
          t.travel < 18 &&
          e.currentTarget.contains(
            document.elementFromPoint(e.clientX, e.clientY),
          )
        )
          step(1);
      }}
      onPointerCancel={() => {
        turn.current = null;
      }}
      onLostPointerCapture={() => {
        turn.current = null;
      }}
      onClick={(e) => {
        if (e.detail === 0) step(1);
      }}
    >
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle
          cx="30"
          cy="30"
          r="25"
          fill="#614937"
          stroke="#f3cc77"
          strokeWidth="3"
        />
        <g transform={`rotate(${index * 90} 30 30)`}>
          <path
            d="M30 30 14 42"
            stroke="#f9de96"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx="14"
            cy="42"
            r="5"
            fill="#fff1ce"
            stroke="#4c3b2a"
            strokeWidth="2"
          />
        </g>
        <circle cx="30" cy="30" r="5" fill="#c69d63" />
      </svg>
    </button>
  );
}
export function FlipbookCinema({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [film, act] = useReducer(makeFilm, opening),
    copy = cinemaCopy(locale),
    id = useId();
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    set = useRef<SVGSVGElement>(null);
  const focus = useRef<{ from: HTMLButtonElement; to: string } | null>(null);
  const drag = useRef<{
    id: number;
    dx: number;
    dy: number;
    start: Pose;
  } | null>(null);
  const canPlay = useSyncExternalStore(
    observeMotion,
    motionAllowed,
    () => false,
  );
  const screening = film.phase === 'screening',
    ready = film.phase === 'ready',
    editing = !screening && !ready;
  const count = film.frames.length,
    prev = film.frames.at(-1),
    pose = (screening ? film.frames[film.index] : null) ?? film.pose;
  const zone = nextZone(film.frames),
    issue = film.issue,
    valid = adjustment(film.frames, pose) === 'none';
  const setRect = screening
    ? { x: 163, y: 80, width: 403, height: 191 }
    : { x: 167, y: 78, width: 378, height: 192 };
  useLayoutEffect(() => {
    heading.current?.focus();
  }, []);
  useLayoutEffect(() => {
    const job = focus.current;
    if (job) {
      focus.current = null;
      if (!job.from.isConnected || document.activeElement === job.from)
        root.current?.querySelector<HTMLElement>(job.to)?.focus();
    }
  }, [film]);
  useEffect(() => {
    if (!film.playing) return;
    if (!canPlay) {
      act({ type: 'step', by: 0 });
      return;
    }
    const timer = window.setTimeout(() => act({ type: 'tick' }), 600);
    return () => window.clearTimeout(timer);
  }, [film.playing, film.index, canPlay]);
  function nextFocus(from: HTMLButtonElement | null, to: string) {
    focus.current = from ? { from, to } : null;
  }
  function nudge(direction: Direction) {
    const [dx, dy] = arrows[direction];
    act({
      type: 'place',
      x: pose.x + dx * stepSize,
      y: pose.y + dy * stepSize,
    });
  }
  function sceneKey(e: KeyboardEvent<HTMLButtonElement>) {
    const dir = arrowKeys[e.key];
    if (dir) {
      e.preventDefault();
      nudge(dir);
    }
  }
  function local(e: PointerEvent<HTMLButtonElement>) {
    const matrix = set.current?.getScreenCTM();
    if (!matrix) return null;
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
  }
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!editing || !e.isPrimary || e.button !== 0) return;
    const p = local(e);
    if (!p) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const grabbed =
      Math.abs(p.x - pose.x) <= 25 && p.y >= pose.y - 35 && p.y <= pose.y + 8;
    drag.current = {
      id: e.pointerId,
      dx: grabbed ? pose.x - p.x : 0,
      dy: grabbed ? pose.y - p.y : 0,
      start: pose,
    };
    if (!grabbed) act({ type: 'place', x: p.x, y: p.y });
  }
  function motion(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current,
      p = local(e);
    if (d && d.id === e.pointerId && p)
      act({ type: 'place', x: p.x + d.dx, y: p.y + d.dy });
  }
  function record(from: HTMLButtonElement | null) {
    const result = adjustment(film.frames, pose);
    nextFocus(
      from,
      result === 'legs'
        ? 'button[data-cinema-leg]:not([aria-pressed="true"])'
        : count === 3 && result === 'none'
          ? '[data-cinema-action="project"]'
          : '[data-cinema-scene]',
    );
    act({ type: 'record' });
  }
  const note = screening
    ? film.watched
      ? copy.watched
      : copy.screening
    : ready
      ? copy.ready
      : issue === 'position'
        ? copy.wrong
        : issue === 'legs'
          ? copy.wrongLegs
          : copy.directions[count];
  return (
    <section
      className="flipbook-cinema"
      data-flipbook-cinema=""
      data-cinema-phase={film.phase}
      data-cinema-count={count}
      data-cinema-index={film.index}
      data-cinema-x={pose.x}
      data-cinema-y={pose.y}
      data-cinema-legs={pose.legs}
      ref={root}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="cinema-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {screening ? copy.ending : copy.title}
        </h2>
        <Press
          className="cinema-home"
          press={onHome}
          aria-label={copy.home}
          data-cinema-action="home"
        >
          <Icon name="home" />
          <span>{copy.home}</span>
        </Press>
      </header>
      <div className="cinema-picture">
        <img
          src={screening ? show : studio}
          data-cinema-art=""
          alt=""
          draggable={false}
        />
        <svg
          className="cinema-overlay"
          viewBox="0 0 600 400"
          aria-hidden="true"
        >
          {!screening && (
            <rect
              x={setRect.x - 5}
              y={setRect.y - 5}
              width={setRect.width + 10}
              height={setRect.height + 10}
              rx="5"
              fill="#7e6247"
              stroke="#edcd93"
              strokeWidth="3"
            />
          )}
          <svg
            data-cinema-set=""
            ref={set}
            {...setRect}
            viewBox="0 0 300 152"
            preserveAspectRatio="none"
          >
            <Pond />
            {editing && (
              <rect
                data-cinema-zone=""
                x={zone.left}
                y={zone.top}
                width={zone.right - zone.left}
                height={zone.bottom - zone.top}
                rx="7"
                stroke="#514b37"
                fill="#fff1ac"
                fillOpacity=".14"
                strokeWidth="1.8"
                strokeDasharray="2 4"
              />
            )}
            {editing && prev && <Frog pose={prev} role="onion" />}
            <Frog pose={pose} role={screening ? 'projection' : 'live'} />
          </svg>
        </svg>
        {editing && (
          <button
            type="button"
            className="cinema-scene"
            data-cinema-scene=""
            aria-label={copy.scene}
            onKeyDown={sceneKey}
            onPointerDown={start}
            onPointerMove={motion}
            onPointerUp={(e) => {
              if (drag.current?.id === e.pointerId) {
                motion(e);
                drag.current = null;
              }
            }}
            onPointerCancel={(e) => {
              const d = drag.current;
              if (d?.id === e.pointerId) {
                act({ type: 'place', x: d.start.x, y: d.start.y });
                drag.current = null;
              }
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          />
        )}
        {screening && (
          <Crank
            index={film.index}
            label={copy.crank}
            step={(by) => act({ type: 'step', by })}
          />
        )}
      </div>
      <ol className="cinema-strip" aria-label={copy.strip}>
        {Array.from({ length: filmLength }, (_, i) => {
          const picture = film.frames[i];
          return (
            <li
              key={i}
              data-cinema-slot={i}
              aria-current={screening && i === film.index ? 'step' : undefined}
              aria-label={
                picture ? `${i + 1} · ${copy[picture.legs]}` : `${i + 1} · —`
              }
            >
              <svg viewBox="0 0 300 152" aria-hidden="true">
                {picture ? (
                  <>
                    <Pond />
                    <Frog pose={picture} role="print" />
                  </>
                ) : (
                  <rect
                    x="6"
                    y="6"
                    width="288"
                    height="140"
                    rx="7"
                    fill="none"
                    stroke="#9c9b82"
                    strokeWidth="3"
                    strokeDasharray="9 8"
                  />
                )}
              </svg>
            </li>
          );
        })}
      </ol>
      {editing && (
        <div className="cinema-tools">
          <div className="cinema-arrows">
            {(Object.keys(arrows) as Direction[]).map((d) => (
              <Press
                key={d}
                data-cinema-action={d}
                aria-label={copy[d]}
                title={copy[d]}
                press={() => nudge(d)}
              >
                <Icon name={d} />
              </Press>
            ))}
          </div>
          <div className="cinema-legs" role="group" aria-label={copy.legs}>
            {legs.map((l) => (
              <Press
                key={l}
                data-cinema-leg={l}
                aria-label={copy[l]}
                title={copy[l]}
                aria-pressed={l === pose.legs}
                press={() => act({ type: 'leg', legs: l })}
              >
                <svg viewBox="-45 -38 73 47" aria-hidden="true">
                  <Frog pose={{ x: 0, y: 0, legs: l }} />
                </svg>
              </Press>
            ))}
          </div>
        </div>
      )}
      <div className="cinema-note">
        {editing &&
          [...copy.directions, copy.wrong, copy.wrongLegs].map(
            (instruction) => (
              <span key={instruction} aria-hidden="true">
                {instruction}
              </span>
            ),
          )}
        <p aria-live="polite">{note}</p>
      </div>
      <div className="cinema-actions">
        {editing && (
          <Press
            press={record}
            data-cinema-action="record"
            data-cinema-cue={valid}
          >
            <Icon name="record" />
            {copy.record}
          </Press>
        )}
        {!screening && count > 0 && (
          <Press
            data-cinema-action="retake"
            press={(from) => {
              nextFocus(from, '[data-cinema-scene]');
              act({ type: 'retake' });
            }}
          >
            <Icon name="retake" />
            {copy.retake}
          </Press>
        )}
        {ready && (
          <Press
            data-cinema-action="project"
            data-cinema-cue="true"
            press={(from) => {
              nextFocus(from, '[data-cinema-crank]');
              act({ type: 'project' });
            }}
          >
            <Icon name="project" />
            {copy.project}
          </Press>
        )}
        {screening && (
          <>
            <Press
              data-cinema-action="next"
              press={() => act({ type: 'step', by: 1 })}
            >
              <Icon name="next" />
              {copy.next}
            </Press>
            {canPlay && (
              <Press
                data-cinema-action="play"
                press={() => act({ type: 'play' })}
              >
                <Icon name="play" />
                {copy.play}
              </Press>
            )}
            {film.watched && (
              <Press
                data-cinema-action="replay"
                press={(from) => {
                  nextFocus(from, 'h2');
                  act({ type: 'replay' });
                }}
              >
                <Icon name="replay" />
                {copy.replay}
              </Press>
            )}
          </>
        )}
      </div>
    </section>
  );
}
