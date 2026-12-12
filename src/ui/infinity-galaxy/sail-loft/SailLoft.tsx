import { useEffect, useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import loft from './loft.webp';
import launch from './launch.webp';
import linen from './linen.webp';
import {
  boats,
  colourOf,
  loftPhase,
  opening,
  orders,
  pigments,
  workSail,
} from './colour';
import type { Boat, Colour, LoftState, Pigment, Sail } from './colour';
import { sailCopy } from './copy';
import './sail-loft.css';

const dipTime = 480;
const clothPath = 'M2 2Q43 51 98 97Q51 94 3 98Q6 54 2 2Z';
const paint: Record<Colour, string> = {
  white: '#f6efdb',
  blue: '#66a4c7',
  yellow: '#f1ca64',
  red: '#d87368',
  green: '#74ae87',
  orange: '#e89852',
  purple: '#aa85b7',
};
const marks: Record<Pigment, readonly [number, number]> = {
  blue: [23, 51],
  yellow: [23, 80],
  red: [58, 81],
};
const vats: Record<Pigment, number> = { blue: 210, yellow: 348, red: 486 };
const pictureMatrix = [1.68, -0.06, 0, 1.67, 190, 67] as const;
// Head, tack and clew of the boats' sails, in the 600 × 400 launch painting.
const fleetRigging: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  number,
])[] = [
  [105.9, 89.8, 105.9, 210.92, 231.24, 203.92],
  [275.76, 91.4, 275.4, 212.12, 403.5, 205.48],
  [450.78, 91.4, 450.42, 212.52, 583.62, 206.24],
];
function Mark({ dye }: { dye: Pigment }) {
  if (dye === 'blue')
    return (
      <g fill="none" strokeLinecap="round">
        <path
          d="M-14-4q4-5 9 0t9 0 10 0M-14 3q4-5 9 0t9 0 10 0"
          stroke="#fff1ce"
          strokeWidth="5.6"
        />
        <path
          d="M-14-4q4-5 9 0t9 0 10 0M-14 3q4-5 9 0t9 0 10 0"
          stroke="#245573"
          strokeWidth="3.3"
        />
      </g>
    );
  if (dye === 'yellow')
    return (
      <g strokeLinecap="round">
        <path
          d="M0-12v3m0 18v3m-12-12h3m18 0h3m-20.5-8.5 2 2m13 13 2 2m-17 0 2-2m13-13 2-2"
          stroke="#fff6d0"
          strokeWidth="4.6"
        />
        <path
          d="M0-12v3m0 18v3m-12-12h3m18 0h3m-20.5-8.5 2 2m13 13 2 2m-17 0 2-2m13-13 2-2"
          stroke="#745426"
          strokeWidth="2.6"
        />
        <circle r="5.8" fill="#ffe5a0" stroke="#715024" strokeWidth="2.3" />
      </g>
    );
  return (
    <g strokeLinejoin="round">
      <path
        d="m-8-10 7.5 10-7.5 10-7.5-10Zm16 3 5.5 7L8 7 2.5 0Z"
        fill="#963e49"
        stroke="#fff0d3"
        strokeWidth="2.3"
      />
    </g>
  );
}
function Material({ id }: { id: string }) {
  return (
    <svg className="sail-material" width="0" height="0" aria-hidden="true">
      <defs>
        <pattern
          id={id + '-linen'}
          width="42"
          height="42"
          patternUnits="userSpaceOnUse"
        >
          <image
            href={linen}
            width="42"
            height="42"
            preserveAspectRatio="xMidYMid slice"
          />
        </pattern>
      </defs>
    </svg>
  );
}
function Fabric({ dyes, id }: { dyes: readonly Pigment[]; id: string }) {
  return (
    <>
      <path
        data-sail-fabric=""
        d={clothPath}
        fill={paint[colourOf(dyes)]}
        stroke="#69583f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={clothPath}
        fill={`url(#${id}-linen)`}
        opacity=".23"
        style={{ mixBlendMode: 'multiply' }}
      />
      <path
        d="M6 15q2 43 .5 78 39-2 79 1M9 10q30 38 73 77"
        stroke="#fff3cd"
        opacity=".8"
        fill="none"
        strokeDasharray="2.3 2"
        strokeWidth="1.25"
      />
      <path
        d="M3 3l2 8 4-.5M4 96l7-1m83 1-7-2"
        stroke="#ae9062"
        fill="none"
        strokeWidth="1.4"
      />
      {pigments
        .filter((d) => dyes.includes(d))
        .map((d) => (
          <g
            key={d}
            data-sail-mark={d}
            transform={`translate(${marks[d][0]} ${marks[d][1]})`}
          >
            <Mark dye={d} />
          </g>
        ))}
    </>
  );
}
function Vat({ dye, front }: { dye: Pigment; front: boolean }) {
  const x = vats[dye];
  if (front)
    return (
      <g transform={`translate(${x} 301)`} strokeLinejoin="round">
        <path
          d="M-42 0q41 16 84 0l-7 37c-11 13-59 13-70 0Z"
          fill="#a8784f"
          stroke="#604c35"
          strokeWidth="3.8"
        />
        <path
          d="M-38 12q38 14 76 0m-71 21q31 12 62 0"
          fill="none"
          stroke="#d3c7a6"
          strokeWidth="3.2"
        />
        <path
          d="m-23 13 3 24m39-24-2 23m-8-38 1 11q2 5 5-1V5"
          fill="none"
          stroke="#78583c"
          strokeWidth="2"
        />
        <rect
          x="-18"
          y="12"
          width="36"
          height="24"
          rx="8"
          fill="#f3e5c4"
          stroke="#806a45"
          strokeWidth="1.5"
        />
        <g data-sail-vat-mark={dye} transform="translate(0 24) scale(.83)">
          <Mark dye={dye} />
        </g>
      </g>
    );
  return (
    <g transform={`translate(${x} 301)`}>
      <ellipse cy="41" rx="39" ry="7" fill="#4d4634" opacity=".24" />
      <ellipse
        rx="43"
        ry="13"
        fill="#d2a471"
        stroke="#695139"
        strokeWidth="3.3"
      />
      <ellipse
        data-sail-pool={dye}
        rx="37"
        ry="8.5"
        fill={paint[dye]}
        stroke="#685443"
        strokeWidth="1.3"
      />
      <path
        d="M-24-1q8-2 15-1m17 3 9-.7"
        stroke="#fff4d8"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}
function WorkingCloth({ state, id }: { state: LoftState; id: string }) {
  const cloth = useRef<SVGGElement>(null),
    rope = useRef<SVGLineElement>(null),
    wheel = useRef<SVGGElement>(null);
  const down = state.motion === 'dipping',
    moving = down || state.motion === 'lifting',
    dye = state.pending;
  const dyes = state.selected === null ? [] : state.sails[state.selected].dyes;
  useLayoutEffect(() => {
    const fabric = cloth.current,
      cord = rope.current,
      pin = wheel.current;
    if (!fabric || !cord || !pin) return;
    const dipped = [0.94, -0.55, 0.25, 1.1, (dye ? vats[dye] : 210) - 25, 209];
    function pose(t: number) {
      const m = pictureMatrix.map((v, i) => v + ((dipped[i] ?? v) - v) * t);
      fabric?.setAttribute('transform', `matrix(${m.join(' ')})`);
      cord?.setAttribute('x1', String(m[4]));
      cord?.setAttribute('x2', String(m[4]));
      cord?.setAttribute('y2', String((m[5] ?? 67) + 5));
      pin?.setAttribute('transform', `translate(${m[4]} 42)`);
    }
    if (
      !moving ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      fabric.closest('[data-motion="off"]')
    ) {
      pose(down ? 1 : 0);
      return;
    }
    pose(down ? 0 : 1);
    const start = performance.now();
    let frame = 0;
    function advance(now: number) {
      const raw = Math.max(0, Math.min(1, (now - start) / (dipTime - 90))),
        eased = raw * raw * (3 - 2 * raw);
      pose(down ? eased : 1 - eased);
      if (raw < 1) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [moving, down, dye]);
  return (
    <>
      <line
        ref={rope}
        x1="190"
        x2="190"
        y1="42"
        y2="72"
        stroke="#725a3f"
        strokeWidth="2.5"
      />
      <g ref={wheel} transform="translate(190 42)">
        <circle r="4" fill="#ae8557" stroke="#594d37" strokeWidth="2" />
      </g>
      <g
        ref={cloth}
        data-sail-cloth=""
        data-sail-colour={colourOf(dyes)}
        transform={`matrix(${pictureMatrix.join(' ')})`}
      >
        <Fabric dyes={dyes} id={id} />
        <circle
          cx="3"
          cy="4"
          r="2"
          fill="none"
          stroke="#94764f"
          strokeWidth="1.4"
        />
      </g>
    </>
  );
}
function GoalSwatch({
  boat,
  id,
  cue,
}: {
  boat: Boat;
  id: string;
  cue: boolean;
}) {
  return (
    <g
      data-sail-target=""
      data-sail-colour={colourOf(orders[boat])}
      data-sail-cue={cue}
      transform="translate(432 49) rotate(3)"
    >
      <rect
        x="1"
        y="4"
        width="133"
        height="132"
        rx="5"
        fill="#594a37"
        opacity=".28"
      />
      <rect
        width="133"
        height="132"
        rx="5"
        fill="#f4e3ba"
        stroke={cue ? '#8f652c' : '#977e57'}
        strokeWidth={cue ? 4 : 2.5}
      />
      <rect
        x="5"
        y="5"
        width="123"
        height="122"
        rx="3"
        fill="none"
        stroke={cue ? '#f8cb72' : '#cab38a'}
        strokeWidth="2"
      />
      <g transform="translate(17 19) scale(.98)">
        <Fabric dyes={orders[boat]} id={id} />
      </g>
      <path
        d="m54-5 22 1-3 15-17-1Z"
        fill="#af8b55"
        stroke="#715837"
        strokeWidth="2"
      />
      <circle cx="65" cy="2" r="2.5" fill="#e1c98d" />
    </g>
  );
}
function BoatPicture({
  boat,
  sail,
  id,
}: {
  boat: Boat;
  sail: Sail;
  id: string;
}) {
  const trim = ['#448777', '#aa673f', '#76638f'][boat];
  return (
    <svg viewBox="0 0 104 70" aria-hidden="true" className="sail-boat-picture">
      <path
        d="M6 59q10-2 16 1t17 0 18 0 18 0 17 0"
        stroke="#87b8bd"
        strokeWidth="2.8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M35 51V6m1 37 37-1"
        stroke="#755536"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {sail.hoisted ? (
        <g
          data-sail-raised=""
          data-sail-colour={colourOf(sail.dyes)}
          transform="matrix(.42 -.01 0 .4 35 4)"
        >
          <Fabric dyes={sail.dyes} id={id} />
        </g>
      ) : (
        <>
          <path
            d="M36 5q9-4 18 2l-18 4Z"
            fill={trim}
            stroke="#766241"
            strokeWidth="1.2"
          />
          <path d="m35 11 31 36" stroke="#ae9066" strokeWidth="1.2" />
          <g transform="translate(40 43)">
            <path
              d="M1 0q12-3 23 .5l1 5q-11 4-24 0Z"
              fill={paint[colourOf(sail.dyes)]}
              stroke="#856f4e"
              strokeWidth="1.2"
            />
            <path d="m7-1 1 7m10-7 1 7" stroke="#a79775" strokeWidth="1.3" />
          </g>
        </>
      )}
      <path
        d={
          [
            'M7 45q35 9 88-3Q79 64 28 59Z',
            'M8 43q38 12 87 2L83 57q-36 11-65-1Z',
            'M7 45q35 8 87-3L72 61l-46-2Z',
          ][boat]
        }
        fill={trim}
        stroke="#534b36"
        strokeWidth="2.2"
      />
      <path
        d="M14 48q36 8 74-1"
        stroke="#efcf94"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Finale({ state, id }: { state: LoftState; id: string }) {
  return (
    <svg className="sail-overlay" viewBox="0 0 600 400" aria-hidden="true">
      {boats.map((boat) => {
        const points = fleetRigging[boat];
        if (!points) return null;
        const [hx, hy, tx, ty, cx, cy] = points;
        return (
          <g
            key={boat}
            data-sail-fleet={boat}
            data-sail-colour={colourOf(state.sails[boat].dyes)}
            transform={`matrix(${(cx - tx) / 100} ${(cy - ty) / 100} ${(tx - hx) / 100} ${(ty - hy) / 100} ${hx} ${hy})`}
          >
            <Fabric dyes={state.sails[boat].dyes} id={id} />
          </g>
        );
      })}
    </svg>
  );
}
function ToolIcon({
  kind,
}: {
  kind: 'home' | 'rinse' | 'hoist' | 'launch' | 'replay';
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
      {kind === 'rinse' && (
        <>
          <path
            d="M13 3C10 10 5 13 5 18a8 8 0 0 0 16 0c0-5-5-10-8-15Z"
            fill="#89d4df"
            stroke="#315c6d"
            strokeWidth="2"
          />
          <path d="M6 29q5-4 10 0t10 0 10 0m-2-12a6 6 0 0 0-10-4m0-4v5h5" />
        </>
      )}
      {(kind === 'hoist' || kind === 'launch') && (
        <>
          <path
            d="M10 25V4m1 0 17 17-17 1Z"
            fill="#e3c180"
            stroke="#795b37"
            strokeWidth="2"
          />
          <path
            d="m4 24 30-1-8 7H11Z"
            fill="#81a6a0"
            stroke="#40584e"
            strokeWidth="2"
          />
          {kind === 'hoist' ? (
            <path d="M33 16V4m-4 4 4-4 4 4" />
          ) : (
            <path d="m28 10 8-.5m-4-4 5 4-5 5" />
          )}
        </>
      )}
      {kind === 'replay' && (
        <path d="M32 12C24-1 7 4 8 18s19 18 25 5m0-19v9H23" />
      )}
    </svg>
  );
}

export function SailLoft({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(workSail, opening),
    copy = sailCopy(locale),
    id = useId();
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const request = useRef<{
    from: HTMLButtonElement;
    step: 'boat' | 'dye' | 'rinse' | 'hoist';
  } | null>(null);
  const phase = loftPhase(state),
    fleet = phase === 'fleet',
    ready = phase === 'ready';
  const moving = phase === 'dipping' || phase === 'lifting';
  const selected = state.selected,
    current = selected === null ? null : state.sails[selected],
    dyes = current?.dyes ?? [];
  const count = state.sails.filter((s) => s.hoisted).length;
  const canDye = phase === 'white' || phase === 'one';
  const canRinse = Boolean(current && dyes.length && !moving);
  useEffect(() => {
    if (!moving) return;
    const timer = window.setTimeout(() => act({ type: 'advance' }), dipTime);
    return () => window.clearTimeout(timer);
  }, [moving, phase]);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [fleet]);
  useLayoutEffect(() => {
    const job = request.current;
    if (!job || moving) return;
    request.current = null;
    if (job.from.isConnected && document.activeElement !== job.from) return;
    let selector = '';
    if (ready) selector = '[data-sail-action="launch"]';
    else if (phase === 'match') selector = '[data-sail-action="hoist"]';
    else if (phase === 'wrong') selector = '[data-sail-action="rinse"]';
    else if (job.step === 'hoist')
      selector = '[data-sail-boat][data-sail-hoisted="false"]';
    else if (job.step !== 'dye') selector = '[data-sail-dye]';
    if (selector)
      root.current?.querySelector<HTMLButtonElement>(selector)?.focus();
  }, [state, moving, phase, ready]);
  function remember(
    e: MouseEvent<HTMLButtonElement>,
    step: 'boat' | 'dye' | 'rinse' | 'hoist',
  ) {
    request.current = e.detail === 0 ? { from: e.currentTarget, step } : null;
  }
  function sideways(e: KeyboardEvent<HTMLButtonElement>, key: string) {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.metaKey ||
      !['ArrowLeft', 'ArrowRight'].includes(e.key)
    )
      return;
    const row = Array.from(
      root.current?.querySelectorAll<HTMLButtonElement>(
        `[${key}][aria-disabled="false"]`,
      ) ?? [],
    );
    if (!row.length) return;
    e.preventDefault();
    e.stopPropagation();
    row[
      (row.indexOf(e.currentTarget) +
        (e.key === 'ArrowRight' ? 1 : -1) +
        row.length) %
        row.length
    ]?.focus();
  }
  const note =
    phase === 'choose'
      ? count
        ? copy.another
        : copy.choose
      : phase === 'white'
        ? copy.first
        : phase === 'one'
          ? state.same
            ? copy.same
            : copy.second
          : phase === 'dipping'
            ? copy.dipping
            : phase === 'lifting'
              ? copy.lifting
              : phase === 'wrong'
                ? copy.wrong
                : phase === 'match'
                  ? copy.match
                  : ready
                    ? copy.ready
                    : copy.fleet;
  return (
    <section
      ref={root}
      className="sail-loft"
      data-sail-loft=""
      data-sail-phase={phase}
      data-sail-selected={selected ?? ''}
      data-sail-count={count}
      data-sail-dyes={dyes.join(',')}
      data-sail-colour={colourOf(dyes)}
      lang={locale}
      aria-labelledby={id}
    >
      <Material id={id} />
      <header className="sail-head">
        <h2 id={id} ref={heading} tabIndex={-1}>
          {fleet ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="sail-home"
          data-sail-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <ToolIcon kind="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="sail-stage">
        <img
          data-sail-art=""
          src={fleet ? launch : loft}
          alt={fleet ? copy.fleet : ''}
          draggable={false}
        />
        {fleet ? (
          <Finale state={state} id={id} />
        ) : (
          <>
            <svg
              className="sail-overlay"
              viewBox="0 0 600 400"
              role="img"
              aria-label={
                selected === null
                  ? copy.cloth
                  : copy.boat(
                      copy.target,
                      copy[orders[selected][0]],
                      copy[orders[selected][1]],
                    )
              }
            >
              <path
                d="M154 40q190 6 364-1"
                fill="none"
                stroke="#685037"
                strokeWidth="3"
              />
              {pigments.map((d) => (
                <Vat dye={d} key={d} front={false} />
              ))}
              {!ready && <WorkingCloth state={state} id={id} />}
              {selected !== null && (
                <GoalSwatch boat={selected} id={id} cue={canDye} />
              )}
              {pigments.map((d) => (
                <Vat dye={d} key={d} front />
              ))}
            </svg>
            {pigments.map((d) => (
              <button
                type="button"
                key={d}
                data-sail-dye={d}
                className="sail-vat"
                style={{ left: vats[d] / 6 + '%' }}
                aria-label={copy.dip(copy[d])}
                aria-pressed={dyes.includes(d)}
                aria-disabled={!canDye}
                tabIndex={canDye ? 0 : -1}
                onKeyDown={(e) => sideways(e, 'data-sail-dye')}
                onClick={(e) => {
                  if (canDye) {
                    remember(e, 'dye');
                    act({ type: 'dye', pigment: d });
                  }
                }}
              />
            ))}
          </>
        )}
      </div>
      {!fleet && (
        <div
          className="sail-boats"
          role="group"
          aria-label={copy.boats}
          data-sail-cue={phase === 'choose'}
        >
          {boats.map((boat) => {
            const sail = state.sails[boat],
              disabled = sail.hoisted || moving;
            const label = copy.boat(
              copy.names[boat],
              copy[orders[boat][0]],
              copy[orders[boat][1]],
            );
            return (
              <button
                type="button"
                key={boat}
                data-sail-boat={boat}
                data-sail-hoisted={sail.hoisted}
                aria-label={sail.hoisted ? label + ' ' + copy.hoisted : label}
                aria-pressed={boat === selected}
                aria-disabled={disabled}
                tabIndex={sail.hoisted ? -1 : 0}
                onKeyDown={(e) => sideways(e, 'data-sail-boat')}
                onClick={(e) => {
                  if (!disabled) {
                    remember(e, 'boat');
                    act({ type: 'boat', boat });
                  }
                }}
              >
                <BoatPicture boat={boat} sail={sail} id={id} />
              </button>
            );
          })}
        </div>
      )}
      <div className="sail-foot">
        <p role="status" aria-atomic="true">
          {note}
          {selected !== null && !moving && (
            <span className="sail-spoken">
              {' '}
              {copy.cloth}:{' '}
              {dyes.length ? dyes.map((d) => copy[d]).join(', ') : copy.white}.
            </span>
          )}
        </p>
        <div className="sail-actions">
          {canRinse && (
            <button
              type="button"
              data-sail-action="rinse"
              data-sail-cue={phase === 'wrong'}
              onClick={(e) => {
                remember(e, 'rinse');
                act({ type: 'rinse' });
              }}
            >
              <ToolIcon kind="rinse" />
              {copy.rinse}
            </button>
          )}
          {phase === 'match' && (
            <button
              type="button"
              data-sail-action="hoist"
              data-sail-cue="true"
              onClick={(e) => {
                remember(e, 'hoist');
                act({ type: 'hoist' });
              }}
            >
              <ToolIcon kind="hoist" />
              {copy.hoist}
            </button>
          )}
          {ready && (
            <button
              type="button"
              data-sail-action="launch"
              data-sail-cue="true"
              onClick={() => act({ type: 'launch' })}
            >
              <ToolIcon kind="launch" />
              {copy.launch}
            </button>
          )}
          {fleet && (
            <button
              type="button"
              data-sail-action="replay"
              onClick={() => act({ type: 'replay' })}
            >
              <ToolIcon kind="replay" />
              {copy.replay}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
