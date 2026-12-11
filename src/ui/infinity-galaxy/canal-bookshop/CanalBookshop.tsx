import { useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { canalCopy } from './copy';
import { boatWaterLevel, opening, workLock } from './lock';
import type { Gate, LockAction, LockState } from './lock';
import bankArt from './bookshop-canal.webp';
import './canal-bookshop.css';

type Tool = Exclude<LockAction, 'replay'>;
const tools: readonly Tool[] = ['low', 'lower', 'raise', 'high', 'sail'];

function nextTool(state: LockState): Tool {
  const gate = state.boat === 'low-reach' ? 'low' : 'high';
  if (state.openGate === gate) return 'sail';
  if (state.openGate !== null) return state.openGate;
  if (gate === 'low' && state.level > 0) return 'lower';
  if (gate === 'high' && state.level < 2) return 'raise';
  return gate;
}

function ToolIcon({ tool }: { tool: Tool | 'home' | 'replay' }) {
  return (
    <svg
      viewBox="0 0 42 36"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {tool === 'home' && (
        <path d="m5 17 16-13 16 13M10 15v15h8V20h7v10h7V15" />
      )}
      {tool === 'replay' && <path d="M7 17a13 13 0 1 1 6 13M6 7v11h11" />}
      {(tool === 'low' || tool === 'high') && (
        <g
          transform={
            tool === 'high' ? 'translate(42 0) scale(-1 1)' : undefined
          }
        >
          <path d="M7 31V6h5v25m1-19h16v16H13m0-15 16 14m-8-14v13" />
          <path d="m32 8 4 4-4 4" />
        </g>
      )}
      {(tool === 'lower' || tool === 'raise') && (
        <>
          <path d="M11 29c3-4 6 3 10 0s7 3 12 0" />
          <path
            d={
              tool === 'lower'
                ? 'M22 4v17m-7-7 7 7 7-7'
                : 'M22 22V5m-7 7 7-7 7 7'
            }
          />
        </>
      )}
      {tool === 'sail' && (
        <>
          <path d="m3 22 5 7h20l5-7Zm5 0v-8h14v8m5-12h11m-5-5 5 5-5 5" />
          <path d="M5 32q4-3 8 0t8 0t8 0" />
        </>
      )}
    </svg>
  );
}

function BookBoat() {
  return (
    <g strokeLinejoin="round">
      <path
        d="M-50-8q7 15 18 17h57q12-1 22-18-22 5-44 4t-53-3Z"
        fill="#bf5844"
        stroke="#573c31"
        strokeWidth="3"
      />
      <path
        d="M-45-4q43 8 85 1"
        fill="none"
        stroke="#ffd679"
        strokeWidth="2.5"
      />
      <path
        d="M-30-10v-22h40v25"
        fill="#397968"
        stroke="#493e32"
        strokeWidth="2"
      />
      <path
        d="M-34-31q21-12 48-1l-2 4h-43Z"
        fill="#ac4a3b"
        stroke="#55342d"
        strokeWidth="2"
      />
      <path d="M-20-24h23v13h-23Z" fill="#f3d9a1" />
      <path
        d="M-17-12v-8m5 8v-9m4 8-2-9m7 9v-8"
        stroke="#845043"
        strokeWidth="2.6"
      />
      <path
        d="m13-9 1-10-2-4 5 1-1-6 4 3 2-6 4 4 4-4 3 6 5 1 4 5 7 2-4 4-7 2Z"
        fill="#9a633d"
        stroke="#543829"
        strokeWidth="1.8"
      />
      <path d="M29-20q6-5 12 3l7 2-5 4-15-1Z" fill="#edc691" />
      <circle cx="37" cy="-17" r="1.6" fill="#362c25" />
      <circle cx="47" cy="-15" r="1.7" fill="#362c25" />
      <path d="m22-9 2-6h8l3 5" fill="#407167" />
    </g>
  );
}

function LockGate({ side, open }: { side: Gate; open: boolean }) {
  const x = side === 'low' ? 153 : 357;
  return (
    <g transform={`translate(${x} 0)`} data-canal-gate={side} data-open={open}>
      <path
        d="M-7 159v35H8v-35"
        fill="#6c6655"
        stroke="#443f36"
        strokeWidth="2"
      />
      <g
        className="canal-gate-leaf"
        style={{ transform: open ? 'translateY(108px)' : 'translateY(0)' }}
      >
        <path
          d="M-6 75h12v109H-6Z"
          fill="#b68a62"
          stroke="#594d3d"
          strokeWidth="2"
        />
        <path
          d="M-3 87h6m-6 20h6m-6 20h6m-6 20h6"
          stroke="#775a44"
          strokeWidth="3"
        />
      </g>
      <path d="M-9 184H9v10H-9Z" fill="#73684e" />
    </g>
  );
}

function Chamber({
  state,
  description,
}: {
  state: LockState;
  description: string;
}) {
  const id = useId();
  const y = (level: number) => 151 - level * 27;
  const boatX = { 'low-reach': 75, chamber: 255, village: 439 }[state.boat];
  return (
    <svg
      className="canal-section"
      viewBox="0 0 510 196"
      role="img"
      aria-label={description}
    >
      <defs>
        <linearGradient id={id + 'water'} x2="0" y2="1">
          <stop stopColor="#85cebc" />
          <stop offset=".18" stopColor="#489d95" />
          <stop offset="1" stopColor="#285e66" />
        </linearGradient>
        <linearGradient id={id + 'sky'} x2="0" y2="1">
          <stop stopColor="#e9dcc1" />
          <stop offset="1" stopColor="#f4e7c8" />
        </linearGradient>
        <clipPath id={id + 'cut'}>
          <rect x="0" y="0" width="510" height="189" rx="8" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}cut)`}>
        <rect width="510" height="196" fill={`url(#${id}sky)`} />
        <path
          d="M0 94q56-31 93-15t81-5q50-24 110-12 64-29 122-12 54-22 104-17v157H0Z"
          fill="#bdc4a4"
        />
        <path
          d="M0 118q57-34 124-25 45-18 83-8 60-13 109 1 85-24 194-18v123H0Z"
          fill="#93a489"
        />
        <g stroke="#6b6955" strokeWidth="2" fill="#e1c89b">
          <path d="M404 62h29v28h-29Zm26-6h26v29h-26Zm30-11h29v28h-29Z" />
          <path
            d="m399 63 17-17 19 17Zm27-8 16-15 16 15Zm30-11 17-18 20 18Z"
            fill="#b4775e"
          />
          <path d="M409 69h6v6h-6Zm27-6h6v7h-6Zm31-11h5v6h-5Z" fill="#f8df94" />
        </g>
        <path
          d="m386 84 124-7v9l-124 8Zm11 8v13m27-16v16m27-21v16m30-18v19"
          fill="#a38662"
          stroke="#68583f"
          strokeWidth="3"
        />
        <g fill={`url(#${id}water)`} stroke="#d4ead4" strokeWidth="2">
          <path d="M-2 151h155v51H-2Zm359-54h155v105H357Z" />
          <rect
            className="canal-water"
            x="151"
            y={y(state.level)}
            width="208"
            height="130"
          />
        </g>
        <g stroke="#c1dfc7" fill="none" strokeWidth="1.8" opacity=".8">
          <path d="m17 164 30 1m40 8 35-1m284-64 29 1m30 7 23-1" />
          <g
            className="canal-level-mark"
            style={{ transform: `translateY(${y(state.level)}px)` }}
          >
            <path d="m168 8 22 1m71 8 29-1m27-7 18 1" />
          </g>
        </g>
        <path
          d="M0 185q62-5 116 0t112 0q83 8 141-1t141 1v18H0Z"
          fill="#8c8067"
        />
        <LockGate side="low" open={state.openGate === 'low'} />
        <LockGate side="high" open={state.openGate === 'high'} />
        <g
          className="canal-boat"
          style={{
            transform: `translate(${boatX}px,${y(boatWaterLevel(state)) - 3}px)`,
          }}
        >
          <BookBoat />
        </g>
      </g>
    </svg>
  );
}

