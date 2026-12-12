import { useEffect, useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import workshop from './workshop.webp';
import breeze from './breeze.webp';
import pieces from './pieces.webp';
import {
  canTravel,
  craneCue,
  deckTop,
  deckY,
  hookAt,
  hooks,
  hookY,
  isHoisting,
  opening,
  raisedY,
  workCrane,
} from './crane';
import type { CraneState, Piece } from './crane';
import { chimesCopy } from './copy';
import './harbour-chimes.css';

const hoistTime = 590;
const cells: Record<Piece, number> = {
  triangle: 0,
  bell: 1,
  tube: 2,
  float: 3,
};
const eyeY: Record<Piece, number> = {
  triangle: 0.14,
  bell: 0.13,
  tube: 0.1,
  float: 0.04,
};
const sunrisePegs = [
  { x: 35.55, y: 21.5, lean: -7 },
  { x: 55.92, y: 20.6, lean: 6 },
  { x: 74.41, y: 19.2, lean: -4 },
] as const;
function PaintedPiece({
  kind,
  x,
  y,
  location,
  size = 60,
}: {
  kind: Piece;
  x: number;
  y: number;
  location: 'deck' | 'load' | 'rack';
  size?: number;
}) {
  return (
    <g
      data-chime-piece={kind}
      data-chime-location={location}
      transform={`translate(${x} ${y})`}
    >
      <svg
        data-chime-paint=""
        x={-size / 2}
        y={-size * eyeY[kind]}
        width={size}
        height={size}
        viewBox={`${cells[kind] * 240} 0 240 240`}
      >
        <image href={pieces} width="960" height="240" />
      </svg>
      {kind !== 'float' && (
        <circle
          data-chime-eye={kind}
          r={size * 0.038}
          fill="none"
          stroke="#a8ada5"
          strokeWidth={size * 0.012}
        />
      )}
    </g>
  );
}
function Magnet({ onCrane = false }: { onCrane?: boolean }) {
  return (
    <g data-chime-magnet={onCrane ? '' : undefined} strokeLinejoin="round">
      <circle cy="-22" r="4" fill="none" stroke="#464947" strokeWidth="3" />
      <path
        d="M-12 0v-12a12 12 0 0 1 24 0V0H5v-12a5 5 0 0 0-10 0V0Z"
        fill="#c85a45"
        stroke="#493f35"
        strokeWidth="2.2"
      />
      <path
        d="M-12-5h7v5h-7Zm17 0h7v5H5Z"
        fill="#cfdbd4"
        stroke="#4d5852"
        strokeWidth="1.5"
      />
      <path
        d="M-9-13c0-5 4-9 9-9"
        fill="none"
        stroke="#e8a175"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </g>
  );
}
function Rack({
  state,
  hint,
}: {
  state: CraneState;
  hint: number | undefined;
}) {
  return (
    <g strokeLinejoin="round">
      <path
        d="m391 343 4-141h8l2 140m160 1 2-143h8l4 143"
        stroke="#594d39"
        strokeWidth="3"
        fill="#b3976c"
      />
      <path
        d="m386 197 196-2 1 11-195 2Z"
        fill="#b58a57"
        stroke="#584733"
        strokeWidth="3"
      />
      <path
        d="m402 204 23 1m82-5 43-1"
        stroke="#e3c18d"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {hooks.map((x, index) => (
        <g
          key={x}
          transform={`translate(${x * 6} ${hookY * 4})`}
          data-chime-hook={index}
          data-chime-occupied={Boolean(state.rack[index])}
        >
          {hint === index && (
            <g data-chime-hook-hint="" data-chime-cue="true" fill="none">
              <ellipse
                cx="3"
                cy="-2"
                rx="14"
                ry="12"
                stroke="#584423"
                strokeWidth="5"
              />
              <ellipse
                cx="3"
                cy="-2"
                rx="14"
                ry="12"
                stroke="#ffe18b"
                strokeWidth="3"
              />
            </g>
          )}
          <path
            d="M0-18v11c0 12 11 8 8 0"
            fill="none"
            stroke="#5b4b34"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M0-18v11c0 9 9 8 8 1"
            fill="none"
            stroke="#e3b65f"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cy="-18" r="2.5" fill="#5a4531" />
        </g>
      ))}
      {state.rack.map(
        (kind, index) =>
          kind && (
            <PaintedPiece
              key={kind}
              kind={kind}
              location="rack"
              x={(hooks[index] ?? 0) * 6}
              y={hookY * 4}
            />
          ),
      )}
    </g>
  );
}
function Trolley({ state }: { state: CraneState }) {
  const wire = useRef<SVGLineElement>(null),
    head = useRef<SVGGElement>(null);
  const down = state.phase === 'lowering' || state.phase === 'placing';
  const moving = isHoisting(state.phase);
  const finalHeight = 4 * (down ? state.contactY : raisedY);
  useLayoutEffect(() => {
    const rope = wire.current,
      carriage = head.current;
    if (!rope || !carriage) return;
    function setHeight(height: number) {
      rope?.setAttribute('y2', String(height - 24));
      carriage?.setAttribute('transform', `translate(0 ${height})`);
    }
    if (
      !moving ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      carriage.closest('[data-motion="off"]')
    ) {
      setHeight(finalHeight);
      return;
    }
    const startHeight = 4 * (down ? raisedY : state.contactY),
      start = performance.now();
    setHeight(startHeight);
    let frame = 0;
    function advance(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / (hoistTime - 150)));
      const eased = t * t * (3 - 2 * t);
      setHeight(startHeight + (finalHeight - startHeight) * eased);
      if (t < 1) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [moving, down, finalHeight, state.contactY]);
  return (
    <g data-chime-trolley="" transform={`translate(${state.x * 6} 0)`}>
      {canTravel(state.phase) && (
        <line
          y1={raisedY * 4 + 7}
          y2={330}
          stroke="#fff4cc"
          strokeOpacity=".7"
          strokeWidth="2"
          strokeDasharray="3 7"
        />
      )}
      <path
        d="m-17 57 34-.5 3 19-40 1Z"
        fill="#d9a64e"
        stroke="#604a32"
        strokeWidth="3"
      />
      <circle
        cx="-10"
        cy="61"
        r="5"
        fill="#586361"
        stroke="#ead1a2"
        strokeWidth="2"
      />
      <circle
        cx="10"
        cy="61"
        r="5"
        fill="#586361"
        stroke="#ead1a2"
        strokeWidth="2"
      />
      <circle cy="75" r="6" fill="#89968c" stroke="#424c46" strokeWidth="2.6" />
      <line
        data-chime-wire=""
        ref={wire}
        x1="0"
        x2="0"
        y1="79"
        y2={finalHeight - 24}
        stroke="#484e49"
        strokeWidth="3"
      />
      <g ref={head} transform={`translate(0 ${finalHeight})`}>
        <Magnet onCrane />
        {state.load && (
          <PaintedPiece kind={state.load} location="load" x={0} y={0} />
        )}
      </g>
    </g>
  );
}
function Workshop({
  state,
  hint,
}: {
  state: CraneState;
  hint: number | undefined;
}) {
  return (
    <svg className="chime-overlay" viewBox="0 0 600 400" aria-hidden="true">
      <Rack state={state} hint={hint} />
      {state.deck.map((item) => (
        <PaintedPiece
          key={item.piece}
          kind={item.piece}
          location="deck"
          x={item.x * 6}
          y={deckY(item.level) * 4}
        />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="m117 66 8-32m435 31-4-31" stroke="#564d3a" strokeWidth="7" />
        <path d="m117 66 8-32m435 31-4-31" stroke="#bd9b74" strokeWidth="3" />
        <path
          data-chime-rail=""
          d="M111 67h461"
          stroke="#465653"
          strokeWidth="9"
        />
        <path d="M111 64.5h461" stroke="#b6c8c0" strokeWidth="3" />
      </g>
      <Trolley state={state} />
    </svg>
  );
}
function Wind({ state }: { state: CraneState }) {
  return (
    <svg className="chime-overlay" viewBox="0 0 600 400" aria-hidden="true">
      {sunrisePegs.map((peg, index) => {
        const kind = state.rack[index];
        return (
          kind && (
            <g key={kind} transform={`translate(${peg.x * 6} ${peg.y * 4})`}>
              <g
                className={'chime-sway chime-sway-' + index}
                transform={`rotate(${peg.lean})`}
              >
                <PaintedPiece
                  kind={kind}
                  location="rack"
                  x={0}
                  y={0}
                  size={126}
                />
              </g>
            </g>
          )
        );
      })}
    </svg>
  );
}
function Icon({
  kind,
}: {
  kind: 'left' | 'right' | 'lower' | 'release' | 'breeze' | 'home' | 'replay';
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {(kind === 'left' || kind === 'right') && (
        <path
          transform={kind === 'left' ? 'rotate(180 20 17)' : undefined}
          d="M6 17h27m-9-9 9 9-9 9"
        />
      )}
      {(kind === 'lower' || kind === 'release') && (
        <>
          <g transform="translate(15 23) scale(.8)">
            <Magnet />
          </g>
          <path
            d={
              kind === 'lower'
                ? 'M33 8v17m-5-5 5 5 5-5'
                : 'M33 4v13m-4-4 4 4 4-4'
            }
            strokeWidth="2.5"
          />
          {kind === 'release' && (
            <path
              d="m17 24 3 3m0-4 3 1m9-3-7 9h14Z"
              fill="#d4ae62"
              stroke="#664d36"
              strokeWidth="1.8"
            />
          )}
        </>
      )}
      {kind === 'breeze' && (
        <>
          <path
            d="M3 19q7-11 16-6t16-6M6 25q9-9 15-3t13-2M3 9q6 0 9-4"
            stroke="#407a80"
          />
          <path
            d="M26 7q-2-6 7-6 1 7-7 6Z"
            fill="#8faf72"
            stroke="#477457"
            strokeWidth="1.3"
          />
        </>
      )}
      {kind === 'home' && (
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
      {kind === 'replay' && (
        <path d="M32 12C24-1 7 4 8 18s19 18 25 5m0-19v9H23" />
      )}
    </svg>
  );
}

function CraneButton({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { press: () => void }) {
  const touch = useRef<number | null>(null);
  const handledTouch = useRef(false);
  return (
    <button
      {...props}
      type="button"
      onPointerDown={(event) => {
        handledTouch.current = false;
        touch.current =
          event.pointerType === 'touch' && event.isPrimary
            ? event.pointerId
            : null;
      }}
      onPointerCancel={() => {
        touch.current = null;
      }}
      onPointerUp={(event) => {
        if (touch.current !== event.pointerId) return;
        touch.current = null;
        handledTouch.current = true;
        const { left, right, top, bottom } =
          event.currentTarget.getBoundingClientRect();
        if (
          event.clientX >= left &&
          event.clientX <= right &&
          event.clientY >= top &&
          event.clientY <= bottom
        )
          press();
      }}
      onClick={(event) => {
        // Chromium can suppress the click following a fast rail swipe. Touch already ran on release.
        if (event.detail === 0 || !handledTouch.current) press();
        handledTouch.current = false;
      }}
    />
  );
}

export function HarbourChimes({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(workCrane, opening);
  const id = useId(),
    copy = chimesCopy(locale);
  const heading = useRef<HTMLHeadingElement>(null),
    breezeButton = useRef<HTMLButtonElement>(null);
  const pointer = useRef<number | null>(null);
  const ready = state.phase === 'ready',
    sunrise = state.phase === 'sunrise';
  const travel = canTravel(state.phase);
  const peg = hookAt(state.x),
    nearby = deckTop(state.deck, state.x);
  const hanging = state.rack[peg];
  const cue = craneCue(state);
  const above =
    state.load && peg >= 0
      ? hanging
        ? copy[hanging]
        : copy.hook
      : nearby
        ? copy[nearby.piece]
        : copy.deck;
  const count = state.rack.filter(Boolean).length;
  const command = state.load ? 'release' : 'lower';
  const messages = {
    start: copy.start,
    caught: copy.carry,
    empty: copy.empty,
    float: copy.floatMiss,
    dropped: copy.dropped,
    occupied: copy.occupied,
    hung: copy.hung,
  };
  const note = sunrise
    ? copy.sunrise
    : ready
      ? copy.ready
      : state.phase === 'lowering'
        ? copy.lowering
        : state.phase === 'placing'
          ? copy.placing
          : state.phase === 'lifting' && state.load
            ? copy.lifting
            : messages[state.result];
  useEffect(() => {
    if (!isHoisting(state.phase)) return;
    const timer = window.setTimeout(() => act({ type: 'advance' }), hoistTime);
    return () => window.clearTimeout(timer);
  }, [state.phase]);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [sunrise]);
  useLayoutEffect(() => {
    if (ready) breezeButton.current?.focus();
  }, [ready]);
  function aim(event: PointerEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    act({ type: 'point', x: ((event.clientX - rect.left) * 100) / rect.width });
  }
  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!travel || pointer.current !== null || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = event.pointerId;
    aim(event);
  }
  function end(event: PointerEvent<HTMLButtonElement>) {
    if (pointer.current === event.pointerId) pointer.current = null;
  }
  function arrow(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if ((event.target as HTMLElement).closest('[data-chime-action="home"]'))
      return;
    event.preventDefault();
    event.stopPropagation();
    act({ type: event.key === 'ArrowLeft' ? 'left' : 'right' });
  }
  return (
    <section
      className="harbour-chimes"
      data-harbour-chimes=""
      data-chime-phase={state.phase}
      data-chime-result={state.result}
      data-chime-x={state.x}
      data-chime-load={state.load ?? ''}
      data-chime-count={count}
      lang={locale}
      aria-labelledby={id}
      onKeyDown={arrow}
    >
      <header className="chime-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {sunrise ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="chime-home"
          data-chime-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Icon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="chime-picture">
        {sunrise ? (
          <>
            <img
              data-chime-art=""
              src={breeze}
              alt={copy.sunrise}
              draggable={false}
            />
            <Wind state={state} />
          </>
        ) : (
          <button
            type="button"
            className="chime-scene"
            data-chime-scene=""
            aria-label={copy.scene}
            aria-keyshortcuts="ArrowLeft ArrowRight Enter Space"
            aria-disabled={!travel}
            onPointerDown={start}
            onPointerMove={(e) => {
              if (pointer.current === e.pointerId) aim(e);
            }}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            onClick={(e) => {
              if (e.detail === 0) act({ type: 'magnet' });
            }}
          >
            <img data-chime-art="" src={workshop} alt="" draggable={false} />
            <Workshop
              state={state}
              hint={typeof cue === 'number' ? cue : undefined}
            />
          </button>
        )}
      </div>
      {!ready && !sunrise && (
        <div className="chime-controls">
          <div className="chime-arrows">
            {(['left', 'right'] as const).map((direction) => (
              <CraneButton
                key={direction}
                data-chime-action={direction}
                aria-label={copy[direction]}
                aria-disabled={!travel}
                press={() => act({ type: direction })}
              >
                <Icon kind={direction} />
              </CraneButton>
            ))}
          </div>
          <CraneButton
            data-chime-action="magnet"
            data-chime-command={command}
            data-chime-cue={cue === 'magnet'}
            aria-label={copy[command]}
            aria-disabled={!travel}
            press={() => act({ type: 'magnet' })}
          >
            <Icon kind={command} />
            <span>{copy[command]}</span>
          </CraneButton>
        </div>
      )}
      <div className="chime-foot">
        <p role="status" aria-atomic="true">
          {note}
          {travel && <span className="chime-spoken"> {copy.over(above)}</span>}
        </p>
        {ready && (
          <button
            type="button"
            ref={breezeButton}
            data-chime-action="breeze"
            data-chime-cue="true"
            onClick={(e) => {
              e.currentTarget.dispatchEvent(
                new CustomEvent('galaxy-cue', {
                  bubbles: true,
                  detail: 'finish',
                }),
              );
              act({ type: 'breeze' });
            }}
          >
            <Icon kind="breeze" />
            {copy.breeze}
          </button>
        )}
        {sunrise && (
          <button
            type="button"
            data-chime-action="replay"
            onClick={() => act({ type: 'replay' })}
          >
            <Icon kind="replay" />
            {copy.replay}
          </button>
        )}
      </div>
    </section>
  );
}
