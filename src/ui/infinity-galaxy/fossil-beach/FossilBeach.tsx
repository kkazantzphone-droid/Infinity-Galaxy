import {
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import stones from './stones.webp';
import shore from './shore.webp';
import {
  banks,
  beachPoint,
  brushBeach,
  brushRadius,
  footprint,
  fossils,
  opening,
} from './brushing';
import type { BeachState, Direction, Fossil, Point } from './brushing';
import { fossilCopy } from './copy';
import './fossil-beach.css';

const directions = ['left', 'up', 'down', 'right'] as const;
const arrows: Readonly<Record<string, Direction | undefined>> = {
  ArrowLeft: 'left',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowRight: 'right',
};
const rotation = { left: 180, up: 270, down: 90, right: 0 };
const sandEdges = Object.fromEntries(
  fossils.map((f) => [
    f,
    banks[f].map((p) => `${p.x * 6},${p.y * 4}`).join(' '),
  ]),
);
type SymbolName = Direction | Fossil | 'brush' | 'home' | 'shore' | 'replay';

function Bristles() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path
        d="M7-3l11-12 30-22q5-2 7 2t-1 6L23-8 12 1Z"
        fill="#94613f"
        stroke="#483725"
        strokeWidth="2.7"
      />
      <path d="m22-12 27-21" stroke="#e0b782" strokeWidth="2.2" />
      <path
        d="m8-5 8-9 10 10-10 7Z"
        fill="#a6b0a1"
        stroke="#535a4e"
        strokeWidth="2"
      />
      <path
        d="M8-7 18 2q-4 9-14 12l-4-1-7-8q9-2 15-12Z"
        fill="#e4b976"
        stroke="#614932"
        strokeWidth="2.5"
      />
      <path
        d="m10-2-9 9m12-6-9 9m11-6-7 8"
        stroke="#a57742"
        strokeWidth="1.6"
      />
    </g>
  );
}
function Icon({ name }: { name: SymbolName }) {
  return (
    <svg
      viewBox="0 0 36 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {directions.some((d) => name === d) && (
        <path
          transform={`rotate(${rotation[name as Direction]} 18 16)`}
          d="M5 16h24m-9-9 9 9-9 9"
        />
      )}
      {name === 'brush' && (
        <g transform="translate(7 22) scale(.46)">
          <Bristles />
        </g>
      )}
      {name === 'home' && (
        <>
          <path
            d="m2 8 10-5 12 5 10-5v21l-10 5-12-5-10 5Z"
            fill="#f3ddb0"
            stroke="#514333"
            strokeWidth="2"
          />
          <path d="M12 4v19m12-14v19" stroke="#b48b60" strokeWidth="1.5" />
          <path
            d="m6 19 5-6 7 3 10-5"
            stroke="#497b61"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
        </>
      )}
      {name === 'ammonite' && (
        <>
          <path
            d="M31 17c0-9-9-15-17-12C0 10 1 27 15 29c7 1 14-1 18-6l-7-4"
            fill="#e0ba83"
            stroke="#654c34"
            strokeWidth="1.6"
          />
          <path
            d="M28 17c1-8-10-12-16-6-7 8 3 18 10 12 5-5-1-12-5-9-3 2-1 6 2 5m-9-9-3-3m6 1-1-3m4 2 .3-3M8 16l-4-1m6 8-4 2m10-1v4m7-5 2 3"
            stroke="#85603c"
            strokeWidth="1.6"
          />
        </>
      )}
      {name === 'fern' && (
        <>
          <path d="M8 29 28 3" stroke="#385742" strokeWidth="2.8" />
          <path
            d="M12 25Q2 22 5 12q9 5 7 13Zm4-6Q8 14 12 7q6 5 4 12Zm5-7q-5-4-2-9 4 3 2 9ZM11 26q7-11 17-9-4 8-17 9Zm6-9q6-10 14-9-3 7-14 9Zm6-9q4-7 9-7-1 5-9 7Z"
            fill="#83a479"
            stroke="#385742"
            strokeWidth="1.3"
          />
        </>
      )}
      {name === 'shore' && (
        <>
          <path
            d="M3 22q4-4 8 0t8 0 8 0 6 0M3 28q4-4 8 0t8 0 8 0 6 0"
            stroke="#79c5cc"
          />
          <path
            d="M6 17 20 4l9 13Z"
            fill="#b68e59"
            stroke="#f4d38b"
            strokeWidth="1.5"
          />
          <circle cx="7" cy="7" r="3.2" fill="#ffd57e" stroke="none" />
        </>
      )}
      {name === 'replay' && (
        <path d="M30 11C24-1 6 4 7 17s18 18 24 6m0-20v9h-10" />
      )}
    </svg>
  );
}

