import { useLayoutEffect, useReducer, useRef, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { Candle, DipGuide, Fan, Goal, Guide, Motif, Pot } from './CandleArt';
import {
  centers,
  opening,
  pigments,
  ready,
  surface,
  workshop,
  type Holder,
  type Point,
  type State,
} from './wax';
import { candleCopy } from './copy';
import cottage from './cottage.webp';
import windows from './windows.webp';
import './candle.css';
const icons = {
  home: 'M3 7l9-4 9 4 8-4v22l-8 4-9-4-9 4ZM12 3v22M21 7v22',
  down: 'M16 4v24m-8-8 8 8 8-8',
  up: 'M16 28V4m-8 8 8-8 8 8',
  lift: 'M4 23q13 5 24 0M16 22V4m-7 7 7-7 7 7',
  fan: 'm16 27-12-15q9-15 24-1Zm0 0L10 9m6 18 2-22m-2 22 8-16',
  peel: 'M5 19q13 4 17-11v8h6q-5 13-21 7Zm17-11-6 4',
  keep: 'M4 19l7 7L28 7',
  show: 'M7 27V12q9-16 18 0v15Zm2-1h14M16 7v18',
  replay: 'M5 17a11 11 0 1 1 6 10M4 7v11h10',
};
const holders: Holder[] = ['moon', 'leaf'];
const statusKeys = [
  'moonGoal',
  'leafGoal',
  'dip',
  'dry',
  'wet',
  'solid',
  'thicker',
  'peeled',
  'need',
  'needFoot',
  'next',
  'ready',
  'windows',
  'full',
] as const;
function Control({
  id,
  label,
  press,
  text = false,
  lead = false,
  disabled = false,
}: {
  id: keyof typeof icons;
  label: string;
  press: () => void;
  text?: boolean;
  lead?: boolean;
  disabled?: boolean;
}) {
  return (
    <StoryButton
      data-candle-action={id}
      title={label}
      aria-label={label}
      disabled={disabled}
      className={lead ? 'candle-lead' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{label}</span>}
    </StoryButton>
  );
}
type Hold = {
  id: number;
  kind: 'wick' | 'fan';
  at: Point;
  before: State;
  moved: boolean;
};
export function CandleCottage({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(workshop, opening),
    head = useRef<HTMLHeadingElement>(null),
    root = useRef<HTMLElement>(null),
    held = useRef<Hold | null>(null);
  const ui = candleCopy(locale),
    end = s.phase === 'windows',
    work = s.phase === 'work',
    wet = s.phase === 'wet',
    editable = work || wet;
  const coats = s.coats[s.holder],
    ok = ready(s.holder, coats);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [end]);
  useLayoutEffect(() => {
    if (s.phase === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-candle-action="show"]')
        ?.focus({ preventScroll: true });
    else if (s.phase === 'wet' && !held.current)
      root.current
        ?.querySelector<HTMLButtonElement>('[data-candle-action="fan"]')
        ?.focus({ preventScroll: true });
    else if (
      s.phase === 'work' &&
      (s.order.length || document.activeElement === document.body) &&
      document.activeElement !== head.current
    )
      root.current
        ?.querySelector<SVGSVGElement>('[data-candle-scene]')
        ?.focus({ preventScroll: true });
  }, [s.phase, s.order.length]);
  const status =
    s.result === 'start'
      ? s.holder === 'moon'
        ? 'moonGoal'
        : 'leafGoal'
      : s.result === 'peel'
        ? 'peeled'
        : s.result;
  function step(d: number) {
    const overPot = pigments.some((p) => Math.abs(s.tip.x - centers[p]) <= 27);
    const y = d > 0 && overPot && s.tip.y < surface ? surface + d : s.tip.y + d;
    act({ type: 'tip', point: { x: s.tip.x, y } });
  }
  function flap() {
    act({ type: 'fan', shift: s.fan > 0 ? -24 : 24 });
  }
  type E = PointerEvent<SVGSVGElement>;
  function point(e: E) {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: E) {
    if (!editable || !e.isPrimary || e.button !== 0 || held.current) return;
    const p = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!p || !scale) return;
    const node = e.target as Element,
      fanX = s.tip.x + (s.tip.x < 405 ? 80 : -80) + s.fan;
    const fan =
      wet &&
      (!!node.closest('[data-candle-fan]') ||
        Math.hypot(p.x - fanX, p.y - s.tip.y + 22) <= Math.max(20, 22 / scale));
    const wick =
      work &&
      (!!node.closest('[data-candle-tip]') ||
        (Math.abs(p.x - s.tip.x) <= Math.max(16, 22 / scale) &&
          p.y >= s.tip.y - 119 &&
          p.y <= s.tip.y + 10));
    if (!fan && !wick) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current = {
      id: e.pointerId,
      kind: fan ? 'fan' : 'wick',
      at: p,
      before: s,
      moved: false,
    };
  }
  function change(e: E, finish: boolean) {
    const h = held.current,
      p = point(e);
    if (!h || h.id !== e.pointerId || !p) return;
    const dx = p.x - h.at.x,
      dy = p.y - h.at.y;
    h.moved ||=
      Math.hypot(dx, dy) * (e.currentTarget.getScreenCTM()?.a ?? 1) >= 2.5;
    if (h.moved) {
      if (h.kind === 'fan') act({ type: 'fan', shift: h.before.fan + dx });
      else {
        const target = { x: h.before.tip.x + dx, y: h.before.tip.y + dy };
        act({ type: 'tip', point: target });
        if (finish && target.y >= surface) act({ type: 'lift' });
      }
    }
    if (finish) held.current = null;
  }
  function cancel(e: E) {
    const h = held.current;
    if (h && h.id === e.pointerId) {
      held.current = null;
      if (h.moved) act({ type: 'restore', state: h.before });
    }
  }
  const recovery = ['dry', 'thicker', 'need', 'needFoot'].includes(s.result);
  const firstGuide =
    work &&
    !s.dip &&
    (recovery ||
      (!coats.length && (s.result === 'start' || s.result === 'next')));
  const last = coats.at(-1),
    atPot = pigments.find((p) => Math.abs(s.tip.x - centers[p]) <= 27);
  const suggested =
    last && recovery && s.result !== 'dry'
      ? (pigments[(pigments.indexOf(last.pigment) + 1) % pigments.length] ??
        'wave')
      : (atPot ?? 'wave');
  const guideDepth =
    last && s.result !== 'dry'
      ? last.depth > 30
        ? Math.max(14, last.depth * 0.45)
        : 58
      : 38;
  const sample = (holder: Holder, id: number) => ({
    x: id === 0 ? 224 : 447.5,
    y: id === 0 ? 297 : 297.5,
    holder,
  });
  return (
    <section
      ref={root}
      className="effie-cottage"
      data-candle-cottage=""
      data-candle-phase={s.phase}
      data-candle-holder={s.holder}
      data-candle-order={s.order.join(',')}
      data-candle-result={s.result}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2 ref={head} tabIndex={-1}>
          {end ? ui.ending : ui.title}
        </h2>
        <Control id="home" label={ui.home} press={onHome} />
      </header>
      <div className="candle-stage">
        <img
          data-candle-art=""
          src={end ? windows : cottage}
          alt=""
          draggable={false}
        />
        <svg
          data-candle-scene=""
          viewBox="0 0 600 400"
          tabIndex={0}
          role="group"
          aria-label={ui.field}
          onPointerDown={down}
          onPointerMove={(e) => change(e, false)}
          onPointerUp={(e) => change(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!editable) return;
            if (wet && (e.key === ' ' || e.key === 'Enter')) {
              e.preventDefault();
              flap();
              return;
            }
            if (!work) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              e.stopPropagation();
              step(e.key === 'ArrowDown' ? 14 : -14);
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              e.stopPropagation();
              act({
                type: 'tip',
                point: {
                  x: s.tip.x + (e.key === 'ArrowLeft' ? -14 : 14),
                  y: s.tip.y,
                },
              });
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: 'lift' });
            }
          }}
        >
          {!end && pigments.map((p) => <Pot key={p} pigment={p} />)}
          {(end ? s.order : [s.holder]).map((holder, i) => (
            <g
              key={holder}
              data-candle-display={holder}
              data-candle-coats={JSON.stringify(s.coats[holder])}
            >
              <Candle
                tip={end ? sample(holder, i) : s.tip}
                coats={s.coats[holder]}
                temporary={!end ? (s.wet ?? s.dip) : null}
                holder={holder}
                cool={s.cool}
                lit={end}
                scale={end ? 1.45 : 1}
              />
            </g>
          ))}
          {!end && pigments.map((p) => <Pot key={p} pigment={p} front />)}
          {firstGuide && (
            <DipGuide
              from={{ x: s.tip.x, y: s.tip.y + 3 }}
              to={{ x: centers[suggested], y: surface + guideDepth }}
            />
          )}
          {wet && (
            <>
              <Fan tip={s.tip} shift={s.fan} cool={s.cool} />
              {!s.cool && (
                <Guide
                  from={{
                    x: s.tip.x + (s.tip.x < 405 ? 80 : -80),
                    y: s.tip.y - 12,
                  }}
                  to={{
                    x: s.tip.x + (s.tip.x < 405 ? 126 : -126),
                    y: s.tip.y - 12,
                  }}
                />
              )}
            </>
          )}
        </svg>
      </div>
      <div className="candle-status">
        <p role="status">{ui[status]}</p>
        {statusKeys.map((id) => (
          <span key={id} aria-hidden="true">
            {ui[id]}
          </span>
        ))}
      </div>
      {editable && (
        <div className="candle-tools">
          <div>
            {holders.map((holder) => (
              <StoryButton
                key={holder}
                data-candle-holder={holder}
                title={ui[holder]}
                aria-label={ui[holder]}
                aria-pressed={holder === s.holder}
                disabled={wet || !!s.dip || s.order.includes(holder)}
                press={() => act({ type: 'holder', holder })}
              >
                <svg viewBox="-20 -15 36 30" aria-hidden="true">
                  <Goal holder={holder} />
                </svg>
                {s.order.includes(holder) && <b aria-hidden="true">✓</b>}
              </StoryButton>
            ))}
          </div>
          {work && (
            <div>
              {pigments.map((p) => (
                <StoryButton
                  key={p}
                  data-candle-pot={p}
                  title={ui[p]}
                  aria-label={ui[p]}
                  aria-pressed={Math.abs(s.tip.x - centers[p]) <= 27}
                  disabled={!!s.dip}
                  press={() => act({ type: 'pot', pigment: p })}
                >
                  <svg aria-hidden="true" viewBox="-13 -13 26 26">
                    <circle
                      r="11"
                      fill={
                        p === 'wave'
                          ? '#489e99'
                          : p === 'star'
                            ? '#d57865'
                            : '#e8b966'
                      }
                      stroke="#efd6a8"
                    />
                    <Motif pigment={p} />
                  </svg>
                </StoryButton>
              ))}
            </div>
          )}
          {work && (
            <div>
              <Control id="down" label={ui.down} press={() => step(14)} />
              <Control id="up" label={ui.up} press={() => step(-14)} />
              <Control
                id="lift"
                label={ui.lift}
                press={() => act({ type: 'lift' })}
              />
            </div>
          )}
        </div>
      )}
      <div className="candle-actions">
        {editable ? (
          <>
            {wet && <Control id="fan" label={ui.fan} press={flap} text lead />}
            <Control
              id="peel"
              label={ui.peel}
              press={() => act({ type: 'peel' })}
              disabled={!coats.length && !s.wet && !s.dip}
            />
            {work && (
              <Control
                id="keep"
                label={ui.keep}
                press={() => act({ type: 'keep' })}
                disabled={!!s.dip}
                text
                lead={ok}
              />
            )}
          </>
        ) : end ? (
          <Control
            id="replay"
            label={ui.replay}
            press={() => act({ type: 'replay' })}
            text
          />
        ) : (
          <Control
            id="show"
            label={ui.show}
            press={() => act({ type: 'show' })}
            text
            lead
          />
        )}
      </div>
    </section>
  );
}
