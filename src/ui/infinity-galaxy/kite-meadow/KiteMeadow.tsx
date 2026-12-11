import { useEffect, useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import meadow from './meadow.webp';
import flight from './flight.webp';
import { kiteCopy } from './copy';
import {
  crossings,
  neighbors,
  opening,
  rightNeighbor,
  sky,
  suggestedPair,
  windLines,
  type Kite,
  type Pair,
  type ReelOrder,
} from './reels';
import './kite-meadow.css';

function columnX(slot: number) {
  return 162 + 120 * slot;
}
const cloth = ['#e9715a', '#f7be3f', '#538dc9', '#77bf99'] as const;
const thread = ['#bd452f', '#a96d14', '#225d99', '#24704d'] as const;
const edges = [
  'M50 3 91 37 50 96 9 37Z',
  'm50 2 13 32 34 2-26 23 8 34-29-18-29 18 8-34L3 36l34-2Z',
  'M3 19c15 3 29 7 42 21l4-16q3-11 10-7l5 4-6 7 1 11c13-12 25-16 38-17-8 12-17 23-26 27l8-1c-6 9-16 15-24 13l-9 10-16 22 4-23-18 17 13-27C19 54 9 45 4 34l14 7C11 34 5 26 3 19Z',
  'M4 51c9-16 19-24 32-27l9-10 14 9c10 2 17 7 24 14l14-12-4 23 5 24-17-10c-7 9-17 14-29 15l-6 9-12-10c-14-2-23-11-30-25Z',
] as const;
const seams = [
  'M50 4v90M10 37l40 6 40-6',
  'm50 4 1 48 43-15M51 52l26 38M51 52 24 91M51 52 6 37',
  'M6 22q24 16 39 27m14-3 34-22M49 42l-12 24',
  'M30 30q12 18 1 40m11-37q9 7 0 13 10 5 3 12m13-24q10 6 3 14 9 5 3 12m17-18 11 5-10 8',
] as const;

function Emblem({ kite }: { kite: Kite }) {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path
        d={edges[kite]}
        fill={cloth[kite]}
        stroke="#453c37"
        strokeWidth="3"
      />
      <path d={seams[kite]} fill="none" stroke="#fff1c4" strokeWidth="2.4" />
      {kite === 3 && <circle cx="19" cy="45" r="3" fill="#343738" />}
    </g>
  );
}

function StringMap({
  order,
  description,
}: {
  order: ReelOrder;
  description: string;
}) {
  return (
    <svg
      className="meadow-strings"
      viewBox="0 0 600 400"
      role="img"
      aria-label={description}
    >
      {sky.map((kite) => {
        const x1 = columnX(kite);
        const slot = order.indexOf(kite);
        const x2 = columnX(slot);
        return (
          <g key={kite} strokeLinecap="round">
            <line
              x1={x1}
              y1="114"
              x2={x2}
              y2="264"
              stroke="#fff8d8"
              strokeWidth="5.6"
            />
            <line
              data-kite-line={kite}
              x1={x1}
              y1="114"
              x2={x2}
              y2="264"
              stroke={thread[kite]}
              strokeWidth="3.3"
            />
          </g>
        );
      })}
      {sky.map((kite) => (
        <g key={kite}>
          <path
            d={`M${columnX(kite)} 79v35`}
            stroke={thread[kite]}
            strokeWidth="2.6"
          />
          <svg
            data-kite-id={kite}
            x={columnX(kite) - 45}
            y="32"
            width="90"
            height="82"
            viewBox="0 0 100 100"
          >
            <Emblem kite={kite} />
          </svg>
          <circle
            data-kite-knot={kite}
            cx={columnX(kite)}
            cy="114"
            r="3.2"
            fill={thread[kite]}
          />
        </g>
      ))}
      {order.map((kite, slot) => {
        const x = columnX(slot);
        return (
          <g key={kite}>
            <svg
              data-kite-reel={kite}
              data-kite-slot={slot}
              x={x - 37}
              y="260"
              width="74"
              height="53"
              viewBox="0 0 74 53"
            >
              <ellipse
                cx="37"
                cy="48"
                rx="33"
                ry="3"
                fill="#294533"
                opacity=".3"
              />
              <path
                d="M10 8q28-6 54 0v34q-27 4-54 0Z"
                fill={cloth[kite]}
                stroke="#53453b"
                strokeWidth="2"
              />
              <path
                d="m17 10 4 29m4-30 4 31m4-31 4 31m4-31 4 31m4-31 4 31"
                fill="none"
                stroke={thread[kite]}
                strokeWidth="1.7"
              />
              <g fill="#c1965d" stroke="#554639" strokeWidth="2.2">
                <rect x="4" y="4" width="10" height="42" rx="4" />
                <rect x="60" y="4" width="10" height="42" rx="4" />
              </g>
              <circle
                cx="37"
                cy="25"
                r="18"
                fill="#fff1cf"
                stroke="#836440"
                strokeWidth="1.5"
              />
              <svg x="22" y="9" width="30" height="32" viewBox="0 0 100 100">
                <Emblem kite={kite} />
              </svg>
            </svg>
            <circle
              data-reel-knot={kite}
              cx={x}
              cy="264"
              r="3.2"
              fill={thread[kite]}
              stroke="#fff0bb"
              strokeWidth="1"
            />
          </g>
        );
      })}
    </svg>
  );
}

