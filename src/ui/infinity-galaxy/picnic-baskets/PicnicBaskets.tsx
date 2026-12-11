import { useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import blanket from './blanket.webp';
import picnic from './picnic.webp';
import treats from './treats.webp';
import { picnicCopy } from './copy';
import { basketAt, liftLid, nextBasket, opening, places } from './pairs';
import type { Slot, Treat } from './pairs';
import './picnic-baskets.css';

const foodX: Record<Treat, number> = {
  pear: 0,
  raspberry: 240,
  'honey-cake': 480,
};
// Cut the painted food from its linen background so it rests inside the wicker rim.
const foodEdges: Record<Treat, string> = {
  pear: 'M38 165C37 137 52 115 72 91c15-19 18-34 34-40l10-25 12-10 10 5-6 10c17-17 42-11 56 6l11 39-27-6c-14-4-25-15-31-28l-10 6-4 9c18 11 22 29 30 44 14 26 33 51 24 76-5 24-36 37-73 36-36 2-65-5-70-48Z',
  raspberry:
    'M14 121c-3-19 6-37 18-48l16-9-6-20 18 11 8-7 11 11 12-8c12-12 30-28 47-37l11 7-20 29 12 15 14-13 12 5 7-18 3 19c25 7 37 26 35 48 3 34-11 62-37 70-12 31-37 41-65 37-21-2-34-10-47-26-33-2-47-23-49-66Z',
  'honey-cake':
    'M20 110c-1-31 16-52 45-62 37-13 78-14 112-1 24 8 38 25 37 53l-1 53c1 31-32 48-86 51-53 3-96-9-104-34l-3-60Z',
};
function PaintedTreat({
  food,
  label,
  onPlate = false,
}: {
  food: Treat;
  label: string;
  onPlate?: boolean;
}) {
  const clip = useId();
  const x = foodX[food];
  return (
    <svg
      className="picnic-treat"
      viewBox={`${x} 0 240 240`}
      x={onPlate ? undefined : 22}
      y={onPlate ? undefined : 1}
      width={onPlate ? undefined : 76}
      height={onPlate ? undefined : 68}
      role="img"
      aria-label={label}
      data-picnic-treat={onPlate ? undefined : food}
      data-picnic-served={onPlate ? food : undefined}
    >
      <defs>
        <clipPath id={clip}>
          <path d={foodEdges[food]} transform={`translate(${x})`} />
        </clipPath>
      </defs>
      <image
        href={treats}
        width="720"
        height="240"
        clipPath={`url(#${clip})`}
      />
    </svg>
  );
}
function Wicker({ id }: { id: string }) {
  return (
    <svg className="picnic-materials" width="0" height="0" aria-hidden="true">
      <defs>
        <linearGradient id={id + '-willow'} x2=".24" y2="1">
          <stop stopColor="#e4b26e" />
          <stop offset=".35" stopColor="#bf884e" />
          <stop offset=".76" stopColor="#a77341" />
          <stop offset="1" stopColor="#805630" />
        </linearGradient>
        <linearGradient id={id + '-lid'} x2=".75" y2=".9">
          <stop stopColor="#efd39b" />
          <stop offset=".43" stopColor="#d2a469" />
          <stop offset="1" stopColor="#b18352" />
        </linearGradient>
        <pattern
          id={id + '-weave'}
          width="14"
          height="9"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M-3 3Q0 1 4 3t9 0l4-.3M-3 7q4 2.4 8 .5l8-.4"
            fill="none"
            stroke="#67482e"
            strokeWidth="1.25"
            opacity=".8"
          />
          <path
            d="M1 1.2q3 1.5 6 1M9 5.3q2 .3 5-.4"
            stroke="#f3ce91"
            strokeWidth="1.65"
            opacity=".9"
          />
          <path
            d="m3 3 .6 2.8m6-1.6 .8-2.6"
            stroke="#8c643e"
            strokeWidth=".8"
          />
        </pattern>
        <pattern
          id={id + '-plait'}
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-15)"
        >
          <path
            d="m-2 2 9 9m-4-13 9 9M-2 7l9-9m-4 13 9-9"
            fill="none"
            stroke="#8f693e"
            strokeWidth="1.2"
            opacity=".75"
          />
          <path d="m2 2 3 3m0 1 2-2" stroke="#f5d89c" strokeWidth="1.3" />
        </pattern>
      </defs>
    </svg>
  );
}
function Basket({
  id,
  food,
  label,
  matched,
}: {
  id: string;
  food: Treat | undefined;
  label: string;
  matched: boolean;
}) {
  const body = 'M10 44q49-13 99 0l-9 37c-9 14-67 15-79 0Z';
  const lid = food
    ? 'M15 35q2-22 39-26 35-5 51 8l-1 11q-34-11-89 7Z'
    : 'M6 43c2-13 26-21 54-21 23 0 49 6 54 18l-3 7c-23 13-79 14-102 1Z';
  return (
    <svg className="picnic-basket-art" viewBox="0 0 120 102" aria-hidden="true">
      <ellipse cx="61" cy="90" rx="48" ry="7" fill="#58472e" opacity=".25" />
      <path
        d={body}
        fill={`url(#${id}-willow)`}
        stroke="#674a31"
        strokeWidth="2.6"
      />
      <path d={body} fill={`url(#${id}-weave)`} />
      <path
        d="M21 80q36 17 78-1m-83-24q46 14 88-2"
        fill="none"
        stroke="#805932"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m29 54 5 29m52-31-4 31"
        fill="none"
        stroke="#f0c181"
        strokeWidth="2.8"
        opacity=".7"
      />
      <ellipse
        cx="60"
        cy="44"
        rx="49"
        ry="12.5"
        fill="#67482f"
        stroke="#d8ae72"
        strokeWidth="3.3"
      />
      <ellipse cx="60" cy="45" rx="42" ry="8" fill="#503e31" />
      <path
        d={lid}
        fill={`url(#${id}-lid)`}
        stroke="#765638"
        strokeWidth="2.8"
      />
      <path d={lid} fill={`url(#${id}-plait)`} />
      {food ? (
        <>
          <path
            d="M16 33q31-13 87-8"
            fill="none"
            stroke="#e0b778"
            strokeWidth="3"
          />
          <path
            d="M16 47q17 4 28 11l-13 12-7-13Z"
            fill="#f1dfb7"
            stroke="#bc9b6b"
            strokeWidth="1.2"
          />
          <PaintedTreat food={food} label={label} />
        </>
      ) : (
        <>
          <path
            d="M9 46q48 19 102-2"
            fill="none"
            stroke="#65492e"
            strokeWidth="3"
          />
          <path
            d="M10 43q49 18 100-2"
            fill="none"
            stroke="#efcb91"
            strokeWidth="2.3"
          />
          <path
            d="M30 33C30 3 77-1 88 30"
            fill="none"
            stroke="#684b30"
            strokeWidth="6.8"
            strokeLinecap="round"
          />
          <path
            d="M30 32C31 4 77 0 87 28"
            fill="none"
            stroke="#dcad6d"
            strokeWidth="3.6"
            strokeDasharray="4.3 1.4"
            strokeLinecap="round"
          />
          <path
            d="m53 51 12 .2-.8 10-10 1Z"
            fill="#99683a"
            stroke="#67492e"
            strokeWidth="1.3"
          />
          <circle cx="59.5" cy="57" r="1.5" fill="#ebc47a" />
        </>
      )}
      {matched && (
        <g transform="translate(95 78)">
          <path
            d="m-8 3-4 14 8-4 6 5 4-13"
            fill="#66865d"
            stroke="#4b6545"
            strokeWidth="1.4"
          />
          <circle r="9" fill="#527953" stroke="#e7d79c" strokeWidth="1.8" />
          <path
            d="m-4 0 3 4 6-7"
            fill="none"
            stroke="#fff1bc"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
function ControlIcon({
  kind,
}: {
  kind: 'home' | 'close' | 'serve' | 'replay';
}) {
  return (
    <svg
      viewBox="0 0 40 34"
      aria-hidden="true"
      fill="none"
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
      {kind === 'close' && (
        <>
          <path
            d="m3 19 5 11q12 4 24-1l4-12Z"
            fill="#cf9a60"
            stroke="#553f2d"
            strokeWidth="2"
          />
          <path
            d="m3 16 28-7 2 3-29 8Z"
            fill="#ead09b"
            stroke="#67492d"
            strokeWidth="2"
          />
          <path
            d="M30 2q6 2 6 9m-4-3 4 4 3-4"
            stroke="currentColor"
            strokeWidth="2.6"
          />
          <path d="m8 24 23-.6" stroke="#f4d8a1" strokeWidth="1.6" />
        </>
      )}
      {kind === 'serve' && (
        <>
          <ellipse
            cx="20"
            cy="25"
            rx="17"
            ry="6"
            fill="#d2dfbd"
            stroke="#405942"
            strokeWidth="2"
          />
          <path
            d="M8 24c-3-4 3-8 4-11s5-3 5 0 6 7 2 11-8 4-11 0Z"
            fill="#c6b45e"
            stroke="#716331"
            strokeWidth="1.5"
          />
          <path d="m14 11 2-5 3-2" stroke="#62533a" strokeWidth="2" />
          <path
            d="m21 19 8-5 5 4v7l-8 2-5-3Z"
            fill="#deab54"
            stroke="#8f6734"
            strokeWidth="1.5"
          />
          <circle cx="22" cy="25" r="3" fill="#b95345" stroke="#8a4636" />
        </>
      )}
      {kind === 'replay' && (
        <path
          d="M32 12C24-1 7 4 8 18s19 18 25 5m0-19v9H23"
          stroke="currentColor"
          strokeWidth="3"
        />
      )}
    </svg>
  );
}

export function PicnicBaskets({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(liftLid, opening);
  const copy = picnicCopy(locale);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const serve = useRef<HTMLButtonElement>(null);
  const complete = state.phase === 'picnic',
    ready = state.phase === 'ready';
  function focusBasket(slot: Slot) {
    grid.current
      ?.querySelector<HTMLButtonElement>(`[data-picnic-basket="${slot}"]`)
      ?.focus();
  }
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [complete]);
  useLayoutEffect(() => {
    if (ready) {
      serve.current?.focus();
      return;
    }
    const active = document.activeElement;
    if (
      active instanceof HTMLButtonElement &&
      grid.current?.contains(active) &&
      active.dataset.picnicState === 'matched'
    ) {
      const focused = places.find(
        (slot) => String(slot) === active.dataset.picnicBasket,
      );
      if (focused !== undefined) focusBasket(nextBasket(state, focused, 1));
    }
  }, [state, ready]);
  function arrow(event: KeyboardEvent<HTMLButtonElement>, slot: Slot) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[
      event.key
    ];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    focusBasket(nextBasket(state, slot, step));
  }
  const last = state.served.at(-1);
  const note = complete
    ? copy.picnic
    : ready
      ? copy.ready
      : state.phase === 'pair' && last
        ? copy.pair(copy[last])
        : state.phase === 'mismatch'
          ? copy.mismatch
          : state.phase === 'one'
            ? copy.one
            : copy.start;
  return (
    <section
      className="picnic-baskets"
      data-picnic-baskets=""
      data-picnic-phase={state.phase}
      data-picnic-count={state.served.length}
      aria-labelledby={id}
      lang={locale}
    >
      <header className="picnic-head">
        <h2 id={id} tabIndex={-1} ref={heading}>
          {complete ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="picnic-home"
          data-picnic-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <ControlIcon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="picnic-board" ref={grid}>
        <img
          data-picnic-art=""
          src={complete ? picnic : blanket}
          alt={complete ? copy.picnic : ''}
          draggable={false}
        />
        {!complete && (
          <>
            <Wicker id={id} />
            {places.map((slot) => {
              const basket = basketAt(state, slot);
              const food = basket.state === 'closed' ? undefined : basket.treat;
              const matched = basket.state === 'matched';
              const location = copy.places[slot];
              const label = food
                ? (matched ? copy.matched : copy.opened)(location, copy[food])
                : copy.closed(location);
              return (
                <button
                  type="button"
                  key={slot}
                  className="picnic-basket"
                  data-picnic-basket={slot}
                  data-picnic-state={basket.state}
                  data-picnic-cue={!state.started && slot === 0}
                  aria-label={label}
                  aria-disabled={matched}
                  tabIndex={matched ? -1 : 0}
                  style={{
                    left: 39 + 23 * (slot % 3) + '%',
                    top: (slot < 3 ? 41 : 73) + '%',
                  }}
                  onKeyDown={(e) => arrow(e, slot)}
                  onClick={() => act({ type: 'open', slot })}
                >
                  <Basket
                    id={id}
                    food={food}
                    label={food ? copy[food] : ''}
                    matched={matched}
                  />
                </button>
              );
            })}
          </>
        )}
      </div>
      <div className="picnic-service">
        <div className="picnic-plates" role="group" aria-label={copy.feast}>
          {[0, 1, 2].map((n) => {
            const food = state.served[n];
            return (
              <span key={n} className="picnic-plate">
                {food && (
                  <PaintedTreat food={food} label={copy[food]} onPlate />
                )}
              </span>
            );
          })}
        </div>
        {state.phase === 'mismatch' && (
          <button
            type="button"
            data-picnic-action="close"
            data-picnic-cue="true"
            onClick={() => {
              const previous = state.open[0];
              act({ type: 'close' });
              if (previous !== undefined) focusBasket(previous);
            }}
          >
            <ControlIcon kind="close" />
            {copy.close}
          </button>
        )}
        {ready && (
          <button
            type="button"
            ref={serve}
            data-picnic-action="serve"
            data-picnic-cue="true"
            onClick={() => act({ type: 'serve' })}
          >
            <ControlIcon kind="serve" />
            {copy.serve}
          </button>
        )}
        {complete && (
          <button
            type="button"
            data-picnic-action="replay"
            onClick={() => act({ type: 'replay' })}
          >
            <ControlIcon kind="replay" />
            {copy.replay}
          </button>
        )}
      </div>
      <p className="picnic-note" role="status" aria-atomic="true">
        {note}
      </p>
    </section>
  );
}
