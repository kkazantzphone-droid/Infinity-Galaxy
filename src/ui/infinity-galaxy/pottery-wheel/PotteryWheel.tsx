import { useId, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import {
  bands,
  freshClay,
  levels,
  limitWidth,
  opening,
  orders,
  silhouette,
  targets,
  turnWheel,
  widthStep,
  withinOrder,
} from './clay';
import type { Band, Order, Profile } from './clay';
import { potteryCopy } from './copy';
import workshop from './workshop.webp';
import market from './market.webp';
import './pottery-wheel.css';

const wheelX = 325,
  wheelY = 307;
// Contact points on the front shelf of the mountain stall.
const stations: Record<Order, readonly [number, number]> = {
  bowl: [258, 280],
  jar: [438, 280],
};

function Vessel({
  order,
  clay,
  fired,
  working = false,
}: {
  order: Order;
  clay: Profile;
  fired: boolean;
  working?: boolean;
}) {
  const id = useId(),
    path = silhouette(order, clay),
    y = levels[order].rim,
    m = levels[order].belly;
  const stops = fired
    ? order === 'bowl'
      ? ['#8c977b', '#e8d99b', '#d2c890', '#74948a']
      : ['#984a2c', '#d9844c', '#c46b39', '#93462d']
    : ['#986044', '#dfa579', '#c5825f', '#84533f'];
  return (
    <g>
      <defs>
        <linearGradient id={id + '-glaze'}>
          <stop stopColor={stops[0]} />
          <stop offset=".29" stopColor={stops[1]} />
          <stop offset=".66" stopColor={stops[2]} />
          <stop offset="1" stopColor={stops[3]} />
        </linearGradient>
        <clipPath id={id + '-clip'}>
          <path d={path} />
        </clipPath>
      </defs>
      <path
        data-pottery-vessel=""
        data-pottery-clay={working ? '' : undefined}
        d={path}
        fill={`url(#${id}-glaze)`}
        stroke={fired ? '#614a36' : '#724e3f'}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${id}-clip)`} fill="none">
        {[y + 16, y + 24, m + 16, m + 24, -12].map((h) => (
          <path
            key={h}
            d={`M-126 ${h}Q0 ${h + 17} 126 ${h}`}
            stroke="#664d43"
            opacity=".27"
            strokeWidth="2.3"
          />
        ))}
        {!fired && (
          <path
            d={`M-125 ${m - 6}Q0 ${m + 13} 125 ${m - 6}`}
            stroke="#b47051"
            strokeWidth="3"
          />
        )}
        {fired && (
          <g
            data-pottery-glaze={order === 'bowl' ? 'blue-loops' : 'ochre-dots'}
          >
            {[y + 13, -25, -14].map((h) => (
              <path
                key={h}
                d={`M-126 ${h}Q0 ${h + 15} 126 ${h}`}
                stroke={order === 'bowl' ? '#477d87' : '#edbc7f'}
                strokeWidth={order === 'bowl' ? 5 : 4}
              />
            ))}
            {[-96, -64, -32, 0, 32, 64, 96].map((x) => (
              <ellipse
                key={x}
                cx={x}
                cy={m + 3 - Math.abs(x) * 0.06}
                rx={order === 'bowl' ? 10 : 8.5}
                ry={order === 'bowl' ? 11 : 9}
                fill={order === 'bowl' ? 'none' : '#f1bf80'}
                stroke={order === 'bowl' ? '#376681' : '#e6ac6c'}
                strokeWidth={order === 'bowl' ? 5 : 1}
              />
            ))}
          </g>
        )}
      </g>
      <ellipse
        cy={y}
        rx={clay.rim}
        ry={5 + clay.rim * 0.05}
        fill={fired ? (order === 'bowl' ? '#648c83' : '#8c492d') : '#8c5c45'}
        stroke={fired ? (order === 'bowl' ? '#397282' : '#e29a5c') : '#a37253'}
        strokeWidth="3.1"
      />
      <path
        d={`M${-clay.rim * 0.76} ${y - 1}Q0 ${y - 9} ${clay.rim * 0.76} ${y - 1}`}
        stroke="#523f32"
        strokeWidth="1.8"
        opacity=".7"
        fill="none"
      />
    </g>
  );
}
function Guides({
  order,
  clay,
  selected,
}: {
  order: Order;
  clay: Profile;
  selected: Band;
}) {
  const shape = silhouette(order, targets[order]);
  return (
    <g>
      <path
        d={shape}
        fill="none"
        stroke="#483f35"
        strokeWidth="5.6"
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      <path
        data-pottery-outline=""
        d={shape}
        fill="none"
        stroke="#fff1cb"
        strokeWidth="3.2"
        strokeDasharray="3 7"
        strokeLinecap="round"
      />
      {bands.map((band) => {
        const y = levels[order][band],
          rad = clay[band],
          pick = band === selected;
        return (
          <g
            key={band}
            data-pottery-handle={band}
            data-pottery-width={rad}
            data-pottery-y={wheelY + y}
            data-pottery-x={wheelX + rad}
            transform={`translate(0 ${y})`}
          >
            {pick && (
              <path
                d={`M${-rad} 0Q0 14 ${rad} 0`}
                fill="none"
                stroke="#fff1cc"
                strokeWidth="2.3"
                strokeDasharray="3 4"
              />
            )}
            {[-1, 1].map((side) => (
              <g key={side} transform={`translate(${side * rad} 0)`}>
                <circle
                  r={pick ? 8 : 4}
                  fill={pick ? '#ffe5a3' : '#ab7959'}
                  stroke="#644b37"
                  strokeWidth={pick ? 2.3 : 1.6}
                />
                {pick && (
                  <path
                    d="M-4 0h8m-6-2-2 2 2 2m4-4 2 2-2 2"
                    fill="none"
                    stroke="#675139"
                    strokeWidth="1.1"
                  />
                )}
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
type Tool =
  | 'home'
  | 'rim'
  | 'belly'
  | 'foot'
  | 'narrow'
  | 'wide'
  | 'undo'
  | 'check'
  | 'fire'
  | 'market'
  | 'replay';
function Icon({ kind }: { kind: Tool }) {
  return (
    <svg
      viewBox="0 0 42 36"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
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
      {(kind === 'rim' || kind === 'belly' || kind === 'foot') && (
        <>
          <path
            d="M14 5h14q-4 6 1 11 7 11-3 15H16q-10-4-3-15 5-5 1-11Z"
            fill="#b7815f"
            stroke="#6b4c39"
            strokeWidth="1.7"
          />
          <path
            d={
              kind === 'rim'
                ? 'M12 5q9 3 18 0'
                : kind === 'belly'
                  ? 'M10 19q11 4 22 0'
                  : 'M14 30q7 2 14 0'
            }
            stroke="#ffdf8a"
            strokeWidth="4.3"
          />
        </>
      )}
      {(kind === 'narrow' || kind === 'wide') && (
        <g>
          <path d="M21 7v22" strokeDasharray="2 4" strokeWidth="1.5" />
          <path
            d={
              kind === 'wide'
                ? 'M16 17H4l5-5m-5 5 5 5m17-5h12l-5-5m5 5-5 5'
                : 'M3 17h12l-5-5m5 5-5 5m29-5H27l5-5m-5 5 5 5'
            }
          />
        </g>
      )}
      {kind === 'undo' && <path d="M7 16h15q13 0 10 11m-16-19-9 8 9 8" />}
      {kind === 'check' && (
        <>
          <path
            d="M7 8h13l6 9-6 11H7Z"
            fill="#e1c494"
            stroke="#71583f"
            strokeWidth="1.6"
          />
          <path d="m20 20 5 5L37 9" strokeWidth="3.4" />
        </>
      )}
      {kind === 'fire' && (
        <>
          <path
            d="M5 31V17Q5 4 20 4q16 0 16 13v14Z"
            fill="#c3845b"
            stroke="#694835"
            strokeWidth="2"
          />
          <path d="M11 30V20q0-9 10-9t10 9v10Z" fill="#534638" stroke="none" />
          <path
            d="M21 14q2 6 5 8 1 6-5 7-7-1-5-7 3 1 5-8Z"
            fill="#ffd47a"
            stroke="none"
          />
        </>
      )}
      {kind === 'market' && (
        <>
          <path d="m5 14 5-8h23l4 8Zm3 1v15m26-15v15M5 29h32" fill="#dcc28a" />
          <path
            d="M14 24q-5-3-2-7h7q3 4-2 7Zm10 0q-4-5 0-8l-1-3h6l-1 3q4 5 0 8Z"
            fill="#98b9ad"
            strokeWidth="1.4"
          />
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
export function PotteryWheel({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(turnWheel, opening),
    [live, setLive] = useState<{ band: Band; width: number } | null>(null);
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    focus = useRef<{ from: HTMLButtonElement; to: string } | null>(null);
  const drag = useRef<{ id: number; band: Band; side: number } | null>(null);
  const id = useId(),
    copy = potteryCopy(locale),
    order = state.active,
    marketOpen = state.phase === 'market',
    ready = state.phase === 'ready';
  const pot = order ? state.pots[order] : null,
    clay = pot
      ? live
        ? { ...pot.clay, [live.band]: live.width }
        : pot.clay
      : freshClay;
  const count = orders.filter((o) => state.pots[o].fired).length;
  const currentBand = live?.band ?? state.band;
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [marketOpen]);
  useLayoutEffect(() => {
    const job = focus.current;
    if (!job) return;
    focus.current = null;
    if (!job.from.isConnected || document.activeElement === job.from)
      root.current?.querySelector<HTMLButtonElement>(job.to)?.focus();
  }, [state]);
  function next(from: HTMLButtonElement | null, to: string) {
    focus.current = from ? { from, to } : null;
  }
  function pointer(e: PointerEvent<HTMLButtonElement>) {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) * 600) / b.width - wheelX,
      y: ((e.clientY - b.top) * 400) / b.height - wheelY,
    };
  }
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!order || !pot || !e.isPrimary || e.button !== 0) return;
    const p = pointer(e);
    if (Math.abs(p.x) > 144 || p.y < levels[order].rim - 29 || p.y > 8) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const band = bands.reduce((a, b) =>
      Math.abs(p.y - levels[order][a]) <= Math.abs(p.y - levels[order][b])
        ? a
        : b,
    );
    const side = p.x < 0 ? -1 : 1;
    drag.current = { id: e.pointerId, band, side };
    act({ type: 'band', band });
    setLive({ band, width: limitWidth(Math.abs(p.x)) });
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setLive({ band: d.band, width: limitWidth(d.side * pointer(e).x) });
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    act({
      type: 'shape',
      band: d.band,
      width: limitWidth(d.side * pointer(e).x),
    });
    setLive(null);
  }
  function cancel() {
    drag.current = null;
    setLive(null);
  }
  function nudge(sign: number) {
    if (order && pot)
      act({
        type: 'shape',
        band: state.band,
        width: pot.clay[state.band] + sign * widthStep,
      });
  }
  function keys(e: KeyboardEvent<HTMLElement>) {
    if (
      !order ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    )
      return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      nudge(e.key === 'ArrowLeft' ? -1 : 1);
    else {
      const index =
        (bands.indexOf(state.band) +
          (e.key === 'ArrowUp' ? -1 : 1) +
          bands.length) %
        bands.length;
      act({ type: 'band', band: bands[index] ?? 'rim' });
    }
  }
  function check(from: HTMLButtonElement | null) {
    if (!order || !pot) return;
    next(
      from,
      bands.every((b) => withinOrder(order, pot.clay, b))
        ? '[data-pottery-action="fire"]'
        : '[data-pottery-scene]',
    );
    act({ type: 'check' });
  }
  const note = marketOpen
    ? copy.stall
    : ready
      ? copy.ready
      : state.phase === 'review'
        ? copy.match
        : order
          ? state.feedback === 'retry'
            ? copy.retry
            : copy.shape
          : count
            ? copy.another
            : copy.choose;
  return (
    <section
      ref={root}
      className="pottery-wheel"
      data-pottery-wheel=""
      data-pottery-phase={state.phase}
      data-pottery-active={order ?? ''}
      data-pottery-band={currentBand}
      data-pottery-count={count}
      data-pottery-feedback={state.feedback}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="pottery-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {marketOpen ? copy.ending : copy.title}
        </h2>
        <StoryButton
          className="pottery-home"
          data-pottery-action="home"
          aria-label={copy.home}
          press={onHome}
        >
          <Icon kind="home" />
          <span>{copy.home}</span>
        </StoryButton>
      </header>
      <div className="pottery-picture">
        <img
          data-pottery-art=""
          src={marketOpen ? market : workshop}
          alt={marketOpen ? copy.stall : ''}
          draggable={false}
        />
        <svg
          data-pottery-track=""
          className="pottery-overlay"
          viewBox="0 0 600 400"
          aria-hidden="true"
        >
          {marketOpen ? (
            orders.map((o) => (
              <g
                key={o}
                data-pottery-market={o}
                transform={`translate(${stations[o].join(' ')}) scale(.67)`}
              >
                <ellipse
                  cy="2"
                  rx={state.pots[o].clay.foot + 5}
                  ry="6"
                  fill="#534638"
                  opacity=".34"
                />
                <Vessel order={o} clay={state.pots[o].clay} fired />
              </g>
            ))
          ) : (
            <g transform={`translate(${wheelX} ${wheelY})`}>
              {order ? (
                <>
                  <ellipse
                    cy="2"
                    rx={clay.foot + 5}
                    ry="7"
                    fill="#574639"
                    opacity=".36"
                  />
                  <Vessel order={order} clay={clay} fired={false} working />
                  <Guides order={order} clay={clay} selected={currentBand} />
                </>
              ) : state.lastFired ? (
                <g data-pottery-kiln-result={state.lastFired}>
                  <ellipse
                    cy="2"
                    rx={state.pots[state.lastFired].clay.foot + 5}
                    ry="7"
                    fill="#574639"
                    opacity=".36"
                  />
                  <Vessel
                    order={state.lastFired}
                    clay={state.pots[state.lastFired].clay}
                    fired
                  />
                </g>
              ) : (
                !ready && (
                  <g>
                    <ellipse
                      cy="1"
                      rx="38"
                      ry="6"
                      fill="#604739"
                      opacity=".28"
                    />
                    <path
                      d="M-35-2q0-25 16-31 16-10 33 0Q37-25 35-2q-31 8-70 0Z"
                      fill="#bf8768"
                      stroke="#75553e"
                      strokeWidth="2.3"
                    />
                    <path
                      d="M-19-21q10-8 22-4"
                      stroke="#dfae87"
                      strokeWidth="3"
                      fill="none"
                      strokeLinecap="round"
                    />
                  </g>
                )
              )}
            </g>
          )}
        </svg>
        {order && (
          <button
            type="button"
            data-pottery-scene=""
            className="pottery-scene"
            aria-label={copy.wheel}
            onKeyDown={keys}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={cancel}
            onLostPointerCapture={cancel}
          />
        )}
      </div>
      {!marketOpen && (
        <div
          className="pottery-orders"
          role="group"
          aria-label={copy.start}
          data-pottery-cue={state.phase === 'choose'}
        >
          {orders.map((o) => (
            <Press
              key={o}
              data-pottery-order={o}
              aria-pressed={o === order}
              data-pottery-fired={state.pots[o].fired}
              aria-disabled={state.pots[o].fired}
              tabIndex={state.pots[o].fired ? -1 : 0}
              aria-label={
                copy[o] + (state.pots[o].fired ? ' · ' + copy.fired : '')
              }
              press={(from) => {
                if (state.pots[o].fired) return;
                cancel();
                next(from, '[data-pottery-scene]');
                act({ type: 'order', order: o });
              }}
            >
              <svg viewBox="-126 -207 252 217" aria-hidden="true">
                <Vessel
                  order={o}
                  clay={state.pots[o].fired ? state.pots[o].clay : targets[o]}
                  fired
                />
              </svg>
              <span>{copy[o]}</span>
              {state.pots[o].fired && (
                <span className="pottery-seal" aria-hidden="true">
                  ✓
                </span>
              )}
            </Press>
          ))}
        </div>
      )}
      {order && (
        <div className="pottery-tools" onKeyDown={keys}>
          <div className="pottery-bands" role="group" aria-label={copy.bands}>
            {bands.map((band) => (
              <Press
                key={band}
                data-pottery-select={band}
                aria-label={copy[band]}
                aria-pressed={currentBand === band}
                press={() => act({ type: 'band', band })}
              >
                <Icon kind={band} />
              </Press>
            ))}
          </div>
          <div className="pottery-widths">
            {(['narrow', 'wide'] as const).map((a) => (
              <Press
                key={a}
                data-pottery-action={a}
                aria-label={copy[a]}
                press={() => nudge(a === 'narrow' ? -1 : 1)}
              >
                <Icon kind={a} />
              </Press>
            ))}
          </div>
        </div>
      )}
      <div className="pottery-foot">
        <p role="status" aria-atomic="true">
          {note}
          {order && (
            <span className="pottery-spoken">
              {' '}
              {copy[currentBand]} {clay[currentBand]}.
            </span>
          )}
        </p>
        <div className="pottery-actions">
          {order && pot && (
            <Press
              data-pottery-action="undo"
              aria-label={copy.undo}
              aria-disabled={!pot.undo.length}
              press={() => act({ type: 'undo' })}
            >
              <Icon kind="undo" />
            </Press>
          )}
          {order && state.phase !== 'review' && (
            <Press data-pottery-action="check" press={check}>
              <Icon kind="check" />
              {copy.check}
            </Press>
          )}
          {state.phase === 'review' && (
            <Press
              data-pottery-action="fire"
              data-pottery-cue="true"
              press={(from) => {
                next(
                  from,
                  count === 1
                    ? '[data-pottery-action="market"]'
                    : '[data-pottery-order][data-pottery-fired="false"]',
                );
                act({ type: 'fire' });
              }}
            >
              <Icon kind="fire" />
              {copy.fire}
            </Press>
          )}
          {ready && (
            <Press
              data-pottery-action="market"
              data-pottery-cue="true"
              press={() => act({ type: 'market' })}
            >
              <Icon kind="market" />
              {copy.market}
            </Press>
          )}
          {marketOpen && (
            <Press
              data-pottery-action="replay"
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