function MeadowIcon({ kind }: { kind: 'swap' | 'undo' | 'replay' | 'home' }) {
  return (
    <svg
      viewBox="0 0 40 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 'swap' && (
        <path d="M4 10h30m-7-6 7 6-7 6M36 22H6m7-6-7 6 7 6" />
      )}
      {kind === 'undo' && <path d="M14 5 5 13l9 8m-8-8h17c10 0 12 9 6 14" />}
      {kind === 'replay' && (
        <path d="M31 11C24-1 6 4 7 17s19 18 25 5m0-19v9H22" />
      )}
      {kind === 'home' && (
        <>
          <path
            d="M3 8 14 3l12 5 11-5v21l-11 5-12-5-11 5Z"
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
    </svg>
  );
}

export function KiteMeadow({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(windLines, opening);
  const copy = kiteCopy(locale);
  const heading = useRef<HTMLHeadingElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const id = useId();
  const count = crossings(state.reels);
  const phase = state.flying ? 'flying' : count === 0 ? 'straight' : 'sorting';
  const retry =
    state.previous !== null && count > crossings(state.previous.reels);
  const cue = retry ? undefined : suggestedPair(state.reels);
  const description = copy.map(
    sky.map((kite) => copy.names[kite]).join(', '),
    state.reels.map((kite) => copy.names[kite]).join(', '),
  );

  useEffect(() => {
    if (phase !== 'straight') return;
    const timer = window.setTimeout(() => act({ type: 'rise' }), 1150);
    return () => window.clearTimeout(timer);
  }, [phase]);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [phase]);

  function chooseNeighbor(event: KeyboardEvent<HTMLButtonElement>, pair: Pair) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const step =
      event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    if (step === 0) return;
    event.preventDefault();
    group.current
      ?.querySelector<HTMLButtonElement>(
        `[data-kite-swap="${Math.max(0, Math.min(2, pair + step))}"]`,
      )
      ?.focus();
  }

  return (
    <section
      className="kite-meadow"
      data-kite-meadow=""
      data-kite-phase={phase}
      data-kite-order={state.reels.join(',')}
      data-kite-crossings={count}
      data-kite-retry={retry}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="meadow-head">
        <h2 id={id} ref={heading} tabIndex={-1}>
          {state.flying ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="meadow-home"
          data-kite-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <MeadowIcon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="meadow-board">
        <div className="meadow-painting">
          <img
            data-kite-art=""
            src={state.flying ? flight : meadow}
            alt={state.flying ? copy.flying : ''}
            draggable={false}
          />
          {!state.flying && (
            <StringMap order={state.reels} description={description} />
          )}
        </div>
        {phase === 'sorting' && (
          <div className="meadow-swaps" ref={group}>
            {neighbors.map((pair) => (
              <button
                type="button"
                key={pair}
                data-kite-swap={pair}
                data-kite-cue={cue === pair}
                aria-label={copy.swap(
                  copy.names[state.reels[pair]],
                  copy.names[state.reels[rightNeighbor[pair]]],
                )}
                onClick={() => act({ type: 'swap', pair })}
                onKeyDown={(event) => chooseNeighbor(event, pair)}
              >
                <MeadowIcon kind="swap" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="meadow-foot">
        <p role="status" aria-atomic="true">
          {state.flying
            ? copy.flying
            : phase === 'straight'
              ? copy.straight
              : retry
                ? copy.retry
                : state.previous
                  ? copy.better
                  : copy.intro}
        </p>
        <div className="meadow-actions">
          {state.flying && (
            <button
              type="button"
              data-kite-action="replay"
              onClick={() => act({ type: 'replay' })}
            >
              <MeadowIcon kind="replay" />
              {copy.replay}
            </button>
          )}
          <button
            type="button"
            data-kite-action="undo"
            data-kite-cue={retry}
            disabled={!state.previous}
            onClick={() => act({ type: 'undo' })}
          >
            <MeadowIcon kind="undo" />
            {copy.undo}
          </button>
        </div>
      </div>
    </section>
  );
}
