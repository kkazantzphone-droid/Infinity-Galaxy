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
  aimStep,
  aimThrough,
  ballAt,
  farY,
  launch,
  maxAim,
  minAim,
  opening,
  pins,
  playAlley,
} from './bowling';
import type { AlleyState, Point } from './bowling';
import { pineconeCopy } from './copy';
import lane from './lane.webp';
import festival from './festival.webp';
import pieces from './pieces.webp';
import './pinecone-alley.css';

const travelTime = 960;
const tipDuration = 0.2;
const cellSize = 240;

function Sprite({
  cell,
  x,
  y,
  size,
}: {
  cell: 0 | 1 | 2;
  x: number;
  y: number;
  size: number;
}) {
  return (
    <svg
      data-pine-sprite={cell}
      x={x}
      y={y}
      width={size}
      height={size}
      viewBox={`${cell * cellSize} 0 ${cellSize} ${cellSize}`}
      overflow="hidden"
    >
      <image href={pieces} width={3 * cellSize} height={cellSize} />
    </svg>
  );
}

function Cone({
  index,
  base,
  state,
  time,
}: {
  index: number;
  base: Point;
  state: AlleyState;
  time: number;
}) {
  const settled = state.fallen.find((hit) => hit.pin === index);
  const contact =
    state.phase === 'rolling'
      ? state.hits.find((hit) => hit.pin === index)
      : undefined;
  const tipped = settled
    ? 1
    : contact
      ? Math.min(1, Math.max(0, (time - contact.at) / tipDuration))
      : 0;
  const side = settled?.side ?? contact?.side ?? 1;
  const size = 44 + (base.y - farY) * 0.084;
  const angle = side * 75 * tipped;
  const lying = tipped >= 1;
  return (
    <g
      data-pine-pin={index}
      data-pine-x={base.x}
      data-pine-y={base.y}
      data-pine-down={Boolean(settled || (contact && time >= contact.at))}
      data-pine-angle={angle}
      transform={`translate(${base.x} ${base.y})`}
    >
      <ellipse
        cx={side * tipped * size * 0.24}
        cy="1"
        rx={size * (0.23 + tipped * 0.18)}
        ry={size * 0.08}
        fill="#624a36"
        opacity=".36"
      />
      {lying ? (
        <g data-pine-fallen="" transform={`scale(${side} 1)`}>
          <Sprite
            cell={1}
            size={size}
            x={-size * 0.22}
            y={(-size * 192) / 240}
          />
        </g>
      ) : (
        <g data-pine-standing="" transform={`rotate(${angle})`}>
          <Sprite
            cell={0}
            size={size}
            x={-size * 0.5}
            y={(-size * 229) / 240}
          />
        </g>
      )}
    </g>
  );
}

function Chestnut({ point, progress }: { point: Point; progress: number }) {
  const size = 31 + (point.y - farY) * 0.063;
  return (
    <g
      data-pine-ball=""
      data-pine-x={point.x}
      data-pine-y={point.y}
      transform={`translate(${point.x} ${point.y})`}
    >
      <ellipse
        cy="1"
        rx={size * 0.34}
        ry={size * 0.095}
        fill="#503d30"
        opacity=".38"
      />
      <g
        transform={`translate(0 ${(-size * 107) / 240}) rotate(${progress * 610})`}
      >
        <Sprite cell={2} size={size} x={-size / 2} y={-size / 2} />
      </g>
    </g>
  );
}

function AimGuide({ aim, rest }: { aim: number; rest: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" opacity={rest ? 0.68 : 1}>
      <path
        d={`M${launch.x} ${launch.y}L${aim} ${farY}`}
        stroke="#5d4834"
        strokeWidth="5.4"
        opacity=".75"
      />
      <line
        data-pine-guide=""
        x1={launch.x}
        y1={launch.y}
        x2={aim}
        y2={farY}
        stroke={rest ? '#e7c99a' : '#fff1c0'}
        strokeWidth="3.3"
        strokeDasharray="2 8"
      />
      {!rest && (
        <g transform={`translate(${aim} ${farY})`}>
          <ellipse rx="9" ry="3.8" stroke="#755536" strokeWidth="4.5" />
          <ellipse rx="9" ry="3.8" stroke="#fff1bc" strokeWidth="2.1" />
        </g>
      )}
    </g>
  );
}