function DigSite({ state, pressed }: { state: BeachState; pressed: boolean }) {
  const id = useId();
  const erased = useMemo(() => footprint(state.cleared), [state.cleared]);
  const x = state.brush.x * 6,
    y = state.brush.y * 4;
  const cue = state.cleared.size === 0;
  return (
    <svg className="fossil-dig" viewBox="0 0 600 400" aria-hidden="true">
      <defs>
        <mask
          id={id + '-mask'}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="600"
          height="400"
        >
          <rect width="600" height="400" fill="white" />
          <path data-fossil-footprint="" d={erased} fill="black" />
        </mask>
        <radialGradient id={id + '-wash'} cx=".43" cy=".35" r=".72">
          <stop stopColor="#e9c99a" />
          <stop offset=".54" stopColor="#d6b17e" />
          <stop offset=".86" stopColor="#c39b6c" />
          <stop offset="1" stopColor="#ac865f" />
        </radialGradient>
        <pattern
          id={id + '-grain'}
          width="51"
          height="43"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="m3 8 2-1m18-3 1 1m11 1 2-1m6 12 2-.3m-31-3 2-1m10 11 2-.5m-21 7 2 1m27-2 3-1m9 10 1-1m-21 0 2-.4"
            stroke="#91683f"
            strokeWidth="1.3"
            opacity=".55"
            strokeLinecap="round"
          />
          <path
            d="m9 4 2 .4m16 5 1-1m17 0 2 1M4 23l3-.8m10-1 2 .6m12-7 2 1m7 13 3-.8m-23 5 2 .7m-13 6 2-.4"
            stroke="#fae7bc"
            strokeWidth="1.5"
            opacity=".83"
            strokeLinecap="round"
          />
          <path
            d="m15 13 1.5-2 2.5.8.8 1.8-3 .9Zm22 20 2-.8 1 1.6-2 .8Z"
            fill="#ac8a63"
            opacity=".68"
          />
        </pattern>
        <pattern
          id={id + '-beach-grains'}
          patternUnits="userSpaceOnUse"
          width="37"
          height="13"
          viewBox="269 386 37 13"
        >
          <image href={stones} width="600" height="400" />
        </pattern>
        <filter id={id + '-sand'} x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".052 .078"
            numOctaves="2"
            seed="12"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <g mask={`url(#${id}-mask)`}>
        {fossils
          .filter((fossil) => !state.found.includes(fossil))
          .map((fossil) => (
            <g
              key={fossil}
              data-fossil-sand={fossil}
              filter={`url(#${id}-sand)`}
            >
              <polygon
                points={sandEdges[fossil]}
                fill="none"
                stroke={`url(#${id}-beach-grains)`}
                strokeWidth="10"
                strokeOpacity=".42"
              />
              <polygon
                points={sandEdges[fossil]}
                fill={`url(#${id}-wash)`}
                stroke="#ae8d68"
                strokeOpacity=".46"
                strokeWidth="4"
              />
              <polygon
                points={sandEdges[fossil]}
                fill={`url(#${id}-beach-grains)`}
                opacity=".55"
              />
              <polygon points={sandEdges[fossil]} fill={`url(#${id}-grain)`} />
            </g>
          ))}
      </g>
      {state.phase !== 'ready' && (
        <g
          data-fossil-brush=""
          data-fossil-cue={cue}
          transform={`translate(${x} ${y})`}
        >
          <circle
            r={brushRadius}
            fill={pressed ? '#fff1be22' : 'none'}
            stroke="#493c2d"
            opacity=".9"
            strokeWidth="3"
            strokeDasharray="5 6"
          />
          <circle
            r={brushRadius}
            fill="none"
            stroke={cue ? '#ffde78' : '#fff1c8'}
            strokeWidth="2"
            strokeDasharray="5 6"
          />
          <g
            transform={`${x > 510 ? 'scale(-1 1)' : ''} ${y < 42 ? 'rotate(56)' : ''}`}
          >
            <Bristles />
          </g>
          {state.phase === 'miss' && (
            <path
              d="m-20 1-7-3m6 11-7 3m9 3-3 6"
              stroke="#fff4ba"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </g>
      )}
    </svg>
  );
}

export function FossilBeach({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(brushBeach, opening);
  const [pressed, setPressed] = useState(false);
  const pointer = useRef<{ id: number; last: Point } | null>(null);
  const keyDown = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const shoreButton = useRef<HTMLButtonElement>(null);
  const shoreTouch = useRef<number | null>(null);
  const titleId = useId();
  const copy = fossilCopy(locale);
  const ancient = state.phase === 'shore',
    ready = state.phase === 'ready';
  const canDig = !ancient && !ready;
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [ancient]);
  useLayoutEffect(() => {
    if (ready) shoreButton.current?.focus();
  }, [ready]);

  function point(event: PointerEvent<HTMLButtonElement>): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return beachPoint(
      ((event.clientX - box.left) * 100) / box.width,
      ((event.clientY - box.top) * 100) / box.height,
    );
  }
  function startStroke(event: PointerEvent<HTMLButtonElement>) {
    if (!canDig || pointer.current || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    const here = point(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = { id: event.pointerId, last: here };
    setPressed(true);
    act({ type: 'stroke', from: here, to: here });
  }
  function extendStroke(event: PointerEvent<HTMLButtonElement>) {
    const drag = pointer.current;
    if (!canDig || !drag || drag.id !== event.pointerId) return;
    const here = point(event);
    if (here.x === drag.last.x && here.y === drag.last.y) return;
    act({ type: 'stroke', from: drag.last, to: here, continuing: true });
    drag.last = here;
  }
  function releasePointer(event: PointerEvent<HTMLButtonElement>) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    setPressed(false);
  }
  function releaseKey() {
    if (keyDown.current) {
      keyDown.current = false;
      setPressed(false);
    }
  }
  function keyboard(event: KeyboardEvent<HTMLElement>) {
    if (
      !canDig ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const target = event.target as HTMLElement;
    if (target.closest('[data-fossil-action="home"]')) return;
    if (
      event.key === ' ' &&
      target.closest('[data-fossil-scene], [data-fossil-action="brush"]')
    ) {
      event.preventDefault();
      if (!keyDown.current) {
        keyDown.current = true;
        setPressed(true);
        act({ type: 'dab' });
      }
    } else {
      const direction = arrows[event.key];
      if (!direction) return;
      event.preventDefault();
      event.stopPropagation();
      act({ type: 'move', direction, brushing: keyDown.current });
    }
  }
  const latest = state.found.at(-1);
  const note = ancient
    ? copy.ancient
    : ready
      ? copy.ready
      : state.phase === 'found'
        ? latest === 'ammonite'
          ? copy.shellFound
          : copy.fernFound
        : state.phase === 'miss'
          ? copy.miss
          : state.cleared.size
            ? copy.digging
            : copy.start;
  return (
    <section
      className="fossil-beach"
      data-fossil-beach=""
      data-fossil-phase={state.phase}
      data-fossil-count={state.found.length}
      data-fossil-found={state.found.join(',')}
      data-fossil-ammonite={state.progress.ammonite}
      data-fossil-fern={state.progress.fern}
      data-fossil-x={state.brush.x}
      data-fossil-y={state.brush.y}
      data-brush-down={pressed}
      aria-labelledby={titleId}
      lang={locale}
      onKeyDown={keyboard}
      onKeyUp={(e) => {
        if (e.key === ' ') releaseKey();
      }}
      onBlur={releaseKey}
    >
      <header className="fossil-head">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {ancient ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="fossil-home"
          data-fossil-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Icon name="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="fossil-site">
        {ancient ? (
          <img
            data-fossil-art=""
            src={shore}
            alt={copy.ancient}
            draggable={false}
          />
        ) : (
          <button
            type="button"
            className="fossil-scene"
            data-fossil-scene=""
            aria-label={copy.board}
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Space"
            aria-disabled={!canDig}
            onPointerDown={startStroke}
            onPointerMove={extendStroke}
            onPointerUp={(e) => {
              extendStroke(e);
              releasePointer(e);
            }}
            onPointerCancel={releasePointer}
            onLostPointerCapture={releasePointer}
            onClick={(e) => {
              if (e.detail === 0 && canDig) act({ type: 'dab' });
            }}
          >
            <img data-fossil-art="" src={stones} alt="" draggable={false} />
            <DigSite state={state} pressed={pressed} />
          </button>
        )}
      </div>
      {canDig && (
        <div className="fossil-controls">
          <div className="fossil-directions">
            {directions.map((d) => (
              <button
                type="button"
                key={d}
                data-fossil-action={d}
                aria-label={copy[d]}
                onClick={() => act({ type: 'move', direction: d })}
              >
                <Icon name={d} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="fossil-tool"
            data-fossil-action="brush"
            aria-label={copy.brush}
            onClick={() => act({ type: 'dab' })}
          >
            <Icon name="brush" />
            <span>{copy.brush}</span>
          </button>
        </div>
      )}
      {!ancient && (
        <div className="fossil-finds">
          {fossils.map((fossil) => (
            <div
              key={fossil}
              className="fossil-tally"
              data-fossil-find={
                state.found.includes(fossil) ? fossil : undefined
              }
            >
              <Icon name={fossil} />
              <div>
                <span>{copy[fossil]}</span>
                <progress
                  max="100"
                  value={state.progress[fossil]}
                  aria-label={copy[fossil]}
                />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="fossil-foot">
        <p role="status" aria-atomic="true">
          {note}
        </p>
        {ready && (
          <button
            type="button"
            className="fossil-shore"
            ref={shoreButton}
            data-fossil-action="shore"
            data-fossil-cue="true"
            onTouchStart={(event) => {
              shoreTouch.current =
                event.touches.length === 1
                  ? (event.touches[0]?.identifier ?? null)
                  : null;
            }}
            onTouchCancel={() => {
              shoreTouch.current = null;
            }}
            onTouchEnd={(event) => {
              const touch = Array.from(event.changedTouches).find(
                (point) => point.identifier === shoreTouch.current,
              );
              shoreTouch.current = null;
              // A fast tap may omit click. A slow tap can send it to Replay
              // after the scene changes, so finish the touch before opening.
              event.preventDefault();
              if (!touch || event.touches.length) return;
              const target = document.elementFromPoint(
                touch.clientX,
                touch.clientY,
              );
              if (event.currentTarget.contains(target)) act({ type: 'shore' });
            }}
            onClick={() => act({ type: 'shore' })}
          >
            <Icon name="shore" />
            {copy.shore}
          </button>
        )}
        {ancient && (
          <button
            type="button"
            data-fossil-action="replay"
            onClick={() => act({ type: 'replay' })}
          >
            <Icon name="replay" />
            {copy.replay}
          </button>
        )}
      </div>
    </section>
  );
}