export function CanalBookshop({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(workLock, opening);
  const copy = canalCopy(locale);
  const first = useRef<HTMLButtonElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const ended = state.boat === 'village';
  useLayoutEffect(() => {
    (ended ? replay : first).current?.focus({ preventScroll: true });
  }, [ended]);
  const guide = nextTool(state);
  const cue = state.cue !== 'none';
  const advice =
    state.openGate === guide
      ? copy.shut
      : {
          low: copy.openLow,
          high: copy.openHigh,
          lower:
            state.level === 1 && state.boat === 'low-reach'
              ? copy.introduction
              : copy.matchLow,
          raise: copy.matchHigh,
          sail: copy.through,
        }[guide];

  return (
    <section
      className="canal-bookshop"
      lang={locale}
      data-canal-bookshop=""
      data-canal-boat={state.boat}
      data-canal-level={state.level}
      data-canal-cue={state.cue}
      data-canal-open-gate={state.openGate ?? 'none'}
    >
      <header className="canal-head">
        <h2>{copy.title}</h2>
        <button
          type="button"
          className="canal-home"
          aria-label={copy.home}
          title={copy.home}
          onClick={onHome}
          data-canal-action="home"
        >
          <ToolIcon tool="home" />
        </button>
      </header>
      <div className={'canal-painting' + (ended ? ' canal-festival' : '')}>
        <img src={bankArt} alt="" draggable={false} />
        {ended && (
          <svg
            viewBox="0 0 100 62"
            className="canal-open-book"
            aria-hidden="true"
          >
            <path
              d="M6 12q22-10 44 4 23-14 44-4v40q-24-9-44 4-22-13-44-4Z"
              fill="#fff1bc"
              stroke="#70462f"
              strokeWidth="4"
            />
            <path
              d="M50 17v39m-36-33q12-4 27 3m-27 4q12-4 25 3m20-6q15-9 28-5m-27 13q13-8 26-5"
              fill="none"
              stroke="#ba8a50"
              strokeWidth="3"
            />
          </svg>
        )}
      </div>
      <Chamber state={state} description={copy.scene} />
      <p className="canal-note" role="status" aria-atomic="true">
        {ended ? copy.ending : cue ? `${advice} ${copy.retry}` : advice}
      </p>
      {ended ? (
        <button
          className="canal-replay"
          ref={replay}
          type="button"
          data-canal-action="replay"
          onClick={() => act('replay')}
        >
          <ToolIcon tool="replay" />
          {copy.replay}
        </button>
      ) : (
        <div className="canal-tools">
          {tools.map((tool) => {
            const isGate = tool === 'low' || tool === 'high';
            const label = isGate
              ? `${copy[tool]} · ${state.openGate === tool ? copy.close : copy.open}`
              : copy[tool];
            return (
              <button
                key={tool}
                type="button"
                ref={tool === 'lower' ? first : undefined}
                aria-label={label}
                aria-pressed={isGate ? state.openGate === tool : undefined}
                data-canal-action={tool}
                data-canal-guide={guide === tool}
                onClick={() => act(tool)}
              >
                <ToolIcon tool={tool} />
                <span>{copy[tool]}</span>
                {guide === tool && <i aria-hidden="true">★</i>}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