function Stage({ state, time }: { state: AlleyState; time: number }) {
  const moving = state.phase === 'rolling';
  const resting = state.phase === 'result' || state.phase === 'ready';
  const t = moving ? Math.min(1, time) : resting ? 1 : 0;
  const point = ballAt(state.aim, t);
  // Draw from the far edge forward so the nut passes behind each pin after contact.
  const items = pins.map((base, index) => ({
    id: index,
    y: base.y,
    icon: (
      <Cone key={index} index={index} base={base} state={state} time={time} />
    ),
  }));
  const chestnut = <Chestnut key="nut" point={point} progress={t} />;
  items.push({ id: -1, y: point.y, icon: chestnut });
  return (
    <svg
      data-pine-track=""
      className="pine-overlay"
      viewBox="0 0 600 400"
      aria-hidden="true"
    >
      <ellipse
        cx={launch.x}
        cy={launch.y}
        rx="24"
        ry="8"
        fill="none"
        stroke="#805e43"
        strokeWidth="3"
        opacity=".8"
      />
      <AimGuide aim={state.aim} rest={resting || moving} />
      {items.sort((a, b) => a.y - b.y || a.id - b.id).map((item) => item.icon)}
      {resting &&
        state.hits.map((hit) => (
          <g
            key={hit.pin}
            data-pine-contact={hit.pin}
            transform={`translate(${pins[hit.pin]?.x ?? 0} ${(pins[hit.pin]?.y ?? 0) - 5})`}
            strokeLinecap="round"
            fill="none"
          >
            <path
              d="m-12-10-4-3m10-4-2-5m13 5 3-4"
              stroke="#786044"
              strokeWidth="4"
            />
            <path
              d="m-12-10-4-3m10-4-2-5m13 5 3-4"
              stroke="#ffe8a3"
              strokeWidth="2"
            />
          </g>
        ))}
    </svg>
  );
}

function Icon({
  kind,
}: {
  kind: 'home' | 'left' | 'right' | 'roll' | 'bell' | 'replay';
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 34"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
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
      {(kind === 'left' || kind === 'right') && (
        <g
          transform={
            kind === 'right' ? 'translate(40 0) scale(-1 1)' : undefined
          }
        >
          <path d="M34 22Q22 21 9 10m2 12L8 9l13 1" strokeWidth="3.3" />
        </g>
      )}
      {kind === 'roll' && (
        <>
          <path d="m4 10 8 1m-9 5 7 1m-6 5 4 1" stroke="#715337" />
          <path
            d="M15 22q-5-10 5-15l7-1q8 6 7 13-1 8-11 9Z"
            fill="#a8673b"
            stroke="#65432c"
            strokeWidth="2"
          />
          <path
            d="M16 21q9 7 17-3-1 10-10 10-5-1-7-7Z"
            fill="#e1ae6c"
            stroke="#835130"
            strokeWidth="1.5"
          />
          <path d="m4 28 8 1" stroke="#715337" />
        </>
      )}
      {kind === 'bell' && (
        <>
          <path
            d="M9 22q4-3 4-9a7 7 0 0 1 14 0q1 7 4 9l2 3H7Z"
            fill="#e4af53"
            stroke="#715036"
            strokeWidth="2"
          />
          <path
            d="M17 28q3 4 6 0m-4-23V3h3v2m11 1 3-2m-2 7 3-.8"
            stroke="#735236"
          />
        </>
      )}
      {kind === 'replay' && (
        <path d="M32 12C24-1 7 4 8 18s19 18 25 5m0-19v9H23" />
      )}
    </svg>
  );
}

function LaneControl({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  press: (keyboardFrom: HTMLButtonElement | null) => void;
}) {
  const touch = useRef<number | null>(null);
  const released = useRef(false);
  return (
    <button
      {...props}
      type="button"
      onPointerDown={(event) => {
        released.current = false;
        touch.current =
          event.isPrimary && event.pointerType === 'touch'
            ? event.pointerId
            : null;
      }}
      onPointerCancel={(event) => {
        if (event.pointerId !== touch.current) return;
        touch.current = null;
        released.current = true;
      }}
      onPointerUp={(event) => {
        if (event.pointerId !== touch.current) return;
        touch.current = null;
        released.current = true;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX >= box.left &&
          event.clientX <= box.right &&
          event.clientY >= box.top &&
          event.clientY <= box.bottom
        )
          press(null);
      }}
      onClick={(event) => {
        // A quick swipe on the lane can suppress the following tap's synthesized click.
        if (event.detail === 0) press(event.currentTarget);
        else if (!released.current) press(null);
        released.current = false;
      }}
    />
  );
}

