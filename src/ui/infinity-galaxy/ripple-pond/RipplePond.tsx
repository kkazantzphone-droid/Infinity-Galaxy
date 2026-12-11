import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { rippleCopy } from './copy';
import { Acorn, PondArt } from './PondArt';
import { opening, ripple, stops, waveEnd } from './water';
import pond from './pond.webp';
import concert from './concert.webp';
import './ripple-pond.css';

const arrows = {
  left: { x: -12, y: 0 },
  right: { x: 12, y: 0 },
  up: { x: 0, y: -12 },
  down: { x: 0, y: 12 },
};
type Dir = keyof typeof arrows;
type Name = Dir | 'home' | 'drop' | 'step' | 'sing' | 'replay' | 'sound';
function Icon({ name }: { name: Name }) {
  const path =
    name === 'home'
      ? 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22'
      : name === 'step'
        ? 'M6 22q10 8 20 0M3 16q13 10 26 0M12 9l8 3-8 3Z'
        : name === 'sing'
          ? 'M8 22V7l15-3v16m-15 0q-10-3-7 4q2 5 7 0m15-7q-10-2-7 5q3 4 7-1'
          : name === 'replay'
            ? 'M5 19a11 11 0 1 1 5 7M4 10v10h10'
            : name === 'sound'
              ? 'M3 12h6l7-7v22l-7-7H3Zm18-2q7 6 0 12m4-16q12 10 0 20'
              : 'M5 16h21m-9-9 9 9-9 9';
  const angle =
    name === 'left' ? 180 : name === 'up' ? -90 : name === 'down' ? 90 : 0;
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      {name === 'drop' ? (
        <g transform="translate(16 18) scale(.8)">
          <Acorn />
        </g>
      ) : (
        <path
          transform={'rotate(' + angle + ' 16 16)'}
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
function Button({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { press: () => void }) {
  const t = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        t.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        t.current = null;
      }}
      onTouchEnd={(e) => {
        const p = Array.from(e.changedTouches).find(
          (c) => c.identifier === t.current,
        );
        t.current = null;
        e.preventDefault();
        if (
          p &&
          !e.touches.length &&
          e.currentTarget.contains(
            document.elementFromPoint(p.clientX, p.clientY),
          )
        )
          press();
      }}
      onClick={press}
    />
  );
}
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observe(callback: () => void) {
  const q = window.matchMedia('(prefers-reduced-motion: reduce)'),
    host = document.querySelector('.infinity-galaxy[data-motion]'),
    o = new MutationObserver(callback);
  q.addEventListener('change', callback);
  if (host)
    o.observe(host, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    q.removeEventListener('change', callback);
    o.disconnect();
  };
}
export function RipplePond({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const ui = rippleCopy(locale),
    [s, dispatch] = useReducer(ripple, opening),
    [chorus, setChorus] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null),
    root = useRef<HTMLElement>(null),
    drag = useRef<number | null>(null);
  const [audioFailed, setAudioFailed] = useState(false),
    sound = useRef<AudioContext | null>(null);
  const motion = useSyncExternalStore(observe, allowMotion, () => false),
    waving = s.phase === 'wave',
    ended = s.phase === 'concert';
  const message =
    ended && s.pool
      ? ui[s.pool]
      : waving
        ? ui.wave
        : s.phase === 'ready'
          ? ui.ready
          : !s.used
            ? ui.start
            : s.wider
              ? ui.apart
              : ui.aim;
  useLayoutEffect(() => {
    if (ended || s === opening) heading.current?.focus();
    else if (s.phase === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-ripple-action="sing"]')
        ?.focus();
    else if (
      document.activeElement === document.body ||
      document.activeElement?.matches('button:disabled')
    )
      root.current
        ?.querySelector<HTMLButtonElement>(
          waving
            ? '[data-ripple-action="step"]'
            : '[data-ripple-action="drop"]',
        )
        ?.focus();
  }, [s, waving, ended]);
  useEffect(() => {
    if (!waving || !motion) return;
    let frame: number, start: number | undefined;
    function advance(t: number) {
      start ??= t;
      const r = Math.min(waveEnd, (t - start) * 0.205);
      dispatch({ type: 'radius', r });
      if (r < waveEnd) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [waving, motion]);
  useEffect(
    () => () => {
      const ctx = sound.current;
      sound.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
    },
    [],
  );
  async function hearDuet() {
    setChorus((v) => v + 1);
    if (audioFailed || sound.current) return;
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      sound.current = ctx;
      await ctx.resume();
      if (ctx !== sound.current) return;
      const low = s.pool === 'bells' ? 294 : 262,
        notes = [low, low * 1.25, low * 1.5, low * 1.25];
      for (const [i, hz] of notes.entries()) {
        const o = ctx.createOscillator(),
          gain = ctx.createGain(),
          t = ctx.currentTime + i * 0.14;
        o.type = 'sine';
        o.frequency.setValueAtTime(hz * 0.9, t);
        o.frequency.exponentialRampToValueAtTime(hz, t + 0.055);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.085, t + 0.022);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        o.connect(gain);
        gain.connect(ctx.destination);
        const playing = ctx;
        o.onended = () => {
          o.disconnect();
          gain.disconnect();
          if (i === notes.length - 1 && sound.current === playing) {
            sound.current = null;
            void playing.close().catch(() => undefined);
          }
        };
        o.start(t);
        o.stop(t + 0.24);
      }
    } catch {
      if (ctx && sound.current !== ctx) return;
      sound.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
      setAudioFailed(true);
    }
  }
  function replay() {
    const ctx = sound.current;
    sound.current = null;
    if (ctx) void ctx.close().catch(() => undefined);
    setChorus(0);
    dispatch({ type: 'replay' });
  }
  function aim(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    if (p.x < 115 || p.x > 560 || p.y < 83 || p.y > 333) return;
    dispatch({ type: 'aim', p });
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (s.phase !== 'aim' || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = e.pointerId;
    aim(e);
  }
  function nudge(dir: Dir) {
    const d = arrows[dir];
    dispatch({ type: 'aim', p: { x: s.aim.x + d.x, y: s.aim.y + d.y } });
  }
  function step() {
    dispatch({
      type: 'radius',
      r: stops.find((r) => r > s.radius + 0.001) ?? waveEnd,
    });
  }
  function key(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.key === ' ' || e.key === 'Enter') && (s.phase === 'aim' || waving)) {
      if (!e.repeat) {
        if (waving) step();
        else dispatch({ type: 'drop' });
      }
    } else if (s.phase === 'aim' && e.key.startsWith('Arrow')) {
      const dir = e.key.slice(5).toLowerCase();
      if (!(dir in arrows)) return;
      nudge(dir as Dir);
    } else return;
    e.preventDefault();
  }
  return (
    <section
      ref={root}
      className="ripple-pond"
      data-ripple-pond=""
      data-ripple-phase={s.phase}
      data-ripple-meeting={s.pool ?? ''}
      data-ripple-count={s.used}
    >
      <header className="ripple-head">
        <h2 tabIndex={-1} ref={heading}>
          {ended ? ui.ending : ui.title}
        </h2>
        <Button
          data-ripple-action="home"
          aria-label={ui.home}
          title={ui.home}
          press={onHome}
        >
          <Icon name="home" />
        </Button>
      </header>
      <div className="ripple-picture">
        <img
          data-ripple-art=""
          src={ended ? concert : pond}
          alt=""
          draggable={false}
        />
        <svg
          data-ripple-scene=""
          viewBox="0 0 600 400"
          tabIndex={ended ? -1 : 0}
          role="group"
          aria-label={ui.field}
          onPointerDown={start}
          onPointerMove={(e) => {
            if (drag.current === e.pointerId) aim(e);
          }}
          onPointerUp={(e) => {
            if (e.pointerId === drag.current) {
              aim(e);
              drag.current = null;
            }
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={key}
        >
          <PondArt s={s} chorus={chorus} />
        </svg>
      </div>
      <div className="ripple-message">
        <p aria-live="polite">{message}</p>
        {(ended
          ? [ui.bells, ui.lanterns]
          : [ui.start, ui.wave, ui.aim, ui.apart, ui.ready]
        ).map((m) => (
          <p aria-hidden="true" key={m}>
            {m}
          </p>
        ))}
      </div>
      <div className="ripple-controls">
        {(s.phase === 'aim' || waving) && (
          <>
            <div className="ripple-arrows">
              {(['left', 'up', 'down', 'right'] as const).map((dir) => (
                <Button
                  data-ripple-action={dir}
                  key={dir}
                  disabled={waving}
                  aria-label={ui[dir]}
                  title={ui[dir]}
                  press={() => nudge(dir)}
                >
                  <Icon name={dir} />
                </Button>
              ))}
            </div>
            <Button
              className="ripple-primary"
              data-ripple-action={waving ? 'step' : 'drop'}
              press={waving ? step : () => dispatch({ type: 'drop' })}
            >
              <Icon name={waving ? 'step' : 'drop'} />
              {waving ? ui.step : ui.drop}
            </Button>
          </>
        )}
        {s.phase === 'ready' && (
          <Button
            className="ripple-primary"
            data-ripple-action="sing"
            press={() => dispatch({ type: 'sing' })}
          >
            <Icon name="sing" />
            {ui.sing}
          </Button>
        )}
        {ended && (
          <>
            <Button
              data-ripple-action="sound"
              disabled={audioFailed}
              press={() => void hearDuet()}
              aria-label={ui.sing}
              title={ui.sing}
            >
              <Icon name="sound" />
            </Button>
            <Button data-ripple-action="replay" press={replay}>
              <Icon name="replay" />
              {ui.replay}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
