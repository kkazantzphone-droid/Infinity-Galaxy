import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { fountainCopy } from './copy';
import { Bloom, Paints, PumpPicture, Tap } from './FountainArt';
import {
  advance,
  at,
  cups,
  finishTime,
  freshPump,
  handleX,
  harvest,
  landing,
  limit,
  mouth,
  openTap,
  packets,
  path,
  pivot,
  remaining,
  stroke,
  type Arc,
  type Dose,
  type Flower,
  type Keepsake,
  type Point,
  type Pump,
} from './water';
import pond from './pond.webp';
import garden from './garden.webp';
import './fountain.css';
const serial = ({ angle, charge, speed, end }: Arc) => ({
  'data-angle': angle,
  'data-charge': charge,
  'data-speed': speed,
  'data-landing': end,
});
type Feedback =
  | 'start'
  | 'pumped'
  | 'refilled'
  | 'aimed'
  | 'dry'
  | 'miss'
  | 'hit'
  | 'repeat'
  | 'both'
  | 'running'
  | 'vented'
  | 'moon';
type Board = {
  phase: 'pond' | 'garden';
  pump: Pump;
  angle: number;
  trial: Dose | null;
  last: Arc | null;
  kept: Keepsake[];
  before: number;
  note: Feedback;
  encore: { flower: Flower; t: number } | null;
};
const start = (): Board => ({
  phase: 'pond',
  pump: freshPump(),
  angle: 38,
  trial: null,
  last: null,
  kept: [],
  before: 0,
  note: 'start',
  encore: null,
});
type Action =
  | { type: 'pump'; opening: number; hold: boolean }
  | { type: 'restore'; pump: Pump; angle: number; note: Feedback }
  | { type: 'angle'; angle: number }
  | { type: 'tick'; dt: number }
  | { type: 'encore'; flower: Flower }
  | { type: 'stop' | 'open' | 'rest' | 'vent' | 'garden' | 'replay' };
function change(s: Board, a: Action): Board {
  switch (a.type) {
    case 'replay':
      return start();
    case 'garden':
      return s.kept.length === 2 && !s.trial
        ? { ...s, phase: 'garden', note: 'moon', encore: null }
        : s;
    case 'encore':
      return s.phase === 'garden'
        ? { ...s, encore: { flower: a.flower, t: 0 } }
        : s;
    case 'tick': {
      if (s.encore) {
        const arc = s.kept.find((k) => k.flower === s.encore?.flower)?.arc;
        if (!arc) return s;
        return {
          ...s,
          encore: { ...s.encore, t: Math.min(arc.duration, s.encore.t + a.dt) },
        };
      }
      if (!s.trial) return s;
      const d = advance(s.trial, a.dt),
        kept = harvest(d, s.kept),
        pump = { ...s.pump, charge: remaining(d) };
      if (d.time + 1e-7 < finishTime(d)) return { ...s, trial: d, kept, pump };
      const hit = packets(d).find((p) => landing(p.arc.end)),
        last = hit?.arc ?? d.source;
      return {
        ...s,
        trial: null,
        pump,
        kept,
        last,
        note:
          kept.length === 2
            ? 'both'
            : kept.length > s.before
              ? 'hit'
              : hit
                ? 'repeat'
                : 'miss',
      };
    }
    case 'stop':
      if (s.trial?.time === 0)
        return { ...s, trial: null, last: null, note: 'pumped' };
      return s.trial
        ? {
            ...s,
            trial: { ...s.trial, cut: Math.min(s.trial.time, s.trial.cut) },
          }
        : s;
    case 'rest':
      return { ...s, pump: { ...s.pump, valve: 'rest' } };
    case 'restore':
      return { ...s, pump: a.pump, angle: a.angle, note: a.note };
  }
  if (s.phase !== 'pond' || s.trial) return s;
  switch (a.type) {
    case 'pump': {
      const p = stroke(s.pump, a.opening);
      if (p === s.pump) return s;
      return {
        ...s,
        pump: { ...p, valve: a.hold ? p.valve : 'rest' },
        note: p.opening < s.pump.opening ? 'pumped' : 'refilled',
      };
    }
    case 'angle':
      return { ...s, angle: limit(a.angle, 22, 70), note: 'aimed' };
    case 'vent':
      return {
        ...s,
        pump: { ...s.pump, charge: 0, valve: 'rest' },
        note: 'vented',
        last: null,
      };
    case 'open': {
      const d = openTap(s.angle, s.pump.charge);
      return {
        ...s,
        pump: { ...s.pump, valve: 'rest' },
        trial: d,
        last: null,
        before: s.kept.length,
        note: d ? 'running' : 'dry',
      };
    }
  }
}
type Press =
  | 'home'
  | 'squeeze'
  | 'refill'
  | 'lower'
  | 'raise'
  | 'open'
  | 'close'
  | 'step'
  | 'vent'
  | 'garden'
  | 'replay'
  | 'buttercup'
  | 'lily';
