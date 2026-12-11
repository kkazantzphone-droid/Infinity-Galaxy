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
import { echoCopy } from './copy';
import { BirdImage, CanyonArt, Horn } from './CanyonArt';
import {
  birds,
  distance,
  followEcho,
  homeOf,
  ledges,
  opening,
  posts,
  range,
  shelves,
  stations,
  type Bird,
  type Post,
} from './ranges';
import canyon from './canyon.webp';
import chorus from './chorus.webp';
import './echo-canyon.css';

type IconName =
  | 'home'
  | 'sound'
  | 'mute'
  | 'prev'
  | 'next'
  | 'search'
  | 'step'
  | 'chorus'
  | 'replay';
const glyph: Record<IconName, string> = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  sound: 'M3 12h6l7-7v22l-7-7H3Zm18-2q7 6 0 12m4-16q12 10 0 20',
  mute: 'M3 12h6l7-7v22l-7-7H3Zm18 0 8 8m0-8-8 8',
  prev: 'm20 6-10 10 10 10',
  next: 'm12 6 10 10-10 10',
  search: 'M20 20q-7 6-13 0t0-13q7-6 13 0t0 13Zm1 1 8 8',
  step: 'M3 16h6m2-6q6 6 0 12m5-18q11 12 0 24m5-26q14 14 0 28',
  chorus: 'M9 22V7l15-3v16m-15 0q-10-3-7 4q2 5 7 0m15-7q-10-2-7 5q3 4 7-1',
  replay: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
};
function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={glyph[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
function chirp(ctx: AudioContext | null, id: Bird | 'horn') {
  if (ctx?.state !== 'running') return;
  const notes =
    id === 'horn' ? [350] : id === 'swallow' ? [743, 1000] : [683, 570, 712];
  for (const [i, hz] of notes.entries()) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + i * 0.11;
    o.type = id === 'horn' ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(hz * 0.9, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.055);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.017);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g);
    g.connect(ctx.destination);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
    o.start(t);
    o.stop(t + 0.18);
  }
}
export function EchoCanyon({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const ui = echoCopy(locale),
    [s, dispatch] = useReducer(followEcho, opening),
    [singer, setSinger] = useState(0);
  const [sound, setSound] = useState<'off' | 'on' | 'unavailable'>('off'),
    audio = useRef<AudioContext | null>(null);
  const heading = useRef<HTMLHeadingElement>(null),
    root = useRef<HTMLElement>(null),
    finger = useRef<{ id: number; x: number; y: number } | null>(null);
  const motion = useSyncExternalStore(observe, allowMotion, () => false),
    sounding = s.phase === 'echo',
    end = s.phase === 'chorus',
    canListen = s.phase === 'listen';
  const radius = s.last ? range(s.last, homeOf(s, s.bird)) : 0,
    heard = s.heard[s.bird];
  const message = end
    ? ui.end
    : s.phase === 'ready'
      ? ui.ready
      : s.result === 'echo'
        ? heard.length < 2
          ? ui.second
          : ui.cross
        : ui[s.result];
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [s.round, end]);
  useLayoutEffect(() => {
    if (end) return;
    if (s.phase === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-echo-action="chorus"]')
        ?.focus();
    else if (
      document.activeElement === document.body ||
      document.activeElement?.matches('button:disabled')
    ) {
      const next = sounding
        ? '[data-echo-action="step"]'
        : s.last
          ? 'button[data-echo-call="' + s.last + '"]'
          : 'button[data-echo-call]';
      root.current?.querySelector<HTMLButtonElement>(next)?.focus();
    }
  }, [s, end, sounding]);
  useEffect(() => {
    if (!sounding || !motion) return;
    let frame: number, start: number | undefined;
    const duration = 320 + ((2 * radius) / 510) * 1000;
    function show(t: number) {
      start ??= t;
      const f = Math.min(1, 0.25 + (0.75 * (t - start)) / duration);
      dispatch({ type: 'advance', fraction: f });
      if (f < 1) frame = requestAnimationFrame(show);
    }
    frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, [sounding, motion, radius]);
  const previousPhase = useRef(s.phase);
  useEffect(() => {
    if (previousPhase.current === 'echo' && s.phase === 'listen')
      chirp(audio.current, s.bird);
    previousPhase.current = s.phase;
  }, [s.phase, s.bird]);
  useEffect(() => {
    if (!end) return;
    const who = s.found[singer % s.found.length];
    if (who) chirp(audio.current, who);
    if (!motion || singer >= 1) return;
    const timer = window.setTimeout(() => setSinger(1), 1000);
    return () => clearTimeout(timer);
  }, [end, singer, motion, s.found]);
  useEffect(
    () => () => {
      const ctx = audio.current;
      audio.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
    },
    [],
  );
  async function toggle() {
    const active = audio.current;
    if (active) {
      audio.current = null;
      setSound('off');
      await active.close().catch(() => undefined);
      return;
    }
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      setSound('on');
      await ctx.resume();
    } catch {
      if (ctx && audio.current !== ctx) return;
      audio.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
      setSound('unavailable');
    }
  }
  function call(post: Post) {
    if (!canListen) return;
    chirp(audio.current, 'horn');
    dispatch({ type: 'call', post });
  }
  function choose(b: Bird) {
    dispatch({ type: 'bird', bird: b });
  }
  function next(by: number) {
    const site =
      ledges[(ledges.indexOf(s.selected) + ledges.length + by) % ledges.length];
    if (site) dispatch({ type: 'select', site });
  }
  function step() {
    dispatch({ type: 'advance', fraction: s.progress < 0.64 ? 0.65 : 1 });
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const start = finger.current;
    finger.current = null;
    if (
      !canListen ||
      !start ||
      start.id !== e.pointerId ||
      Math.hypot(e.clientX - start.x, e.clientY - start.y) > 24
    )
      return;
    const m = e.currentTarget.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const hits = [
      ...posts.map((id) => ({
        d: distance(stations[id], p),
        go: () => call(id),
      })),
      ...ledges.map((site) => ({
        d: distance(shelves[site], p),
        go: () => dispatch({ type: 'look', site }),
      })),
    ].sort((a, b) => a.d - b.d);
    const hit = hits[0];
    if (hit && hit.d <= Math.max(26, 22 / m.a)) hit.go();
  }
  function keyboard(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (canListen && (e.key === 'ArrowRight' || e.key === 'ArrowLeft'))
      next(e.key === 'ArrowRight' ? 1 : -1);
    else if (canListen && ['1', '2', '3'].includes(e.key)) {
      const post = posts[Number(e.key) - 1];
      if (post && !e.repeat) call(post);
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (!e.repeat) {
        if (sounding) step();
        else if (canListen) dispatch({ type: 'look', site: s.selected });
      }
    } else return;
    e.preventDefault();
  }
  function sing() {
    setSinger(0);
    dispatch({ type: 'chorus' });
  }
  return (
    <section
      ref={root}
      className="echo-canyon"
      data-echo-canyon=""
      data-echo-phase={s.phase}
      data-echo-selected={s.selected}
      data-echo-active={s.bird}
      data-echo-result={s.result}
    >
      <header className="echo-head">
        <h2 ref={heading} tabIndex={-1}>
          {end ? ui.ending : ui.title}
        </h2>
        <Button
          data-echo-action="sound"
          aria-label={sound === 'on' ? ui.soundOff : ui.soundOn}
          aria-pressed={sound === 'on'}
          disabled={sound === 'unavailable'}
          press={() => void toggle()}
        >
          <Icon name={sound === 'on' ? 'sound' : 'mute'} />
        </Button>
        <Button
          data-echo-action="home"
          aria-label={ui.home}
          title={ui.home}
          press={onHome}
        >
          <Icon name="home" />
        </Button>
      </header>
      <div className="echo-picture">
        <img
          data-echo-art=""
          src={end ? chorus : canyon}
          alt=""
          draggable={false}
        />
        <svg
          data-echo-scene=""
          viewBox="0 0 600 400"
          tabIndex={end ? -1 : 0}
          role="group"
          aria-label={ui.field}
          onPointerDown={(e) => {
            if (e.isPrimary && e.button === 0 && canListen) {
              e.preventDefault();
              finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerUp={up}
          onPointerCancel={() => {
            finger.current = null;
          }}
          onLostPointerCapture={() => {
            finger.current = null;
          }}
          onKeyDown={keyboard}
        >
          <CanyonArt s={s} singer={singer} />
        </svg>
      </div>
      <div className="echo-message">
        <p aria-live="polite">{message}</p>
        {(end
          ? [ui.end]
          : [
              ui.start,
              ui.calling,
              ui.second,
              ui.cross,
              ui.same,
              ui.empty,
              ui.mist,
              ui.found,
              ui.ready,
            ]
        ).map((m) => (
          <p aria-hidden="true" key={m}>
            {m}
          </p>
        ))}
      </div>
      <div className="echo-controls">
        {(canListen || sounding) && (
          <>
            <div className="echo-birds">
              {birds.map((b) => (
                <Button
                  data-echo-bird={b}
                  key={b}
                  disabled={sounding || s.found.includes(b)}
                  aria-pressed={s.bird === b}
                  aria-label={ui[b]}
                  title={ui[b]}
                  press={() => choose(b)}
                >
                  <svg viewBox="-20 -30 40 40" aria-hidden="true">
                    <BirdImage bird={b} size={39} />
                  </svg>
                  {s.found.includes(b) && <small>✓</small>}
                </Button>
              ))}
            </div>
            <div className="echo-posts">
              {posts.map((p) => (
                <Button
                  data-echo-call={p}
                  key={p}
                  disabled={sounding}
                  aria-label={ui[p]}
                  title={ui[p]}
                  press={() => call(p)}
                >
                  <svg viewBox="-19 -16 38 43" aria-hidden="true">
                    <Horn post={p} />
                  </svg>
                  {heard.includes(p) && <small>✓</small>}
                </Button>
              ))}
            </div>
            {sounding ? (
              <Button
                data-echo-action="step"
                className="echo-primary"
                press={step}
              >
                <Icon name="step" />
                {ui.step}
              </Button>
            ) : (
              <div className="echo-search">
                <Button
                  data-echo-action="prev"
                  aria-label={ui.previous}
                  press={() => next(-1)}
                >
                  <Icon name="prev" />
                </Button>
                <Button
                  data-echo-action="search"
                  className={heard.length >= 2 ? 'echo-primary' : undefined}
                  aria-label={ui.search + ' · ' + ui[s.selected]}
                  press={() => dispatch({ type: 'look', site: s.selected })}
                >
                  <Icon name="search" />
                  {ui.search}
                </Button>
                <Button
                  data-echo-action="next"
                  aria-label={ui.next}
                  press={() => next(1)}
                >
                  <Icon name="next" />
                </Button>
              </div>
            )}
          </>
        )}
        {s.phase === 'ready' && (
          <Button
            data-echo-action="chorus"
            className="echo-primary"
            press={sing}
          >
            <Icon name="chorus" />
            {ui.chorus}
          </Button>
        )}
        {end && (
          <>
            <Button
              data-echo-action="next"
              className="echo-primary"
              press={() => setSinger((v) => v + 1)}
            >
              <Icon name="chorus" />
              {ui.chorus}
            </Button>
            <Button
              data-echo-action="replay"
              press={() => dispatch({ type: 'replay' })}
            >
              <Icon name="replay" />
              {ui.replay}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
