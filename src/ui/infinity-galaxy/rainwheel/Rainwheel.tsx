import { useEffect, useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import cottage from './cottage.webp';
import pond from './pond.webp';
import { rainwheelCopy } from './copy';
import { guideWater, gutterSegment, opening, spout, waterRoute } from './water';
import type { Gutter, Tilt, WaterState } from './water';
import './rainwheel.css';

const flowTime = 1550;

function Picture({ kind }: { kind: 'home' | 'release' | 'replay' | 'tip' }) {
  return (
    <svg
      viewBox="0 0 40 36"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'home' && (
        <>
          <path
            d="m3 8 11-5 12 5 11-5v24l-11 5-12-5-11 5Z"
            fill="#f3ddb0"
            stroke="#514333"
            strokeWidth="2"
          />
          <path d="M14 4v22m12-17v22" stroke="#b48b60" strokeWidth="1.6" />
          <path
            d="m7 21 5-7 8 3 12-6"
            stroke="#497b61"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
        </>
      )}
      {kind === 'release' && (
        <>
          <path
            d="M16 3C14 9 6 16 6 22a10 10 0 0 0 20 0c0-6-8-13-10-19Z"
            fill="#8adcea"
            stroke="#204a61"
            strokeWidth="2.2"
          />
          <path d="M11 22c0 3 2 5 4 5" stroke="#fff9d8" />
          <path d="M32 9v17m-5-5 5 6 5-6" />
        </>
      )}
      {kind === 'tip' && (
        <path d="M7 25C8 10 22 6 32 14m-1-8 2 9-9 2M8 29l22-7" />
      )}
      {kind === 'replay' && (
        <path d="M32 13C27 3 11 3 7 15c-5 15 16 24 24 12m2-23v10H22" />
      )}
    </svg>
  );
}

function Channel({ name, tilt }: { name: Gutter; tilt: Tilt }) {
  const { left, right } = gutterSegment(name, tilt);
  const line = { x1: left.x, y1: left.y, x2: right.x, y2: right.y };
  const cx = (left.x + right.x) / 2;
  const cy = (left.y + right.y) / 2;
  return (
    <g strokeLinecap="round">
      <path
        d={`M${cx - 16} ${cy + 29}l16-30 16 30Z`}
        fill="#855739"
        stroke="#543e2c"
        strokeWidth="3"
      />
      <line
        {...line}
        transform="translate(0 6)"
        stroke="#4f382a"
        strokeWidth="14"
      />
      <line
        {...line}
        transform="translate(0 6)"
        stroke="#b97742"
        strokeWidth="9"
      />
      <line
        {...line}
        data-rain-gutter={name}
        stroke="#67472f"
        strokeWidth="8"
      />
      <line {...line} stroke="#f3ce88" strokeWidth="3" />
      <circle
        cx={cx}
        cy={cy + 10}
        r="5"
        stroke="#5b452c"
        strokeWidth="2"
        fill="#e1b45c"
      />
    </g>
  );
}

function Wheel({ state }: { state: WaterState }) {
  const turning = state.phase === 'wheel';
  return (
    <g data-rain-wheel="" data-turning={turning} transform="translate(292 310)">
      <path
        d="M-18 46 0-3l19 49m-46 1h55"
        fill="#9e6843"
        stroke="#563f2d"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <g
        className="rainwheel-paddles"
        transform={turning || state.round === 2 ? 'rotate(27)' : undefined}
      >
        <circle r="27" fill="#c59658" stroke="#644932" strokeWidth="4" />
        <circle r="20" fill="#584c3d" stroke="#dfae67" strokeWidth="3" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d="M0 0v-26" stroke="#d8a560" strokeWidth="5" />
            <path
              d="m-4-25-3-11 15-2 2 10Z"
              fill={turning ? '#80d8df' : '#bf7b42'}
              stroke="#64432e"
              strokeWidth="2.6"
            />
          </g>
        ))}
        <circle r="6" stroke="#67492f" strokeWidth="3" fill="#ffd784" />
      </g>
      {turning && (
        <g fill="#4caec5" stroke="#eefcfc" strokeWidth="2">
          <path d="M-35-6q-18-16-16-1 2 6 16 1Zm10 32q-18 0-15 9 6 7 15-9Zm51-8q15-9 17-2 1 7-17 2Z" />
        </g>
      )}
    </g>
  );
}

