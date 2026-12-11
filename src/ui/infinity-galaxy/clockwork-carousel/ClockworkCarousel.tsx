import { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { CarouselRig, GearChip, Mount } from './CarouselRig';
import {
  angleOf,
  angleStep,
  crank,
  distance,
  driver,
  handleAt,
  opening,
  pairs,
  riders,
  type Action,
  type Result,
  type Rider,
} from './gears';
import { carouselCopy } from './copy';
import pier from './pier.webp';
import fair from './fair.webp';
import './clockwork-carousel.css';
const glyph = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  turn: 'M6 22a12 12 0 1 1 19 3M5 14l-1 8 8-2M16 16l-7 6m7-8a2 2 0 1 1-.1 0',
  step: 'M6 20a12 12 0 0 1 7-14m-1 7 2-8-8 1M16 21l8 3m-8-5a2 2 0 1 1-.1 0',
  rewind: 'M5 14a12 12 0 1 1 2 11M5 6v9h9',
  board: 'M3 23h26l-4 5H8Zm13-3V4m-7 7 7-7 7 7',
  open: 'M10 8q0-12 12 0M6 9h20l-3 15H9Zm5 18h10M14 13l2-3 2 3 3 2-3 2-2 4-2-4-3-2Z',
  replay: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
};
type Key = keyof typeof glyph;
function Control({
  id,
  ui,
  press,
  disabled = false,
  cue = false,
}: {
  id: Key;
  ui: ReturnType<typeof carouselCopy>;
  press: () => void;
  disabled?: boolean;
  cue?: boolean;
}) {
  return (
    <StoryButton
      data-carousel-action={id}
      className={cue ? 'carousel-lead' : undefined}
      aria-label={ui[id]}
      title={ui[id]}
      disabled={disabled}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={glyph[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {(id === 'board' || id === 'open' || id === 'replay') && (
        <span>{ui[id]}</span>
      )}
    </StoryButton>
  );
}
type Gesture = {
  pid: number;
  id: Rider;
  angle: number;
  input: number;
  didMove: boolean;
};
const hints: Result[] = [
  'start',
  'turning',
  'hello',
  'empty',
  'water',
  'seated',
  'ready',
  'fair',
];
const motionAllowed = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
export function ClockworkCarousel({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, dispatch] = useReducer(crank, opening);
  const wrap = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    hand = useRef<Gesture | null>(null),
    anim = useRef(0);
  const ui = carouselCopy(locale),
    show = s.phase === 'fair',
    r = s.rigs[s.rider],
    canTurn = show || !r.guest,
    guided = s.phase === 'build' && r.input === 0 && !r.guest,
    wrong = s.result === 'water' || s.result === 'empty';
  const visible = show ? riders : [s.rider];
  const firstHint = guided && s.order.length === 0;
  const stop = () => cancelAnimationFrame(anim.current);
  useEffect(() => () => cancelAnimationFrame(anim.current), []);
  useLayoutEffect(() => {
    if (s.phase === 'ready')
      wrap.current
        ?.querySelector<HTMLButtonElement>('[data-carousel-action=open]')
        ?.focus({ preventScroll: true });
    else heading.current?.focus({ preventScroll: true });
  }, [s.phase]);
  const atStop = r.input >= 180;
  useLayoutEffect(() => {
    if (s.phase !== 'build') return;
    const active = document.activeElement;
    if (active === document.body || active?.matches('button:disabled')) {
      const next =
        s.result === 'hello'
          ? '[data-carousel-action=board]'
          : wrong
            ? '[data-carousel-action=rewind]'
            : 'button[data-carousel-pair]:not(:disabled)';
      wrap.current
        ?.querySelector<HTMLButtonElement>(next)
        ?.focus({ preventScroll: true });
    }
  }, [s.phase, s.result, wrong, atStop]);
  function act(a: Action) {
    stop();
    dispatch(a);
  }
  function turn(id: Rider, to: number) {
    stop();
    const from = s.rigs[id].input,
      end = show ? to : Math.max(0, Math.min(180, to));
    if (from === end || !motionAllowed()) {
      dispatch({ type: 'turn', id, input: end });
      return;
    }
    const duration = Math.min(900, Math.max(200, Math.abs(end - from) * 2.65));
    let start: number | undefined;
    function paint(now: number) {
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      dispatch({ type: 'turn', id, input: from + (end - from) * t });
      if (t < 1) anim.current = requestAnimationFrame(paint);
    }
    anim.current = requestAnimationFrame(paint);
  }
  function board() {
    act({ type: 'board' });
    if (s.order.length === 0)
      requestAnimationFrame(() =>
        wrap.current
          ?.querySelector<HTMLButtonElement>(
            'button[data-carousel-pair]:not(:disabled)',
          )
          ?.focus({ preventScroll: true }),
      );
  }
  function rigMatrix(id: Rider) {
    return wrap.current
      ?.querySelector<SVGGElement>('[data-carousel-rig="' + id + '"]')
      ?.getScreenCTM();
  }
  type Input = PointerEvent<SVGSVGElement>;
  function pointerDown(e: Input) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    let choice: { id: Rider; angle: number } | null = null,
      best = Infinity;
    for (const id of visible) {
      const rig = s.rigs[id],
        m = rigMatrix(id);
      if (!m || (!show && rig.guest)) continue;
      const pos = new DOMPoint(e.clientX, e.clientY),
        h = handleAt(rig.input),
        grip = new DOMPoint(h.x, h.y).matrixTransform(m),
        gap = distance(pos, grip);
      if (gap <= Math.max(22, 16 * Math.hypot(m.a, m.b)) && gap < best) {
        best = gap;
        choice = { id, angle: angleOf(pos.matrixTransform(m.inverse())) };
      }
    }
    if (!choice) return;
    stop();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      pid: e.pointerId,
      id: choice.id,
      angle: choice.angle,
      input: s.rigs[choice.id].input,
      didMove: false,
    };
    if (choice.id !== s.rider) dispatch({ type: 'rider', id: choice.id });
  }
  function turnUnderHand(e: Input) {
    const g = hand.current;
    if (!g || g.pid !== e.pointerId) return;
    const m = rigMatrix(g.id);
    if (!m) return;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    if (distance(at, driver) < 8) return;
    const next = angleOf(at),
      delta = angleStep(g.angle, next);
    g.angle = next;
    if (Math.abs(delta) < 0.01) return;
    g.input = show
      ? g.input + delta
      : Math.max(0, Math.min(180, g.input + delta));
    g.didMove = true;
    dispatch({ type: 'turn', id: g.id, input: g.input });
  }
  function pointerUp(e: Input) {
    const g = hand.current;
    if (!g || g.pid !== e.pointerId) return;
    turnUnderHand(e);
    hand.current = null;
    if (!g.didMove)
      turn(g.id, show ? g.input + 45 : Math.min(180, g.input + 45));
  }
  function cancel(e: Input) {
    if (hand.current?.pid === e.pointerId) hand.current = null;
  }
  return (
    <section
      ref={wrap}
      className="gear-carousel"
      data-clockwork-carousel=""
      data-carousel-phase={s.phase}
      data-carousel-rider={s.rider}
      data-carousel-result={s.result}
      data-carousel-order={s.order.join(',')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header className="carousel-head">
        <h2 ref={heading} tabIndex={-1}>
          {show ? ui.ending : ui.title}
        </h2>
        <Control id="home" ui={ui} press={onHome} />
      </header>
      <div className="carousel-view">
        <img
          src={show ? fair : pier}
          data-carousel-art=""
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 600 400"
          data-carousel-scene=""
          tabIndex={0}
          role="group"
          aria-label={ui.field}
          onPointerDown={pointerDown}
          onPointerMove={turnUnderHand}
          onPointerUp={pointerUp}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!canTurn) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              turn(s.rider, r.input + (e.key === 'ArrowRight' ? 45 : -45));
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              turn(s.rider, show ? r.input + 180 : 180);
            }
          }}
        >
          {visible.map((id) => {
            const rig = s.rigs[id];
            return (
              <g
                key={id}
                data-carousel-rig={id}
                data-carousel-pair={rig.pair}
                data-carousel-input={rig.input}
                data-carousel-guest={rig.guest ?? ''}
                transform={
                  show
                    ? id === 'seahorse'
                      ? 'translate(-30 95) scale(.64)'
                      : 'translate(239 95) scale(.64)'
                    : undefined
                }
              >
                <CarouselRig
                  id={id}
                  rig={rig}
                  state={s}
                  fair={show}
                  cue={firstHint}
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="carousel-status">
        <p aria-live="polite">{ui[s.result]}</p>
        {hints.map((key) => (
          <span key={key} aria-hidden="true">
            {ui[key]}
          </span>
        ))}
      </div>
      <div className="carousel-options">
        <div className="carousel-group">
          {riders.map((id) => {
            const guest = s.rigs[id].guest;
            return (
              <StoryButton
                key={id}
                data-carousel-rider={id}
                title={ui[id]}
                aria-label={ui[id] + (guest ? ', ' + ui[guest] : '')}
                aria-pressed={id === s.rider}
                press={() => act({ type: 'rider', id })}
              >
                <svg viewBox="-35 -73 70 75" aria-hidden="true">
                  <Mount id={id} guest={s.rigs[id].guest} size={68} />
                </svg>
              </StoryButton>
            );
          })}
        </div>
        {!show && (
          <div className="carousel-group">
            {pairs.map((id) => (
              <StoryButton
                key={id}
                data-carousel-pair={id}
                title={ui[id]}
                aria-label={ui[id]}
                aria-pressed={id === r.pair}
                disabled={r.input !== 0 || !!r.guest || s.phase !== 'build'}
                press={() => act({ type: 'pair', id })}
              >
                <GearChip pair={id} />
              </StoryButton>
            ))}
          </div>
        )}
      </div>
      <div className="carousel-controls">
        <Control
          id="rewind"
          ui={ui}
          press={() => turn(s.rider, 0)}
          disabled={(!show && !!r.guest) || (!r.input && !show)}
          cue={wrong}
        />
        <Control
          id="step"
          ui={ui}
          press={() => turn(s.rider, r.input + 45)}
          disabled={!canTurn || (!show && r.input >= 180)}
        />
        <Control
          id="turn"
          ui={ui}
          press={() => turn(s.rider, show ? r.input + 180 : 180)}
          disabled={!canTurn || (!show && r.input >= 180)}
        />
        {s.phase === 'build' && (
          <Control
            id="board"
            ui={ui}
            press={board}
            disabled={s.result !== 'hello'}
            cue={s.result === 'hello'}
          />
        )}
        {s.phase === 'ready' && (
          <Control id="open" ui={ui} press={() => act({ type: 'open' })} cue />
        )}
        {show && (
          <Control id="replay" ui={ui} press={() => act({ type: 'replay' })} />
        )}
      </div>
    </section>
  );
}