export function PineconeAlley({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(playAlley, opening);
  const [time, setTime] = useState(0);
  const id = useId(),
    copy = pineconeCopy(locale);
  const heading = useRef<HTMLHeadingElement>(null),
    bell = useRef<HTMLButtonElement>(null);
  const laneButton = useRef<HTMLButtonElement>(null),
    keyboardRoll = useRef<HTMLElement | null>(null);
  const drag = useRef<number | null>(null);
  const rolling = state.phase === 'rolling',
    festivalOpen = state.phase === 'festival',
    ready = state.phase === 'ready';
  const canAim = state.phase === 'aim' || state.phase === 'result';
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [festivalOpen]);
  useLayoutEffect(() => {
    if (
      ready &&
      keyboardRoll.current &&
      (document.activeElement === keyboardRoll.current ||
        !keyboardRoll.current.isConnected)
    )
      bell.current?.focus();
    if (!rolling) keyboardRoll.current = null;
  }, [ready, rolling]);
  useEffect(() => {
    if (!rolling) return;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      laneButton.current?.closest('[data-motion="off"]');
    let frame = 0,
      timer = 0;
    if (reduced) {
      // The guide stays visible. Show the start, mid-lane and far edge in order.
      timer = window.setTimeout(() => {
        setTime(0.56);
        timer = window.setTimeout(() => {
          setTime(1 + tipDuration);
          act({ type: 'settle' });
        }, 270);
      }, 220);
    } else {
      const start = performance.now();
      function advance(now: number) {
        const progress = Math.max(0, (now - start) / travelTime);
        if (progress >= 1 + tipDuration) {
          act({ type: 'settle' });
          return;
        }
        setTime(progress);
        frame = requestAnimationFrame(advance);
      }
      frame = requestAnimationFrame(advance);
    }
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [rolling]);
  function roll(from: HTMLElement | null) {
    if (!canAim) return;
    keyboardRoll.current = from;
    setTime(0);
    act({ type: 'roll' });
  }
  function aimAt(e: PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    act({
      type: 'aim',
      x: aimThrough({
        x: ((e.clientX - rect.left) * 600) / rect.width,
        y: ((e.clientY - rect.top) * 400) / rect.height,
      }),
    });
  }
  function steer(e: KeyboardEvent<HTMLElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !canAim) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      act({
        type: 'aim',
        x: state.aim + (e.key === 'ArrowLeft' ? -aimStep : aimStep),
      });
    }
  }
  const shown =
    state.fallen.length +
    (rolling ? state.hits.filter((hit) => time >= hit.at).length : 0);
  const result =
    state.phase === 'result' || ready || festivalOpen
      ? state.hits.length
        ? 'hit'
        : 'miss'
      : 'none';
  const note = festivalOpen
    ? copy.fair
    : ready
      ? copy.ready
      : rolling
        ? copy.rolling
        : state.phase === 'result'
          ? state.hits.length > 1
            ? copy.several
            : state.hits.length
              ? copy.hit
              : copy.miss
          : state.rolled
            ? copy.aim
            : copy.start;
  return (
    <section
      className="pinecone-alley"
      data-pinecone-alley=""
      data-pine-phase={state.phase}
      data-pine-count={shown}
      data-pine-aim={state.aim}
      data-pine-result={result}
      aria-labelledby={id}
      lang={locale}
    >
      <header className="pine-head">
        <h2 id={id} ref={heading} tabIndex={-1}>
          {festivalOpen ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="pine-home"
          data-pine-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Icon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="pine-scene">
        {festivalOpen ? (
          <img data-pine-art="" src={festival} alt={copy.fair} />
        ) : (
          <button
            type="button"
            data-pine-lane=""
            className="pine-lane"
            ref={laneButton}
            aria-label={copy.lane}
            aria-describedby={id + '-bearing'}
            aria-disabled={!canAim}
            tabIndex={canAim ? 0 : -1}
            onKeyDown={steer}
            onPointerDown={(e) => {
              if (!canAim || !e.isPrimary || e.button !== 0) return;
              drag.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              aimAt(e);
            }}
            onPointerMove={(e) => {
              if (canAim && drag.current === e.pointerId) aimAt(e);
            }}
            onPointerUp={(e) => {
              if (drag.current !== e.pointerId) return;
              drag.current = null;
              if (canAim) aimAt(e);
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onClick={(e) => {
              if (e.detail === 0) roll(e.currentTarget);
            }}
          >
            <img data-pine-art="" src={lane} alt="" draggable={false} />
            <Stage state={state} time={time} />
          </button>
        )}
      </div>
      {!festivalOpen && !ready && (
        <div className="pine-tools" onKeyDown={steer}>
          {(['left', 'right'] as const).map((direction) => (
            <LaneControl
              data-pine-action={direction}
              key={direction}
              aria-label={copy[direction]}
              aria-disabled={!canAim}
              press={() => {
                if (canAim)
                  act({
                    type: 'aim',
                    x: state.aim + (direction === 'left' ? -aimStep : aimStep),
                  });
              }}
            >
              <Icon kind={direction} />
            </LaneControl>
          ))}
          <LaneControl
            className="pine-roll"
            data-pine-action="roll"
            data-pine-cue={!state.rolled}
            aria-disabled={!canAim}
            press={roll}
          >
            <Icon kind="roll" />
            {copy.roll}
          </LaneControl>
        </div>
      )}
      <p className="pine-spoken" id={id + '-bearing'}>
        {copy.bearing(
          Math.round((100 * (state.aim - minAim)) / (maxAim - minAim)),
        )}
      </p>
      <div className="pine-foot">
        <p role="status" aria-atomic="true">
          {note}
          {!festivalOpen && !rolling && (
            <span className="pine-spoken">
              {' '}
              {copy.remaining(pins.length - shown)}
            </span>
          )}
        </p>
        {ready && (
          <button
            type="button"
            ref={bell}
            data-pine-action="bell"
            data-pine-cue="true"
            onClick={() => act({ type: 'bell' })}
          >
            <Icon kind="bell" />
            {copy.bell}
          </button>
        )}
        {festivalOpen && (
          <button
            type="button"
            data-pine-action="replay"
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
