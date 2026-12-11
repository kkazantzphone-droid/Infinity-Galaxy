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
import { harpCopy } from './copy';
import { HarpArt, Mark } from './HarpArt';
import {
  bridge,
  opening,
  pitch,
  playHarp,
  strings,
  tones,
  wave,
  type Tone,
} from './strings';
import studio from './studio.webp';
import lullaby from './lullaby.webp';
import './star-harp.css';

type IconName =
  | 'home'
  | 'sound'
  | 'mute'
  | 'lower'
  | 'higher'
  | 'pluck'
  | 'undo'
  | 'next'
  | 'play'
  | 'again';
const glyph: Record<IconName, string> = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  sound: 'M3 12h6l7-7v22l-7-7H3Zm17-2q7 6 0 12m4-16q12 10 0 20',
  mute: 'M3 12h6l7-7v22l-7-7H3Zm18 0 8 8m0-8-8 8',
  lower: 'M26 21a11 11 0 1 0-19 2m0-8v8h8',
  higher: 'M6 21a11 11 0 1 1 19 2m0-8v8h-8',
  pluck: 'M18 2v8l-5 8 5 12M3 18h10M8 13l5 5-5 5m15-14q6 7 0 14',
  undo: 'M3 15 11 7m-8 8h13q11 0 12 9M3 15l8 7',
  play: 'm9 5 18 11-18 11Z',
  next: 'm5 7 12 9-12 9Zm17 0v18',
  again: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
};
function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={glyph[name]}
        stroke="currentColor"
        fill={name === 'play' ? 'currentColor' : 'none'}
        strokeWidth="2.4"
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
          press();
      }}
      onClick={press}
    />
  );
}
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observeMotion(callback: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)'),
    host = document.querySelector('.infinity-galaxy[data-motion]'),
    observer = new MutationObserver(callback);
  media.addEventListener('change', callback);
  if (host)
    observer.observe(host, {
      attributes: true,
      attributeFilter: ['data-motion'],
    });
  return () => {
    media.removeEventListener('change', callback);
    observer.disconnect();
  };
}
function ring(context: AudioContext | null, hz: number) {
  if (context?.state !== 'running') return;
  const osc = context.createOscillator(),
    gain = context.createGain(),
    start = context.currentTime;
  osc.type = 'triangle';
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(0.095, start + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.69);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
  osc.start(start);
  osc.stop(start + 0.71);
}
type Gesture = {
  id: number;
  tone: Tone;
  kind: 'peg' | 'string';
  angle: number;
  degrees: number;
  start: number;
  caught: boolean;
  x: number;
  y: number;
};
export function StarHarp({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const ui = harpCopy(locale),
    [s, dispatch] = useReducer(playHarp, opening);
  const [sound, setSound] = useState<'off' | 'on' | 'unavailable'>('off'),
    audio = useRef<AudioContext | null>(null);
  const [pull, setPull] = useState<{
      tone: Tone;
      dx: number;
      y: number;
    } | null>(null),
    drag = useRef<Gesture | null>(null);
  const heading = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null),
    svg = useRef<SVGSVGElement>(null);
  const motion = useSyncExternalStore(observeMotion, allowMotion, () => false);
  const concert = s.phase === 'concert',
    composing = s.phase === 'compose',
    ready = composing && s.notes.length === 4;
  const tone = concert ? (s.notes[s.current]?.tone ?? s.selected) : s.selected,
    spec = strings[tone],
    tension = s.tension[tone],
    hz = pitch(tone, tension);
  const message = concert
    ? ui.finale
    : composing
      ? ready
        ? ui.ready
        : ui.compose
      : !s.touched
        ? ui.start
        : s.sounded?.tone !== tone
          ? ui.try
          : s.tuned[tone]
            ? ui.match
            : tension > spec.goal
              ? ui.tight
              : ui.loose;

  useLayoutEffect(() => {
    if (s.phase === 'compose')
      section.current
        ?.querySelector<HTMLButtonElement>('button[data-harp-select]')
        ?.focus();
    else heading.current?.focus();
  }, [s.phase]);
  useLayoutEffect(() => {
    if (
      ready &&
      (!document.activeElement ||
        document.activeElement === document.body ||
        document.activeElement.matches('button:disabled'))
    )
      section.current
        ?.querySelector<HTMLButtonElement>('[data-harp-action="play"]')
        ?.focus();
  }, [ready]);
  useEffect(
    () => () => {
      const ctx = audio.current;
      audio.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
    },
    [],
  );
  useEffect(() => {
    if (!concert) return;
    const note = s.notes[s.current];
    if (note) ring(audio.current, note.hz);
    if (!motion || s.current === s.notes.length - 1) return;
    const timer = window.setTimeout(() => dispatch({ type: 'next' }), 1050);
    return () => window.clearTimeout(timer);
  }, [concert, motion, s]);
  async function toggleSound() {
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
  function pluck(played: Tone) {
    if (concert || ready) return;
    ring(audio.current, pitch(played, s.tension[played]));
    dispatch({ type: 'pluck', tone: played });
  }
  function adjust(by: number) {
    dispatch({ type: 'turn', tone, tension: tension + by });
  }
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (concert || e.button !== 0 || !e.isPrimary || drag.current) return;
    const p = point(e);
    if (!p) return;
    const size = svg.current?.getBoundingClientRect().width ?? 600,
      radius = Math.max(22, (22 * 600) / size);
    const nearest = tones.reduce((a, b) =>
      Math.abs(strings[a].x - p.x) <= Math.abs(strings[b].x - p.x) ? a : b,
    );
    const node = strings[nearest],
      angle = Math.atan2(p.y - node.y, p.x - node.x);
    const peg =
      s.phase === 'tune' && Math.hypot(p.x - node.x, p.y - node.y) <= radius;
    if (
      !peg &&
      (Math.abs(node.x - p.x) > Math.max(30, radius) ||
        p.y < node.y + 10 ||
        p.y > bridge + 9)
    )
      return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dispatch({ type: 'select', tone: nearest });
    drag.current = {
      id: e.pointerId,
      tone: nearest,
      kind: peg ? 'peg' : 'string',
      angle,
      degrees: 0,
      start: s.tension[nearest],
      caught: Math.abs(p.x - node.x) <= 9,
      x: p.x,
      y: p.y,
    };
    if (!peg) setPull({ tone: nearest, dx: 0, y: p.y });
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current,
      p = point(e);
    if (!p || !g || g.id !== e.pointerId) return;
    const n = strings[g.tone];
    if (g.kind === 'string') {
      if (!g.caught) {
        if ((g.x - n.x) * (p.x - n.x) > 0 && Math.abs(p.x - n.x) > 3) return;
        if (p.y < n.y + 5 || p.y > bridge + 5) return;
        g.caught = true;
      }
      setPull({
        tone: g.tone,
        dx: Math.max(-34, Math.min(34, p.x - n.x)),
        y: Math.max(n.y + 12, Math.min(bridge - 7, p.y)),
      });
      return;
    }
    if (Math.hypot(p.x - n.x, p.y - n.y) < 4) return;
    const a = Math.atan2(p.y - n.y, p.x - n.x),
      change = Math.atan2(Math.sin(a - g.angle), Math.cos(a - g.angle));
    g.angle = a;
    g.degrees += (change * 180) / Math.PI;
    dispatch({
      type: 'turn',
      tone: g.tone,
      tension: g.start + Math.round(g.degrees / 48),
    });
  }
  function end(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current,
      p = point(e);
    if (!g || g.id !== e.pointerId || !p) return;
    move(e);
    drag.current = null;
    setPull(null);
    if (
      g.kind === 'string' &&
      ((g.caught && Math.abs(p.x - g.x) >= 9) ||
        (Math.abs(p.x - g.x) < 9 &&
          Math.abs(p.x - strings[g.tone].x) < 29 &&
          Math.abs(p.y - g.y) < 15))
    )
      pluck(g.tone);
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || concert) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      adjust(e.key === 'ArrowLeft' ? -1 : 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
      dispatch({
        type: 'select',
        tone:
          tones[(tones.indexOf(tone) + (e.key === 'ArrowDown' ? 1 : 2)) % 3] ??
          'moon',
      });
    else if (e.key === 'Enter' || e.key === ' ') {
      if (!e.repeat) pluck(tone);
    } else return;
    e.preventDefault();
  }
  return (
    <section
      ref={section}
      className="star-harp"
      data-star-harp=""
      data-harp-phase={s.phase}
      data-harp-current={s.current}
      data-harp-selected={tone}
    >
      <header className="harp-head">
        <h2 tabIndex={-1} ref={heading}>
          {concert ? ui.ending : ui.title}
        </h2>
        <Button
          data-harp-action="sound"
          aria-label={sound === 'on' ? ui.soundOff : ui.soundOn}
          aria-pressed={sound === 'on'}
          disabled={sound === 'unavailable'}
          press={() => void toggleSound()}
        >
          <Icon name={sound === 'on' ? 'sound' : 'mute'} />
        </Button>
        <Button
          data-harp-action="home"
          aria-label={ui.home}
          title={ui.home}
          press={onHome}
        >
          <Icon name="home" />
        </Button>
      </header>
      <div className="harp-stage">
        <img
          data-harp-art=""
          src={concert ? lullaby : studio}
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 600 400"
          ref={svg}
          tabIndex={concert ? -1 : 0}
          role="group"
          aria-label={ui.field}
          data-harp-scene=""
          onKeyDown={keys}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={() => {
            drag.current = null;
            setPull(null);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
            setPull(null);
          }}
        >
          <g
            transform={
              concert ? 'translate(64 20) scale(.86)' : 'translate(0 0)'
            }
          >
            <HarpArt s={s} pull={pull} motion={motion} />
          </g>
          {concert && (
            <g
              aria-hidden="true"
              data-harp-dream={tone}
              transform="translate(144 145)"
            >
              <path
                d="M-19 9Q-19 -12 0 -12Q17 -22 27 -3Q45 13 22 20H-5Q-19 20 -19 9Z"
                fill="#303345"
                stroke="#e9c384"
                strokeWidth="2.4"
              />
              <g transform="translate(7 3)">
                <Mark tone={tone} />
              </g>
              <circle cx="-11" cy="31" r="4" fill="#e9cd98" />
              <circle cx="-19" cy="41" r="2" fill="#e9cd98" />
            </g>
          )}
        </svg>
      </div>
      {s.phase === 'tune' && (
        <div className="harp-waves">
          {(['target', 'played'] as const).map((kind) => (
            <div key={kind}>
              <span>{ui[kind]}</span>
              <svg viewBox="-4 -14 200 28" aria-hidden="true">
                <path d="M0 0H192" stroke="#d6b773" opacity=".22" />
                <path
                  data-harp-wave={kind}
                  data-harp-hz={kind === 'target' ? spec.hz : hz}
                  d={wave(kind === 'target' ? spec.hz : hz)}
                  fill="none"
                  stroke={kind === 'target' ? '#ffde99' : spec.ink}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray={kind === 'target' ? '1 4' : undefined}
                />
              </svg>
            </div>
          ))}
        </div>
      )}
      {(composing || concert) && (
        <ol className="harp-strip" aria-label={ui.tone}>
          {[0, 1, 2, 3].map((i) => {
            const n = s.notes[i];
            return (
              <li
                key={i}
                data-harp-note={n ? i : undefined}
                data-harp-tone={n?.tone}
                data-harp-hz={n?.hz}
                aria-current={concert && s.current === i ? 'step' : undefined}
                aria-label={n ? ui[n.tone] : undefined}
              >
                {n ? (
                  <svg viewBox="-15 -15 30 30" aria-hidden="true">
                    <Mark tone={n.tone} />
                  </svg>
                ) : (
                  <span aria-hidden="true">·</span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className="harp-message">
        <p aria-live="polite">{message}</p>
        {(concert
          ? [ui.finale]
          : composing
            ? [ui.ready, ui.compose]
            : [ui.start, ui.try, ui.tight, ui.loose, ui.match]
        ).map((m) => (
          <p aria-hidden="true" key={m}>
            {m}
          </p>
        ))}
      </div>
      {!concert && (
        <div className="harp-controls">
          <div className="harp-selection">
            {tones.map((t) => (
              <Button
                key={t}
                data-harp-select={t}
                aria-label={ui[t] + (s.tuned[t] ? ' · ' + ui.tuned : '')}
                aria-pressed={tone === t}
                press={() => dispatch({ type: 'select', tone: t })}
              >
                <svg viewBox="-15 -15 30 30" aria-hidden="true">
                  <Mark tone={t} />
                </svg>
                {s.tuned[t] && <small aria-hidden="true">✓</small>}
              </Button>
            ))}
          </div>
          {!composing && (
            <div className="harp-adjust">
              <Button
                data-harp-action="lower"
                aria-label={ui.lower}
                title={ui.lower}
                disabled={tension === 0}
                press={() => adjust(-1)}
              >
                <Icon name="lower" />
              </Button>
              <Button
                data-harp-action="higher"
                aria-label={ui.higher}
                title={ui.higher}
                disabled={tension === 4}
                press={() => adjust(1)}
              >
                <Icon name="higher" />
              </Button>
            </div>
          )}
          <Button
            data-harp-action="pluck"
            className="harp-primary"
            disabled={ready}
            press={() => pluck(tone)}
          >
            <Icon name="pluck" />
            <span>{ui.pluck}</span>
          </Button>
          {composing && (
            <Button
              data-harp-action="undo"
              aria-label={ui.undo}
              title={ui.undo}
              disabled={!s.notes.length}
              press={() => dispatch({ type: 'undo' })}
            >
              <Icon name="undo" />
            </Button>
          )}
          {ready && (
            <Button
              className="harp-primary"
              data-harp-action="play"
              press={() => dispatch({ type: 'play' })}
            >
              <Icon name="play" />
              {ui.play}
            </Button>
          )}
        </div>
      )}
      {concert && (
        <div className="harp-controls">
          <Button
            className="harp-primary"
            data-harp-action="next"
            press={() => dispatch({ type: 'next' })}
          >
            <Icon name="next" />
            {ui.next}
          </Button>
          <Button
            data-harp-action="again"
            press={() => dispatch({ type: 'again' })}
          >
            <Icon name="again" />
            {ui.again}
          </Button>
          <Button
            data-harp-action="replay"
            press={() => dispatch({ type: 'replay' })}
          >
            {ui.replay}
          </Button>
        </div>
      )}
    </section>
  );
}
