import { useEffect, useLayoutEffect, useReducer, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import {
  clamps,
  cycle,
  nudges,
  opening,
  origin,
  presets,
  samples,
  suspension,
  swing,
  type Point,
  type Result,
} from './oscillator';
import { pendulumCopy } from './copy';
import { Pattern, PendulumRig, Plate } from './PendulumRig';
import studio from './studio.webp';
import walk from './walk.webp';
import './pendulum.css';
const glyph = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  spout: 'M4 5h24L18 19v4h-5v-4ZM13 27l-1 2m6-2 1 2',
  release: 'M6 4v13q0 7 9 6m-2-9 9 1-4 8M23 3l-2 7m7-3-5 5',
  catch:
    'M6 15V9a2 2 0 0 1 4 0v5-9a2 2 0 0 1 4 0v8-10a2 2 0 0 1 4 0v10-7a2 2 0 0 1 4 0v13l4-5q4-3 4 1l-9 13H11L3 17q-2-4 3-2Z',
  step: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Zm12 0v16',
  reset: 'M5 18a11 11 0 1 1 5 8M4 10v10h10',
  keep: 'M4 3h24v25H4ZM8 16l5 5 11-11',
  walk: 'M10 8q0-12 12 0M6 9h20l-3 15H9Zm5 18h10M14 13l2-3 2 3 3 2-3 2-2 4-2-4-3-2Z',
  replay: 'M5 18a11 11 0 1 1 5 8M4 10v10h10',
};
function Tool({
  id,
  label,
  press,
  disabled = false,
  lead = false,
  open = true,
}: {
  id: keyof typeof glyph;
  label: string;
  press: () => void;
  disabled?: boolean;
  lead?: boolean;
  open?: boolean;
}) {
  return (
    <StoryButton
      data-pend-action={id}
      title={label}
      aria-label={label}
      aria-pressed={id === 'spout' ? open : undefined}
      disabled={disabled}
      className={lead ? 'pend-lead' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={glyph[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {id === 'spout' && !open && (
          <path d="m3 27 25-23" stroke="#f59777" strokeWidth="4" />
        )}
      </svg>
      {(id === 'keep' || id === 'walk' || id === 'replay') && (
        <span>{label}</span>
      )}
    </StoryButton>
  );
}
const messages: Result[] = [
  'pull',
  'prepared',
  'swing',
  'manual',
  'closed',
  'caught',
  'dry',
  'straight',
  'different',
  'next',
  'ready',
  'walk',
];
type Hold = {
  id: number;
  kind: 'cup' | 'clip' | 'tile';
  start: Point;
  pull: Point;
  clamp: typeof opening.clamp;
  moved: boolean;
};
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const centers = [
  { x: 248, y: 180 },
  { x: 457, y: 181 },
] as const;
export function SandPendulum({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(swing, opening),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    hand = useRef<Hold | null>(null);
  const ui = pendulumCopy(locale),
    setup = s.phase === 'setup',
    running = s.phase === 'swing',
    caught = s.phase === 'caught',
    ready = s.phase === 'ready',
    end = s.phase === 'walk',
    finished = ready || end;
  const message =
    s.result === 'walk'
      ? ui.walkEnd
      : running && s.result === 'swing' && !motion
        ? ui.manual
        : ui[s.result];
  useEffect(() => {
    if (!running || !motion) return;
    let token = 0,
      last: number | undefined,
      fraction = 0;
    function frame(now: number) {
      if (last !== undefined) {
        fraction += (Math.min(64, now - last) * samples) / 4000;
        const by = Math.floor(fraction);
        if (by) {
          fraction -= by;
          act({ type: 'advance', by });
        }
      }
      last = now;
      token = requestAnimationFrame(frame);
    }
    token = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(token);
  }, [running, motion]);
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [end]);
  useLayoutEffect(() => {
    if (ready) {
      root.current
        ?.querySelector<HTMLButtonElement>('[data-pend-action=walk]')
        ?.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    if (active !== document.body && !active?.matches('button:disabled')) return;
    const query = running
      ? motion
        ? '[data-pend-action=catch]'
        : '[data-pend-action=step]'
      : caught
        ? s.result === 'dry'
          ? '[data-pend-action=spout]'
          : '[data-pend-action=keep]'
        : 'button[data-pend-clamp]';
    root.current
      ?.querySelector<HTMLButtonElement>(query)
      ?.focus({ preventScroll: true });
  }, [s.phase, s.result, caught, ready, running, motion]);
  function coords(e: PointerEvent<SVGSVGElement>): Point | null {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current || finished) return;
    const at = coords(e),
      m = e.currentTarget.getScreenCTM();
    if (!at || !m) return;
    const g = suspension(s, s.tick),
      threshold = Math.max(18, 22 / Math.hypot(m.a, m.b));
    const cupGap = dist(at, {
        x: g.eye.x,
        y: Math.max(g.eye.y, Math.min(g.eye.y + 55, at.y)),
      }),
      clipGap = dist(at, g.knot);
    if (running) {
      if (cupGap <= threshold) {
        e.preventDefault();
        act({ type: 'catch' });
      }
      return;
    }
    if (!setup) return;
    const kind =
      cupGap <= threshold && cupGap < clipGap
        ? 'cup'
        : clipGap <= threshold
          ? 'clip'
          : Math.abs(at.x - origin.x) < 125 && Math.abs(at.y - origin.y) < 70
            ? 'tile'
            : null;
    if (!kind) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      kind,
      start: at,
      pull: s.pull,
      clamp: s.clamp,
      moved: false,
    };
  }
  function change(e: PointerEvent<SVGSVGElement>, finish: boolean) {
    const h = hand.current,
      at = coords(e);
    if (!h || h.id !== e.pointerId || !at) return;
    const scale = e.currentTarget.getScreenCTM()?.a ?? 1;
    h.moved ||= dist(at, h.start) * scale >= 4;
    if (h.kind === 'clip' && h.moved) {
      const clip = clamps.reduce(
        (best, c) =>
          Math.abs(suspension({ ...s, clamp: c }, 0).knot.y - at.y) <
          Math.abs(suspension({ ...s, clamp: best }, 0).knot.y - at.y)
            ? c
            : best,
        h.clamp,
      );
      act({ type: 'clamp', id: clip });
    } else if (h.kind === 'tile' && (h.moved || finish)) {
      act({
        type: 'pull',
        at: { x: at.x - origin.x, y: (at.y - origin.y) / 0.93 },
      });
    } else if (h.kind === 'cup' && h.moved) {
      act({
        type: 'pull',
        at: {
          x: h.pull.x + at.x - h.start.x,
          y: h.pull.y + (at.y - h.start.y) / 0.93,
        },
      });
      if (finish) act({ type: 'release' });
    }
    if (finish) hand.current = null;
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    hand.current = null;
    if (h.moved)
      act(
        h.kind === 'clip'
          ? { type: 'clamp', id: h.clamp }
          : { type: 'pull', at: h.pull },
      );
  }
  const stepSwing = () => act({ type: 'advance', by: cycle(s.clamp) / 12 });
  return (
    <section
      className="sand-pendulum"
      ref={root}
      data-sand-pendulum=""
      data-pend-phase={s.phase}
      data-pend-clamp={s.clamp}
      data-pend-time={s.tick / cycle(s.clamp)}
      data-pend-pull-x={s.pull.x}
      data-pend-pull-y={s.pull.y}
      data-pend-nudge={s.nudge}
      data-pend-open={s.open}
      data-pend-result={s.result}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header className="pend-head">
        <h2 ref={heading} tabIndex={-1}>
          {end ? ui.ending : ui.title}
        </h2>
        <Tool id="home" label={ui.home} press={onHome} />
      </header>
      <div className="pend-view">
        <img
          src={end ? walk : studio}
          data-pend-art=""
          alt=""
          draggable={false}
        />
        <svg
          data-pend-scene=""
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
            if (finished) return;
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              act({ type: running ? 'catch' : 'release' });
              return;
            }
            if (
              !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
                e.key,
              )
            )
              return;
            e.preventDefault();
            if (setup) {
              const dx =
                  e.key === 'ArrowLeft' ? -10 : e.key === 'ArrowRight' ? 10 : 0,
                dy = e.key === 'ArrowUp' ? -8 : e.key === 'ArrowDown' ? 8 : 0;
              act({ type: 'pull', at: { x: s.pull.x + dx, y: s.pull.y + dy } });
            } else if (running) stepSwing();
          }}
        >
          {!end && <PendulumRig s={s} />}
          {s.tiles.map((tile, i) => {
            const spot = centers[i] ?? centers[0];
            return (
              <g
                key={i}
                data-pend-kept={i}
                data-pend-family={tile.clamp}
                transform={
                  end
                    ? 'translate(' + spot.x + ' ' + spot.y + ') scale(.59)'
                    : 'translate(' + (218 + i * 98) + ' 357) scale(.34)'
                }
              >
                <Plate tile={tile} lit={end} />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="pend-status">
        <p role="status">{message}</p>
        {messages.map((k) => (
          <span key={k} aria-hidden="true">
            {k === 'walk' ? ui.walkEnd : ui[k]}
          </span>
        ))}
      </div>
      {setup && (
        <div className="pend-tools">
          <div role="group" aria-label={ui.clamp}>
            {clamps.map((id) => (
              <StoryButton
                key={id}
                aria-label={ui.clamp + ' · ' + ui[id]}
                title={ui[id]}
                aria-pressed={s.clamp === id}
                data-pend-clamp={id}
                press={() => act({ type: 'clamp', id })}
              >
                <Pattern id={id} />
              </StoryButton>
            ))}
          </div>
          <div role="group" aria-label={ui.aim}>
            {(['left', 'centre', 'right'] as const).map((id) => (
              <StoryButton
                key={id}
                data-pend-pull={id}
                aria-label={ui.aim + ' · ' + ui[id]}
                title={ui.aim + ' · ' + ui[id]}
                press={() => act({ type: 'pull', at: presets[id] })}
              >
                <svg viewBox="0 0 30 30" aria-hidden="true">
                  <path
                    d={
                      'M15 3 ' +
                      (id === 'left' ? 6 : id === 'right' ? 24 : 15) +
                      ' 20'
                    }
                    stroke="#eacb8d"
                    strokeWidth="2.3"
                  />
                  <g
                    transform={
                      'translate(' +
                      (id === 'left' ? 6 : id === 'right' ? 24 : 15) +
                      ' 20)'
                    }
                  >
                    <path
                      d="M-5-3h10L1 4h-2Z"
                      fill="#dfa86a"
                      stroke="#ffdbaa"
                    />
                  </g>
                </svg>
              </StoryButton>
            ))}
          </div>
          <div role="group" aria-label={ui.nudge}>
            {nudges.map((id) => (
              <StoryButton
                key={id}
                data-pend-nudge={id}
                aria-pressed={s.nudge === id}
                aria-label={ui.nudge + ' · ' + ui[id]}
                title={ui.nudge + ' · ' + ui[id]}
                press={() => act({ type: 'nudge', id })}
              >
                <svg viewBox="0 0 30 30" aria-hidden="true">
                  <g
                    transform={
                      id === 'left' ? 'translate(30 0) scale(-1 1)' : undefined
                    }
                  >
                    {id === 'still' ? (
                      <circle cx="15" cy="15" r="4" fill="#bce9db" />
                    ) : (
                      <path
                        d="M2 17h19m-6-6 7 6-7 6M4 11h6"
                        stroke="#bce9db"
                        strokeWidth="2.7"
                        fill="none"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </g>
                </svg>
              </StoryButton>
            ))}
          </div>
        </div>
      )}
      <div className="pend-actions">
        {!finished && (
          <Tool
            id="spout"
            label={s.open ? ui.spoutOn : ui.spoutOff}
            open={s.open}
            press={() => act({ type: 'spout' })}
            lead={!s.open && (s.result === 'dry' || s.result === 'closed')}
          />
        )}
        {!finished && !running && (
          <Tool
            id="release"
            label={ui.release}
            press={() => act({ type: 'release' })}
            lead={s.result === 'prepared'}
          />
        )}
        {running && (
          <>
            <Tool
              id="step"
              label={ui.step}
              press={stepSwing}
              lead={!motion && s.open}
            />
            <Tool
              id="catch"
              label={ui.catch}
              press={() => act({ type: 'catch' })}
            />
          </>
        )}
        {caught && (
          <>
            <Tool
              id="reset"
              label={ui.reset}
              press={() => act({ type: 'reset' })}
              lead={s.result === 'straight' || s.result === 'different'}
            />
            <Tool
              id="keep"
              label={ui.keep}
              press={() => act({ type: 'keep' })}
              lead={s.result === 'caught'}
            />
          </>
        )}
        {ready && (
          <Tool
            id="walk"
            label={ui.walk}
            press={() => act({ type: 'walk' })}
            lead
          />
        )}
        {end && (
          <Tool
            id="replay"
            label={ui.replay}
            press={() => act({ type: 'replay' })}
          />
        )}
      </div>
    </section>
  );
}
