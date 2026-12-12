import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  front,
  lastRow,
  opening,
  pedals,
  ribbons,
  shuttleX,
  trackProgress,
  warp,
  weave,
} from './weaving';
import type { LoomState, Pedal, Ribbon, Row } from './weaving';
import { loomCopy } from './copy';
import workshop from './workshop.webp';
import festival from './festival.webp';
import './ribbon-loom.css';

const ink: Record<Ribbon, string> = {
  leaf: '#39847b',
  chevron: '#bf6457',
  sun: '#dca746',
};
function Motif({ ribbon }: { ribbon: Ribbon }) {
  if (ribbon === 'leaf')
    return (
      <g fill="#e1efd1" stroke="#28594f" strokeWidth="1.15">
        <path d="M-9 5Q-11-6 7-6Q6 6-9 5Z" />
        <path d="m-7 4 11-7" fill="none" />
      </g>
    );
  if (ribbon === 'chevron')
    return (
      <g fill="none" stroke="#ffe8c7" strokeWidth="2.8" strokeLinejoin="round">
        <path d="m-10 3 6-6 6 6 6-6" />
      </g>
    );
  return (
    <g stroke="#7d4625" strokeWidth="1.3" strokeLinecap="round">
      <circle r="3.7" fill="#fff1b1" />
      <path
        d="M0-8v2m0 12v2m-8-8h2m12 0h2m-14-6 2 2m8 8 2 2m-12 0 2-2m8-8 2-2"
        fill="none"
      />
    </g>
  );
}
function Flag({ rows, fringe }: { rows: readonly Row[]; fringe: boolean }) {
  return (
    <g data-loom-flag="">
      {rows.map((row, index) => (
        <g
          key={index}
          data-loom-row={index}
          data-loom-pattern={row.ribbon}
          data-loom-pedal={row.pedal}
          transform={`translate(0 ${-24 * (index + 1)})`}
        >
          <path
            data-loom-strip=""
            d="M0 1Q120-1 260 1v22q-129 2-260 0Z"
            fill={ink[row.ribbon]}
            stroke="#6b5945"
            strokeWidth="1.15"
          />
          <path
            d="M2 3h256M2 21h256"
            stroke="#f8e6bf"
            strokeWidth="1.05"
            opacity=".8"
            fill="none"
          />
          <g data-loom-motif={row.ribbon}>
            {[25, 77, 129, 181, 233].map((x) => (
              <g key={x} transform={`translate(${x} 12)`}>
                <Motif ribbon={row.ribbon} />
              </g>
            ))}
          </g>
          {warp.map(
            (x, i) =>
              front(row.pedal, i) && (
                <g key={i} data-loom-over={i}>
                  <path
                    d={`M${x - 205} .7q-2 12 0 22.7`}
                    stroke="#9c7e59"
                    strokeWidth="4.3"
                    fill="none"
                  />
                  <path
                    d={`M${x - 205 - 0.5} 1q-2 12 0 22`}
                    stroke="#f3e5bf"
                    strokeWidth="2.4"
                    fill="none"
                  />
                </g>
              ),
          )}
        </g>
      ))}
      {fringe &&
        warp.map((x) => (
          <path
            key={x}
            d={`m${x - 205} 0q1 7-2 13m2-13q-2 7 1 11`}
            fill="none"
            stroke="#dbc8a3"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        ))}
    </g>
  );
}
function Frame() {
  return (
    <g strokeLinejoin="round">
      <path
        d="m181 319 8-250 17-8 1 259Zm295 1 1-259 17 8 8 250Z"
        fill="#9d6842"
        stroke="#654934"
        strokeWidth="3.8"
      />
      <path
        d="m191 308 5-228m290 1 5 228"
        stroke="#cd9b69"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect
        x="177"
        y="58"
        width="325"
        height="19"
        rx="8"
        fill="#bf9061"
        stroke="#6c4d34"
        strokeWidth="3.3"
      />
      <path
        d="M189 64q126 6 302 0"
        fill="none"
        stroke="#e4bd8d"
        strokeWidth="2.8"
      />
      <rect
        x="185"
        y="298"
        width="312"
        height="17"
        rx="7"
        fill="#aa7752"
        stroke="#624935"
        strokeWidth="3.4"
      />
      <path
        d="M182 322h26m268 0h26"
        stroke="#77593f"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </g>
  );
}
function Strands({
  lift,
  layer,
}: {
  lift: Pedal | null;
  layer: 'front' | 'back';
}) {
  return (
    <g>
      {warp.map((x, i) => {
        const high = lift !== null && front(lift, i),
          actual = high ? 'front' : 'back';
        if (actual !== layer) return null;
        const eye = lift ? (high ? 126 : 167) : 146;
        const bow = lift ? (high ? -5 : 4) : 0;
        const line = `M${x} 73Q${x} 105 ${x + bow} ${eye}Q${x + bow} 185 ${x + bow * 0.65} 207Q${x} 247 ${x} 302`;
        return (
          <g key={i} data-loom-warp={i} data-loom-layer={actual}>
            <path
              d={line}
              fill="none"
              stroke="#7e6a51"
              strokeWidth={high ? 4.7 : 3.8}
            />
            <path
              data-loom-strand=""
              d={line}
              fill="none"
              stroke={high ? '#fff0c8' : '#d6c6a9'}
              strokeWidth={high ? 3 : 2.1}
            />
            <ellipse
              cx={x + bow}
              cy={eye}
              rx="3.6"
              ry="5.6"
              fill="none"
              stroke={i % 2 === 0 ? '#ab783d' : '#677c84'}
              strokeWidth="1.7"
            />
          </g>
        );
      })}
    </g>
  );
}
function Shuttle({ x, ribbon }: { x: number; ribbon: Ribbon }) {
  return (
    <g
      data-loom-shuttle=""
      data-loom-x={x}
      data-loom-y={192}
      transform={`translate(${x} 192)`}
    >
      <path
        d="M-34 2Q-22-12-10-11h21Q26-9 34 0 21 13 8 13h-19Q-25 11-34 2Z"
        fill="#664c35"
        opacity=".22"
        transform="translate(0 3)"
      />
      <path
        d="M-34 0Q-21-13-8-12H9Q25-11 34 0 21 12 9 12H-8Q-21 12-34 0Z"
        fill="#bb8952"
        stroke="#694c33"
        strokeWidth="2.8"
      />
      <path
        d="m-29 0 11-6m35 11 11-5"
        stroke="#ecd5a2"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <rect
        x="-15"
        y="-6"
        width="30"
        height="12"
        rx="5"
        fill={ink[ribbon]}
        stroke="#73543a"
        strokeWidth="1.6"
      />
      <g transform="scale(.67)">
        <Motif ribbon={ribbon} />
      </g>
    </g>
  );
}
function LiveWeft({
  state,
  x,
  y,
  sag,
}: {
  state: LoomState;
  x: number;
  y: number;
  sag: number;
}) {
  const left = state.side === 'left',
    from = left ? 205 : 465,
    to = left
      ? Math.max(from, Math.min(x, 465))
      : Math.min(from, Math.max(x, 205));
  if (Math.abs(to - from) < 0.15) return null;
  const centre = (to + from) / 2;
  const d = `M${from} ${y - 6}Q${centre} ${y - 6 + sag * 2} ${to} ${y - 6}V${y + 6}Q${centre} ${y + 6 + sag * 2} ${from} ${y + 6}Z`;
  return (
    <g>
      <path
        data-loom-live-weft=""
        data-loom-sag={sag}
        d={d}
        fill={ink[state.ribbon]}
        stroke="#6a5340"
        strokeWidth="1.6"
      />
      {[230, 282, 334, 386, 438]
        .filter(
          (p) => p >= Math.min(from, to) + 7 && p <= Math.max(from, to) - 7,
        )
        .map((p) => {
          const t = (p - from) / (to - from);
          return (
            <g
              key={p}
              transform={`translate(${p} ${y + 4 * sag * t * (1 - t)}) scale(.72)`}
            >
              <Motif ribbon={state.ribbon} />
            </g>
          );
        })}
    </g>
  );
}
function Workshop({
  state,
  animation,
}: {
  state: LoomState;
  animation: number;
}) {
  const { phase, side, progress } = state,
    beating = phase === 'beating';
  const p =
    phase === 'passing'
      ? progress + (1 - progress) * animation
      : phase === 'unpick'
        ? 1 - animation
        : progress;
  const x = shuttleX(side, p),
    rowY = 288 - state.rows.length * 24,
    y = beating ? 192 + (rowY - 192) * animation : 192;
  const previous = state.rows.at(-1),
    bad = previous && state.pedal === previous.pedal;
  const sag =
    phase === 'loose'
      ? 31
      : phase === 'unpick'
        ? 31 * (1 - animation)
        : phase === 'passing' && bad
          ? 31 * Math.max(0, (p - 0.7) / 0.3)
          : 0;
  const barY = beating ? 151 + (rowY - 7 - 151) * animation : 151;
  return (
    <>
      <Frame />
      <g data-loom-heddles="">
        {pedals.map((pedal) => (
          <g
            key={pedal}
            transform={`translate(0 ${state.pedal === null ? 146 : state.pedal === pedal ? 126 : 167})`}
          >
            <path
              d="M200 0h282"
              stroke={pedal === 'sun' ? '#9d754b' : '#758786'}
              strokeWidth="3.1"
            />
          </g>
        ))}
      </g>
      <Strands lift={state.pedal} layer="back" />
      <LiveWeft state={state} x={x} y={y} sag={sag} />
      <Shuttle x={x} ribbon={state.ribbon} />
      <Strands lift={state.pedal} layer="front" />
      <g transform="translate(205 300)">
        <Flag rows={state.rows} fringe={false} />
      </g>
      <g data-loom-beater="" transform={`translate(0 ${barY})`}>
        <path
          d="M202 0h274"
          stroke="#70513b"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M203-1h272"
          stroke="#d3a475"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="m192-4 9 4m275 0 12-4"
          stroke="#78614b"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}
function PedalMark({ pedal }: { pedal: Pedal }) {
  return pedal === 'sun' ? (
    <g transform="scale(1.05)">
      <Motif ribbon="sun" />
    </g>
  ) : (
    <path
      d="M4-8q-8 4-4 12 2 3 7 3Q-6 12-8 1-9-6 4-8Z"
      fill="#d2e6e5"
      stroke="#425c68"
      strokeWidth="1.1"
    />
  );
}
type Tool = 'home' | 'pass' | 'beat' | 'unpick' | 'raise' | 'replay';
function Icon({ kind, reverse = false }: { kind: Tool; reverse?: boolean }) {
  return (
    <svg
      viewBox="0 0 42 36"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'home' && (
        <>
          <path
            d="m3 8 11-5 12 5 12-5v22l-12 5-12-5-11 5Z"
            fill="#eed8ac"
            stroke="#594a36"
            strokeWidth="2"
          />
          <path d="M14 4v20m12-15v20" stroke="#b48b60" strokeWidth="1.6" />
          <path
            d="m7 19 5-6 8 3 11-5"
            stroke="#497b61"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
        </>
      )}
      {kind === 'pass' && (
        <g transform={reverse ? 'translate(42 0) scale(-1 1)' : undefined}>
          <path
            d="M3 19q13-15 26-1-12 13-26 1Z"
            fill="#bd905d"
            stroke="#685037"
            strokeWidth="1.8"
          />
          <path d="m19 9 16-1m-6-4 8 4-7 5" />
        </g>
      )}
      {kind === 'beat' && (
        <>
          <path
            d="M5 26h32v5H5Z"
            fill="#c29465"
            stroke="#654c34"
            strokeWidth="1.7"
          />
          <path d="M21 3v17m-6-6 6 7 6-7" />
        </>
      )}
      {kind === 'unpick' && (
        <>
          <path d="M8 11h20q9 0 7 9t-15 1q-3-7 4-7" stroke="#b97851" />
          <path d="m14 5-8 6 8 6" />
        </>
      )}
      {kind === 'raise' && (
        <>
          <path
            d="M7 32V4m1 2q9-4 17 0t11 0v15q-6 4-13 0T8 21Z"
            fill="#72a998"
            stroke="#615139"
            strokeWidth="2"
          />
          <path d="M11 13q7-2 12 0t10 1" stroke="#ffe0a6" />
        </>
      )}
      {kind === 'replay' && (
        <path d="M33 13C24 0 8 5 9 19s18 17 24 5m0-19v9H23" />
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
export function RibbonLoom({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(weave, opening),
    [animation, setAnimation] = useState(0);
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    scene = useRef<HTMLButtonElement>(null),
    drag = useRef<number | null>(null);
  const focus = useRef<HTMLElement | null>(null),
    id = useId(),
    copy = loomCopy(locale);
  const { phase } = state,
    festivalOpen = phase === 'festival',
    ready = phase === 'ready',
    selectable = phase === 'pedal' || phase === 'open';
  const moving =
    phase === 'passing' || phase === 'unpick' || phase === 'beating';
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [festivalOpen]);
  useLayoutEffect(() => {
    const from = focus.current;
    if (!from || moving) return;
    focus.current = null;
    if (from.isConnected && document.activeElement !== from) return;
    const selector =
      phase === 'open'
        ? '[data-loom-scene]'
        : phase === 'crossed'
          ? '[data-loom-action="beat"]'
          : phase === 'loose'
            ? '[data-loom-action="unpick"]'
            : ready
              ? '[data-loom-action="raise"]'
              : 'button[data-loom-pedal]';
    root.current?.querySelector<HTMLButtonElement>(selector)?.focus();
  }, [phase, moving, ready]);
  useEffect(() => {
    if (!moving) return;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      root.current?.closest('[data-motion="off"]');
    let frame = 0,
      timer = 0;
    if (reduced) {
      timer = window.setTimeout(() => {
        setAnimation(0.55);
        timer = window.setTimeout(() => act({ type: 'settle' }), 160);
      }, 130);
    } else {
      const start = performance.now(),
        duration = phase === 'passing' ? 160 + 480 * (1 - state.progress) : 390;
      function step(now: number) {
        const t = Math.max(0, Math.min(1, (now - start) / duration));
        setAnimation(t * t * (3 - 2 * t));
        if (t === 1) act({ type: 'settle' });
        else frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [phase, moving, state.progress]);
  function run(action: 'pass' | 'beat' | 'unpick', from: HTMLElement | null) {
    focus.current = from;
    setAnimation(0);
    act({ type: action });
  }
  function location(e: PointerEvent<HTMLButtonElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) * 600) / b.width,
      y: ((e.clientY - b.top) * 400) / b.height,
    };
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (phase !== 'open' || !e.isPrimary || e.button !== 0) return;
    const p = location(e);
    if (
      Math.abs(p.x - shuttleX(state.side, state.progress)) > 64 ||
      Math.abs(p.y - 192) > 57
    )
      return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = e.pointerId;
  }
  function slide(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current !== e.pointerId || phase !== 'open') return;
    act({ type: 'slide', progress: trackProgress(state.side, location(e).x) });
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    if (drag.current !== e.pointerId || phase !== 'open') return;
    drag.current = null;
    const progress = trackProgress(state.side, location(e).x);
    act({ type: 'slide', progress });
    if (progress >= 0.84) run('pass', null);
  }
  function keys(e: KeyboardEvent<HTMLButtonElement>) {
    if (
      phase !== 'open' ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      !['ArrowLeft', 'ArrowRight'].includes(e.key)
    )
      return;
    e.preventDefault();
    const toward = (e.key === 'ArrowRight') === (state.side === 'left'),
      p = Math.max(0, Math.min(1, state.progress + (toward ? 0.2 : -0.2)));
    act({ type: 'slide', progress: p });
    if (p >= 0.99) run('pass', e.currentTarget);
  }
  const note =
    phase === 'pedal'
      ? state.rows.length
        ? copy.next
        : copy.first
      : phase === 'open'
        ? copy.open
        : phase === 'crossed'
          ? copy.passed
          : phase === 'loose'
            ? copy.loose
            : phase === 'passing'
              ? copy.passing
              : phase === 'beating'
                ? copy.beating
                : phase === 'unpick'
                  ? copy.rewind
                  : ready
                    ? copy.ready
                    : copy.festival;
  return (
    <section
      ref={root}
      className="ribbon-loom"
      data-ribbon-loom=""
      data-loom-phase={phase}
      data-loom-count={state.rows.length}
      data-loom-side={state.side}
      data-loom-lift={state.pedal ?? 'none'}
      data-loom-ribbon={state.ribbon}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="loom-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {festivalOpen ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="loom-home"
          aria-label={copy.home}
          data-loom-action="home"
          onClick={onHome}
        >
          <Icon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="loom-picture">
        <img
          data-loom-art=""
          src={festivalOpen ? festival : workshop}
          alt={festivalOpen ? copy.festival : ''}
          draggable={false}
        />
        <svg
          className="loom-overlay"
          data-loom-track=""
          viewBox="0 0 600 400"
          aria-hidden="true"
        >
          {festivalOpen ? (
            <g data-loom-mount="" transform="translate(251 185) scale(.84)">
              <path
                d="M7-96v-16q2-9 7 0v16m228 0v-16q2-9 7 0v16"
                fill="none"
                stroke="#604d3b"
                strokeWidth="5"
              />
              <path
                d="M7-96v-16q2-9 7 0v16m228 0v-16q2-9 7 0v16"
                fill="none"
                stroke="#f5d399"
                strokeWidth="2.8"
              />
              <Flag rows={state.rows} fringe />
            </g>
          ) : (
            <Workshop state={state} animation={animation} />
          )}
        </svg>
        {!festivalOpen && !ready && (
          <button
            type="button"
            ref={scene}
            className="loom-scene"
            data-loom-scene=""
            aria-label={copy.scene}
            aria-disabled={phase !== 'open'}
            tabIndex={phase === 'open' ? 0 : -1}
            onPointerDown={down}
            onPointerMove={slide}
            onPointerUp={release}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onKeyDown={keys}
            onClick={(e) => {
              if (phase === 'open' && e.detail === 0)
                run('pass', e.currentTarget);
            }}
          />
        )}
      </div>
      {!ready && !festivalOpen && (
        <div className="loom-tools">
          <div
            className="loom-pedals"
            role="group"
            aria-label={copy.feet}
            data-loom-cue={phase === 'pedal'}
          >
            {pedals.map((pedal) => (
              <Press
                key={pedal}
                data-loom-pedal={pedal}
                aria-pressed={state.pedal === pedal}
                aria-disabled={!selectable}
                aria-label={pedal === 'sun' ? copy.sunPedal : copy.moonPedal}
                press={(from) => {
                  if (selectable) {
                    focus.current = from;
                    act({ type: 'pedal', pedal });
                  }
                }}
              >
                <svg viewBox="0 0 44 31" aria-hidden="true">
                  <path
                    d="m7 25 6-20h19l4 20-2 3H8Z"
                    fill={pedal === 'sun' ? '#c29861' : '#879c9d'}
                    stroke="#684e38"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <g transform="translate(22 16)">
                    <PedalMark pedal={pedal} />
                  </g>
                </svg>
              </Press>
            ))}
          </div>
          <div className="loom-yarns" role="group" aria-label={copy.inks}>
            {ribbons.map((ribbon) => (
              <Press
                key={ribbon}
                data-loom-yarn={ribbon}
                aria-label={copy[ribbon]}
                aria-pressed={state.ribbon === ribbon}
                aria-disabled={!selectable}
                press={() => {
                  if (selectable) act({ type: 'ribbon', ribbon });
                }}
              >
                <svg viewBox="0 0 39 30" aria-hidden="true">
                  <path
                    d="M2 6q14-5 34 0v18q-15-5-34 0Z"
                    fill={ink[ribbon]}
                    stroke="#69543e"
                    strokeWidth="1.7"
                  />
                  <g transform="translate(19 14) scale(.91)">
                    <Motif ribbon={ribbon} />
                  </g>
                </svg>
              </Press>
            ))}
          </div>
        </div>
      )}
      <div className="loom-foot">
        <p role="status" aria-atomic="true">
          {note}
          <span className="loom-spoken">
            {' '}
            {state.rows.length} / {lastRow}.
          </span>
        </p>
        <div className="loom-actions">
          {phase === 'open' && (
            <Press
              data-loom-action="pass"
              data-loom-cue="true"
              press={(from) => run('pass', from)}
            >
              <Icon kind="pass" reverse={state.side === 'right'} />
              {copy.pass}
            </Press>
          )}
          {phase === 'crossed' && (
            <Press
              data-loom-action="beat"
              data-loom-cue="true"
              press={(from) => run('beat', from)}
            >
              <Icon kind="beat" />
              {copy.beat}
            </Press>
          )}
          {phase === 'loose' && (
            <Press
              data-loom-action="unpick"
              data-loom-cue="true"
              press={(from) => run('unpick', from)}
            >
              <Icon kind="unpick" />
              {copy.unpick}
            </Press>
          )}
          {ready && (
            <Press
              data-loom-action="raise"
              data-loom-cue="true"
              press={() => act({ type: 'raise' })}
            >
              <Icon kind="raise" />
              {copy.raise}
            </Press>
          )}
          {festivalOpen && (
            <Press
              data-loom-action="replay"
              press={() => act({ type: 'replay' })}
            >
              <Icon kind="replay" />
              {copy.replay}
            </Press>
          )}
        </div>
      </div>
    </section>
  );
}