const drawings: Record<Press, string> = {
  home: 'M3 8l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 3v21M21 8v21',
  squeeze: 'M4 26V9m5 14 3-10 3 10 3-10 3 10m7-16-8 0 4-4m-4 4 4 4',
  refill: 'M4 26V9m5 14 3-10 3 10 3-10 3 10m-3-16h10l-4-4m4 4-4 4',
  lower: 'M3 24h7l11-8m3-12v13l-6-4m6 4 5-6',
  raise: 'M3 24h7l10-17m5 13V6l-6 6m6-6 5 6',
  open: 'M4 14h10v-4h5v4h7v7h-5v-3H4m9-12h9m-5-3v7m9 14q-4 5 0 6 4-1 0-6z',
  close: 'M5 10h22m-18 6 14 11m0-11L9 27',
  step: 'm4 7 12 9-12 9Zm18 0v18',
  vent: 'M3 25h11V13h-7v12m5-15q9 0 10-7m-6 11q8 1 11-2m-11 7q8 3 13 1',
  garden: 'M22 4A12 12 0 1 0 28 24Q7 24 22 4Zm1 10 2-3 2 3-2 2z',
  replay: 'M5 18a11 11 0 1 1 5 8M4 7l1 11 9-2',
  buttercup:
    'M16 28v-8M16 20Q0 22 5 10q5-2 10 4Q6 1 15 3q7 1 4 10Q25 4 29 9q3 10-13 11',
  lily: 'M3 22q13 13 26-2M16 22Q1 19 3 9q8 0 12 8Q10 7 16 2q6 7 2 15 6-9 12-10-1 12-14 15',
};
function Tool({
  id,
  label,
  press,
  disabled = false,
}: {
  id: Press;
  label: string;
  press: () => void;
  disabled?: boolean;
}) {
  return (
    <StoryButton
      data-fountain-action={id}
      data-fountain-encore={
        id === 'buttercup' || id === 'lily' ? id : undefined
      }
      aria-label={label}
      title={label}
      disabled={disabled}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={drawings[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      {id !== 'home' && <span>{label}</span>}
    </StoryButton>
  );
}
function Stream({
  a,
  t,
  quiet = false,
}: {
  a: Arc;
  t: number;
  quiet?: boolean;
}) {
  return (
    <g data-fountain-stream="" pointerEvents="none">
      <path
        data-fountain-path=""
        d={path(a, t)}
        fill="none"
        stroke="#1b676f"
        strokeWidth={quiet ? 2.8 : 5.8}
        opacity={quiet ? 0.65 : 0.84}
      />
      <path
        d={path(a, t)}
        fill="none"
        stroke={quiet ? '#d6eecc' : '#a9fff5'}
        strokeWidth={quiet ? 1.7 : 2.9}
        strokeDasharray={quiet ? '4 5' : undefined}
      />
    </g>
  );
}
function Droplet({ a, time }: { a: Arc; time: number }) {
  const p = at(a, time);
  return (
    <circle
      data-fountain-drop=""
      {...serial(a)}
      data-age={time}
      cx={p.x}
      cy={p.y}
      r="3.5"
      fill="#d2fff5"
      stroke="#2b8296"
      strokeWidth="1.5"
    />
  );
}
function Splash({ x }: { x: number }) {
  return (
    <g
      data-fountain-splash=""
      transform={'translate(' + x + ' 264)'}
      fill="none"
      stroke="#9cffff"
      strokeWidth="3"
      strokeLinecap="round"
    >
      <ellipse rx="12" ry="3" />
      <path d="M-5-4l-4-6m10 4 1-9m4 11 6-5" />
    </g>
  );
}
type Grip = {
  id: number;
  mode: 'pump' | 'angle' | 'tap' | 'vent' | 'bloom';
  flower: Flower | null;
  start: Point;
  pump: Pump;
  angle: number;
  note: Feedback;
  moved: boolean;
};
const direction = (p: Point) =>
  (Math.atan2(pivot.y - p.y, p.x - pivot.x) * 180) / Math.PI;
export function LilyFountain({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = fountainCopy(locale),
    motion = useStoryMotion(),
    [s, act] = useReducer(change, undefined, start),
    element = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    title = useRef<HTMLHeadingElement>(null),
    valveTimer = useRef(0),
    grip = useRef<Grip | null>(null);
  const night = s.phase === 'garden',
    running = !!s.trial,
    earned = s.kept,
    selected = s.encore && earned.find((k) => k.flower === s.encore?.flower),
    playing = !!(s.encore && selected && s.encore.t < selected.arc.duration),
    activeTap = !!(s.trial && s.trial.time < s.trial.cut);
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [night]);
  const live = running || playing;
  const nightCharge = selected?.arc.charge ?? earned[0]?.arc.charge ?? 0;
  useEffect(() => {
    if (!live || !motion) return;
    let frame = 0,
      previous = performance.now();
    const run = (now: number) => {
      const dt = Math.min(0.09, (now - previous) / 1000);
      previous = now;
      act({ type: 'tick', dt });
      frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [live, motion]);
  const prevRunning = useRef(false);
  useEffect(() => () => window.clearTimeout(valveTimer.current), []);
  useLayoutEffect(() => {
    if (
      !prevRunning.current &&
      running &&
      !root.current?.contains(document.activeElement)
    ) {
      root.current
        ?.querySelector<HTMLButtonElement>('[data-fountain-action="step"]')
        ?.focus({ preventScroll: true });
    }
    if (
      prevRunning.current &&
      !running &&
      (document.activeElement === document.body ||
        !root.current?.contains(document.activeElement) ||
        document.activeElement?.matches(
          '[data-fountain-action="step"],[data-fountain-action="close"]',
        ))
    ) {
      root.current
        ?.querySelector<HTMLButtonElement>(
          earned.length === 2
            ? '[data-fountain-action="garden"]'
            : '[data-fountain-action="open"]',
        )
        ?.focus({ preventScroll: true });
    }
    prevRunning.current = running;
  }, [running, earned.length]);
  function control(id: Press) {
    switch (id) {
      case 'home':
        onHome();
        break;
      case 'squeeze':
      case 'refill':
        window.clearTimeout(valveTimer.current);
        act({ type: 'pump', opening: id === 'squeeze' ? 0 : 1, hold: true });
        valveTimer.current = window.setTimeout(
          () => act({ type: 'rest' }),
          550,
        );
        break;
      case 'lower':
      case 'raise':
        act({ type: 'angle', angle: s.angle + (id === 'lower' ? -8 : 8) });
        break;
      case 'open':
        act({ type: 'open' });
        break;
      case 'close':
        act({ type: 'stop' });
        break;
      case 'step':
        act({ type: 'tick', dt: activeTap ? 0.16 : 0.55 });
        break;
      case 'vent':
        act({ type: 'vent' });
        break;
      case 'garden':
        act({ type: 'garden' });
        break;
      case 'replay':
        act({ type: 'replay' });
        break;
      case 'buttercup':
      case 'lily':
        act({ type: 'encore', flower: id });
        break;
    }
  }
  const tool = (id: Press, disabled = false) => (
    <Tool
      key={id === 'squeeze' || id === 'refill' ? 'bellows' : id}
      id={id}
      label={c[id]}
      press={() => control(id)}
      disabled={disabled}
    />
  );
  function coords(e: PointerEvent<SVGSVGElement>): Point | null {
    const matrix = element.current?.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (grip.current || e.button !== 0) return;
    const p = coords(e),
      target = e.target as Element;
    if (!p) return;
    let flower = target
        .closest('[data-fountain-cup]')
        ?.getAttribute('data-fountain-cup') as Flower | null,
      kind = target
        .closest('[data-fountain-grip]')
        ?.getAttribute('data-fountain-grip');
    const scale = element.current?.getScreenCTM()?.a ?? 1,
      radius = 23 / scale;
    if (night && !flower) {
      for (const f of ['buttercup', 'lily'] as const)
        if (Math.hypot(p.x - cups[f].x, p.y - 262) <= radius) flower = f;
    } else if (!night && !kind) {
      const spots = [
        { kind: 'pump', x: handleX(s.pump.opening), y: 340 },
        { kind: 'angle', ...mouth(s.angle) },
        { kind: 'tap', x: 270, y: 299 },
        { kind: 'vent', x: 242, y: 280 },
      ];
      let closest = radius;
      for (const spot of spots) {
        const d = Math.hypot(p.x - spot.x, p.y - spot.y);
        if (d <= closest) {
          kind = spot.kind;
          closest = d;
        }
      }
    }
    const mode =
      night && flower
        ? 'bloom'
        : !night && kind === 'tap'
          ? 'tap'
          : !night &&
              !running &&
              (kind === 'pump' || kind === 'angle' || kind === 'vent')
            ? kind
            : null;
    if (!mode) return;
    window.clearTimeout(valveTimer.current);
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = {
      id: e.pointerId,
      mode,
      flower,
      start: p,
      pump: s.pump,
      angle: s.angle,
      note: s.note,
      moved: false,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      p = coords(e);
    if (!g || g.id !== e.pointerId || !p) return;
    const travel = Math.hypot(p.x - g.start.x, p.y - g.start.y);
    if (travel > (g.mode === 'angle' ? 0.25 : 3)) g.moved = true;
    if (!g.moved) return;
    if (g.mode === 'pump')
      act({
        type: 'pump',
        opening: g.pump.opening + (p.x - g.start.x) / 58,
        hold: true,
      });
    if (g.mode === 'angle')
      act({
        type: 'angle',
        angle: g.angle + direction(p) - direction(g.start),
      });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    grip.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      if (g.mode === 'pump' || g.mode === 'angle')
        act({ type: 'restore', pump: g.pump, angle: g.angle, note: g.note });
      return;
    }
    if (!g.moved) {
      if (g.mode === 'pump')
        control(g.pump.opening > 0.02 ? 'squeeze' : 'refill');
      if (g.mode === 'tap' && (!running || activeTap))
        control(running ? 'close' : 'open');
      if (g.mode === 'vent') control('vent');
      if (g.mode === 'bloom' && g.flower) control(g.flower);
    }
    act({ type: 'rest' });
  }
  const trial = s.trial,
    doses = trial ? packets(trial) : [],
    recent =
      trial &&
      doses.filter((p) => trial.time >= p.start + p.arc.duration).at(-1);
  return (
    <section
      ref={root}
      className="lulu-fountain"
      data-lily-fountain=""
      data-fountain-phase={s.phase}
      data-fountain-charge={s.pump.charge}
      data-fountain-angle={s.angle}
      data-fountain-result={s.note}
      data-fountain-order={earned.map((k) => k.flower).join(',')}
    >
      <header>
        <h2 ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        {tool('home')}
      </header>
      <svg
        ref={element}
        data-fountain-field=""
        viewBox="0 0 600 400"
        className="fountain-scene"
        role="group"
        aria-label={c.scene}
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          if (night) {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              if (playing) control('step');
              else if (earned[0]) control(earned[0].flower);
            }
            return;
          }
          if (
            [
              'ArrowLeft',
              'ArrowRight',
              'ArrowUp',
              'ArrowDown',
              ' ',
              'Enter',
            ].includes(e.key)
          ) {
            e.preventDefault();
            if (running) {
              if (e.key === ' ' || e.key === 'Enter') control('step');
              return;
            }
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
              act({
                type: 'pump',
                opening:
                  s.pump.opening + (e.key === 'ArrowLeft' ? -0.25 : 0.25),
                hold: false,
              });
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
              act({
                type: 'angle',
                angle: s.angle + (e.key === 'ArrowUp' ? 4 : -4),
              });
            else control('open');
          }
        }}
      >
        <image
          href={night ? garden : pond}
          data-fountain-art=""
          width="600"
          height="400"
        />
        <Paints />
        {night && (
          <g data-fountain-garden-charge={nightCharge}>
            <rect
              x="202"
              y="283"
              width="36"
              height="43"
              rx="8"
              fill="url(#lulu-glass)"
              stroke="#d1b877"
              strokeWidth="2"
            />
            <path
              d={
                'M204 ' +
                (292 + nightCharge * 7) +
                'q8-2 16 0t16 0v' +
                (30 - nightCharge * 7) +
                'h-32z'
              }
              fill="#3ba5a4"
            />
            {Array.from({ length: Math.ceil(nightCharge * 4) }, (_, i) => (
              <circle
                key={i}
                cx={208 + (i % 4) * 7.5}
                cy={289 + Math.floor(i / 4) * 6}
                r="2"
                fill="#ffeaaa"
              />
            ))}
            <path
              d="M180 309q43-14 79-2l-8 20h-64z"
              fill="#606958"
              stroke="#c1a577"
              strokeWidth="3"
            />
            <Tap
              angle={selected?.arc.angle ?? earned[0]?.arc.angle ?? 38}
              active={playing}
              interactive={false}
            />
          </g>
        )}
        {(['buttercup', 'lily'] as const).map((f) => (
          <Bloom
            key={f}
            flower={f}
            open={earned.some((k) => k.flower === f)}
            moon={night}
          />
        ))}
        {!night && (
          <PumpPicture
            pump={s.pump}
            angle={s.angle}
            active={activeTap}
            cue={s.note === 'start' || s.note === 'dry'}
          />
        )}
        {trial && (
          <>
            <Stream
              a={trial.source}
              t={trial.time}
              quiet={trial.time > trial.cut}
            />
            {doses.map((p) => {
              const t = trial.time - p.start;
              return t >= 0 && t <= p.arc.duration ? (
                <Droplet key={p.start} a={p.arc} time={t} />
              ) : null;
            })}
            {recent && <Splash x={recent.arc.end} />}
          </>
        )}
        {!night && !running && s.last && (
          <>
            <Stream a={s.last} t={s.last.duration} quiet />
            <Splash x={s.last.end} />
          </>
        )}
        {earned.map((k, i) => (
          <g
            key={k.flower}
            data-fountain-earned={k.flower}
            data-order={i}
            {...serial(k.arc)}
            pointerEvents="none"
          >
            {night && (
              <>
                <path
                  d={path(k.arc)}
                  data-fountain-kept-path=""
                  fill="none"
                  stroke={k.flower === 'buttercup' ? '#f8d77f' : '#edb6e0'}
                  opacity=".65"
                  strokeDasharray="3 7"
                  strokeWidth="2.6"
                />
                <circle cx={k.arc.end} cy="264" r="3" fill="#fff1ba" />
              </>
            )}
          </g>
        ))}
        {night && selected && s.encore && (
          <g data-fountain-performance={selected.flower}>
            <Stream a={selected.arc} t={s.encore.t} />
            <Droplet a={selected.arc} time={s.encore.t} />
            {!playing && <Splash x={selected.arc.end} />}
          </g>
        )}
      </svg>
      <div className="fountain-summary">
        <p aria-live="polite">{c[s.note]}</p>
        <div className="fountain-stamps" aria-hidden="true">
          {(['buttercup', 'lily'] as const).map((f) => (
            <svg
              key={f}
              viewBox={cups[f].x - 44 + ' 224 88 77'}
              opacity={earned.some((k) => k.flower === f) ? 1 : 0.48}
            >
              <Bloom
                badge
                flower={f}
                open={earned.some((k) => k.flower === f)}
              />
            </svg>
          ))}
        </div>
      </div>
      <div className="fountain-tools">
        {night ? (
          <>
            {earned.map((k) => tool(k.flower))}
            {playing && tool('step')}
            {tool('replay')}
          </>
        ) : (
          <>
            {tool(s.pump.opening > 0.02 ? 'squeeze' : 'refill', running)}
            {tool('lower', running || s.angle <= 22)}
            {tool('raise', running || s.angle >= 70)}
            {running ? (
              <>
                {tool('close', !activeTap)}
                {tool('step')}
              </>
            ) : (
              tool('open')
            )}
            {tool('vent', running || s.pump.charge <= 0)}
            {earned.length === 2 && !running && tool('garden')}
          </>
        )}
      </div>
    </section>
  );
}