function Water({ state }: { state: WaterState }) {
  const { points } = waterRoute(state);
  const source = spout(state.round);
  const end = points[points.length - 1] ?? source;
  const aiming = state.phase === 'aim';
  const inFlight = state.phase === 'flow';
  const position = aiming || inFlight ? source : end;
  const trace = useRef<SVGPolylineElement>(null);
  const drop = useRef<SVGCircleElement>(null);
  useLayoutEffect(() => {
    if (!inFlight || !trace.current || !drop.current) return;
    const line = trace.current;
    const bead = drop.current;
    const length = line.getTotalLength();
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      Boolean(line.closest('[data-motion="off"]'));
    const start = performance.now();
    let frame = 0;
    function advance(now: number) {
      const progress = Math.max(0, Math.min(1, (now - start) / flowTime));
      const fraction = reduced ? Math.floor(progress * 4) / 4 : progress;
      const point = line.getPointAtLength(length * fraction);
      bead.setAttribute('cx', String(point.x));
      bead.setAttribute('cy', String(point.y));
      line.style.strokeDashoffset = String(1 - fraction);
      if (progress < 1) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [inFlight]);
  return (
    <>
      {!aiming && (
        <polyline
          ref={trace}
          data-rain-trace=""
          points={points.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke="#238eae"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1"
          strokeDasharray={inFlight ? '1 1' : undefined}
          strokeDashoffset={inFlight ? 1 : undefined}
        />
      )}
      {state.phase === 'puddle' && (
        <g fill="#80cbd3" stroke="#326f87" strokeWidth="2.3">
          <path
            d={`M${end.x - 26} 343q-6-4 6-7 8-2 13-1 9-4 18 2 13-2 17 4c3 7-40 9-54 2Z`}
          />
          <path d={`M${end.x - 19} 331l-5-5m44 5 5-6`} strokeWidth="3.5" />
        </g>
      )}
      <circle
        ref={drop}
        data-rain-drop=""
        cx={position.x}
        cy={position.y}
        r={aiming ? 6.7 : 6}
        fill="#67d5ec"
        stroke="#164e68"
        strokeWidth="2.4"
      />
    </>
  );
}

function Roof({
  state,
  description,
}: {
  state: WaterState;
  description: string;
}) {
  return (
    <svg
      className="rainwheel-track"
      viewBox="0 0 600 400"
      role="img"
      aria-label={description}
    >
      {([1, 2] as const).map((round) => {
        const { x } = spout(round);
        const live = round === state.round;
        return (
          <g key={round} transform={`translate(${x} 0)`} strokeLinejoin="round">
            <path
              d="M-30 35h26q9 0 9 10v9h-11v-8h-24Z"
              fill={live ? '#79b6ba' : '#9a8b71'}
              stroke="#4b4639"
              strokeWidth="3.3"
            />
            <path
              d="M-31 34v12m17-11v10m8 8H6"
              stroke="#e5c181"
              strokeWidth="4"
            />
          </g>
        );
      })}
      <Channel name="upper" tilt={state.upper} />
      <Channel name="lower" tilt={state.lower} />
      <Wheel state={state} />
      <Water state={state} />
    </svg>
  );
}

export function Rainwheel({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(guideWater, opening);
  const copy = rainwheelCopy(locale);
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const keyboardRelease = useRef<HTMLButtonElement>(null);
  const canAim = state.phase === 'aim' || state.phase === 'puddle';
  const complete = state.phase === 'pond';
  const cue = canAim ? waterRoute(state).cue : undefined;
  const notes = {
    aim:
      cue === 'release'
        ? copy.ready
        : cue === 'upper'
          ? copy.upperHint
          : copy.lowerHint,
    flow: copy.flowing,
    puddle: cue === 'upper' ? copy.puddleUpper : copy.puddleLower,
    wheel: state.round === 1 ? copy.wheel : copy.gate,
    pond: copy.pond,
  };
  useEffect(() => {
    if (state.phase !== 'flow' && state.phase !== 'wheel') return;
    const flow = state.phase === 'flow';
    const timer = window.setTimeout(
      () => act(flow ? 'arrive' : 'finish'),
      flow ? flowTime + 80 : 2100,
    );
    return () => window.clearTimeout(timer);
  }, [state.phase]);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [complete, state.round]);
  useLayoutEffect(() => {
    const release = keyboardRelease.current;
    if (
      state.phase === 'puddle' &&
      release &&
      document.activeElement === release
    ) {
      release
        .closest('[data-rainwheel]')
        ?.querySelector<HTMLButtonElement>('[data-rain-cue="true"]')
        ?.focus();
    }
  }, [state.phase]);
  return (
    <section
      className="rainwheel"
      data-rainwheel=""
      data-rain-round={state.round}
      data-rain-phase={state.phase}
      data-rain-upper={state.upper}
      data-rain-lower={state.lower}
      lang={locale}
      aria-labelledby={titleId}
    >
      <header className="rainwheel-head">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {complete ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="rainwheel-home"
          data-rain-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Picture kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="rainwheel-stage">
        <img
          data-rain-art=""
          src={complete ? pond : cottage}
          alt={complete ? copy.pond : ''}
          draggable={false}
        />
        {!complete && (
          <>
            <Roof
              state={state}
              description={state.round === 1 ? copy.roof : copy.secondRoof}
            />
            {(['upper', 'lower'] as const).map((name) => (
              <button
                type="button"
                key={name}
                className="rainwheel-hinge"
                data-rain-action={name}
                data-rain-cue={cue === name}
                aria-label={`${copy[name]} (${copy[state[name]]})`}
                aria-disabled={!canAim}
                onClick={() => act(name)}
              >
                <span>
                  <Picture kind="tip" />
                </span>
              </button>
            ))}
          </>
        )}
      </div>
      <div className="rainwheel-foot">
        <p role="status" aria-atomic="true">
          {notes[state.phase]}
        </p>
        {complete ? (
          <button
            type="button"
            data-rain-action="replay"
            onClick={() => act('replay')}
          >
            <Picture kind="replay" />
            {copy.replay}
          </button>
        ) : (
          <button
            type="button"
            data-rain-action="release"
            data-rain-cue={cue === 'release'}
            aria-disabled={!canAim}
            onClick={(event) => {
              if (!canAim) return;
              keyboardRelease.current =
                event.detail === 0 ? event.currentTarget : null;
              act('release');
            }}
          >
            <Picture kind="release" />
            {copy.release}
          </button>
        )}
      </div>
    </section>
  );
}
