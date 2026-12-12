import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { teaCopy } from './copy';
import {
  clamp,
  frame,
  goal,
  hint,
  ink,
  kinds,
  make,
  nextEmpty,
  play,
  type Brew,
  type Event,
  type Guest,
} from './sand';
import { Cup, Glassware, GuestPicture, Receipt } from './Glassware';
import { TeaField, type Grip } from './TeaField';
import fair from './fair.webp';
import './tea.css';
type Action =
  | Grip
  | 'undo'
  | 'stamp'
  | 'previous'
  | 'forward'
  | 'both'
  | 'replay'
  | 'new'
  | 'home';
type Movie = { from: number; to: number; ms: number };
const guests = ['mouse', 'owl'] as const;
const jobs = () => ({ mouse: make('mouse'), owl: make('owl') });
const icons: Record<Action, string> = {
  small: '↷',
  large: '↷',
  next: '⌛',
  serve: '☕',
  undo: '↶',
  stamp: '✿',
  previous: '◀',
  forward: '▶',
  both: '▣',
  replay: '▷',
  new: '↻',
  home: '⌂',
};
function Mini({ b, slot }: { b: Brew; slot: number }) {
  const left = slot === 0,
    sc = frame(b.events),
    x = left ? 194 : 440;
  return (
    <svg viewBox={left ? '0 0 300 400' : '300 0 300 400'} aria-hidden="true">
      <image href={fair} width="600" height="400" />
      <GuestPicture guest={b.guest} foot={{ x: x + 35, y: 206 }} size={153} />
      <g
        transform={`translate(${x - 91 - 218 * 0.2} ${206 - 195 * 0.2}) scale(.2)`}
      >
        {kinds.map((k) => (
          <Glassware key={k} size={k} g={sc[k]} />
        ))}
      </g>
      <Cup
        x={x - 9}
        y={218}
        scale={0.89}
        guest={b.guest}
        time={sc.time}
        stamp={b.stamp}
      />

      <Receipt
        events={b.events}
        position={b.events.length}
        x={left ? 82 : 317}
        y={253}
        width={216}
      />
    </svg>
  );
}
export function SandglassTeaRoom({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const w = teaCopy(locale),
    motion = useStoryMotion(),
    [all, setAll] = useState(jobs),
    [guest, setGuest] = useState<Guest>('mouse'),
    [kept, setKept] = useState<Brew[]>([]),
    [inspect, setInspect] = useState<Brew | null>(null),
    [cursor, setCursor] = useState<number | null>(null),
    [movie, setMovie] = useState<Movie | null>(null),
    [held, setHeld] = useState(false),
    [notice, setNotice] = useState<'wrong' | 'dry' | null>(null);
  const root = useRef<HTMLElement>(null),
    physical = useRef(false),
    last = useRef<Guest>('mouse'),
    b = inspect ?? all[guest],
    n = b.events.length,
    sc = frame(b.events),
    position = clamp(!motion && movie ? movie.to : (cursor ?? n), 0, n),
    shown = frame(b.events, position),
    fairView = kept.length === 2 && !inspect,
    current = b.events[Math.floor(position)],
    pouring = current?.kind === 'flow' ? (position % 1) * current.duration : 0,
    ready = sc.time === goal(b.guest),
    cue = hint(sc, b.guest);
  useEffect(() => {
    if (!movie || held) return;
    if (!motion) {
      const frameId = requestAnimationFrame(() => {
        setCursor(movie.to);
        setMovie(null);
      });
      return () => cancelAnimationFrame(frameId);
    }
    const start = performance.now();
    let fid = 0;
    const tick = (now: number) => {
      const t = clamp((now - start) / movie.ms, 0, 1);
      setCursor(movie.from + (movie.to - movie.from) * t);
      if (t >= 1) {
        setMovie(null);
        return;
      }
      fid = requestAnimationFrame(tick);
    };
    fid = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(fid);
  }, [movie, held, motion]);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    let sel = '';
    if (fairView) sel = '[data-tea-kept="' + last.current + '"]';
    else if (inspect) sel = '[data-tea-action=previous]';
    else if (
      !el.contains(document.activeElement) ||
      (document.activeElement instanceof HTMLButtonElement &&
        (document.activeElement.disabled ||
          document.activeElement.dataset.teaAction === 'serve'))
    )
      sel = '[data-tea-action=next]';
    if (sel) el.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
  }, [guest, fairView, inspect]);
  function seek(to: number) {
    setMovie(null);
    setCursor(clamp(to, 0, n));
  }
  function run(from: number, to: number, ms: number) {
    setMovie(null);
    if (!motion || Math.abs(to - from) < 0.015) {
      setCursor(to);
      return;
    }
    setCursor(from);
    setMovie({ from, to, ms });
  }
  function record(e: Event, part = 0) {
    const newer = play(b, e);
    if (newer === b) return;
    setAll((old) => ({ ...old, [guest]: newer }));
    setNotice(null);
    run(
      n + part,
      n + 1,
      (e.kind === 'flow' ? Math.min(1450, 560 + 190 * e.duration) : 590) *
        Math.max(0.05, 1 - part),
    );
  }
  function keep() {
    if (!ready) {
      setNotice('wrong');
      return;
    }
    const next = [...kept, b];
    last.current = b.guest;
    setKept(next);
    setCursor(null);
    setMovie(null);
    setNotice(null);
    if (next.length === 1) setGuest(b.guest === 'mouse' ? 'owl' : 'mouse');
  }
  function action(k: Action, sign: 1 | -1 = 1, part = 0) {
    if (k === 'home') {
      onHome();
      return;
    }
    if (k === 'new') {
      setAll(jobs());
      setKept([]);
      setInspect(null);
      setGuest('mouse');
      setMovie(null);
      setCursor(null);
      setNotice(null);
      return;
    }
    if (k === 'both') {
      setInspect(null);
      setMovie(null);
      setCursor(null);
      return;
    }
    if (k === 'previous') {
      seek(Math.ceil(position - 1e-6) - 1);
      return;
    }
    if (k === 'forward' || (inspect && k === 'next')) {
      seek(Math.floor(position + 1e-6) + 1);
      return;
    }
    if (k === 'replay') {
      if (motion) run(0, n, Math.max(900, n * 870));
      else seek(0);
      return;
    }
    if (inspect) {
      if (k === 'serve') {
        action('both');
        return;
      }
      if (k === 'small' || k === 'large') {
        const index = b.events.findIndex(
          (e, i) => i >= position && e.kind === 'flip' && e.size === k,
        );
        if (index >= 0) seek(index + 1);
        else {
          const found = b.events.findIndex(
            (e) => e.kind === 'flip' && e.size === k,
          );
          if (found >= 0) seek(found + 1);
        }
      }
      return;
    }
    if (k === 'serve') {
      keep();
      return;
    }
    if (k === 'undo') {
      setAll((old) => ({
        ...old,
        [guest]: { ...b, events: b.events.slice(0, -1) },
      }));
      setMovie(null);
      setCursor(null);
      setNotice(null);
      return;
    }
    if (k === 'stamp') {
      setAll((old) => ({
        ...old,
        [guest]: { ...b, stamp: b.stamp === 'leaf' ? 'sun' : 'leaf' },
      }));
      return;
    }
    if (k === 'next') {
      const duration = nextEmpty(sc);
      if (duration <= 0) {
        setNotice('dry');
        return;
      }
      record({ kind: 'flow', duration });
      return;
    }
    if (k === 'small' || k === 'large')
      record({ kind: 'flip', size: k, sign }, part);
  }
  const button = (k: Action, disabled = false) => (
    <StoryButton
      key={k}
      data-tea-action={k}
      aria-label={w[k]}
      disabled={disabled}
      press={() => action(k)}
    >
      <b
        aria-hidden="true"
        className={
          k === 'small' ? 'yrsa-gold' : k === 'large' ? 'yrsa-blue' : ''
        }
      >
        {k === 'stamp' ? (b.stamp === 'leaf' ? '❧' : '☀') : icons[k]}
      </b>
      <span>{w[k]}</span>
    </StoryButton>
  );
  const msg = fairView
    ? w.gallery
    : inspect
      ? w.inspect
      : notice === 'dry'
        ? w.dry
        : sc.time > goal(b.guest)
          ? w.over
          : notice === 'wrong'
            ? w.wrong
            : ready
              ? w.done
              : cue === 'small'
                ? w.flipSmall
                : cue === 'large'
                  ? w.flipLarge
                  : w.prep;
  return (
    <section
      className="yrsa"
      ref={root}
      lang={locale}
      data-tea-root=""
      data-project={b.guest}
      data-phase={fairView ? 'fair' : inspect ? 'inspect' : 'work'}
      data-time={sc.time}
      data-view-time={shown.time}
      data-busy={!!movie && motion}
      data-events={n}
      data-stamp={b.stamp}
      data-cursor={position}
      onPointerDownCapture={() => {
        physical.current = false;
      }}
      onClickCapture={(e) => {
        if (physical.current && e.detail) {
          physical.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <header>
        <h2>{w.title}</h2>
        <StoryButton data-tea-action="home" aria-label={w.home} press={onHome}>
          ⌂
        </StoryButton>
      </header>
      {fairView ? (
        <>
          <div className="yrsa-fair">
            {kept.map((v, i) => (
              <StoryButton
                key={v.guest}
                data-tea-kept={v.guest}
                data-time={frame(v.events).time}
                data-events={JSON.stringify(v.events)}
                data-stamp={v.stamp}
                data-ink={ink(v.guest, frame(v.events).time)}
                aria-label={w[v.guest]}
                press={() => {
                  last.current = v.guest;
                  setInspect(v);
                  setCursor(null);
                  setMovie(null);
                  setNotice(null);
                }}
              >
                <Mini b={v} slot={i} />
                <span>{w[v.guest]} ⤢</span>
              </StoryButton>
            ))}
          </div>
          <div className="yrsa-tools">{button('new')}</div>
        </>
      ) : (
        <>
          {!inspect && (
            <div className="yrsa-guests">
              {guests.map((g) => (
                <StoryButton
                  key={g}
                  data-tea-project={g}
                  aria-label={w[g]}
                  aria-pressed={g === guest}
                  disabled={kept.some((v) => v.guest === g)}
                  press={() => {
                    setGuest(g);
                    setCursor(null);
                    setMovie(null);
                    setNotice(null);
                  }}
                >
                  <svg viewBox="0 0 40 36" aria-hidden="true">
                    <GuestPicture guest={g} foot={{ x: 19, y: 36 }} size={39} />
                  </svg>
                  <span>{w[g]}</span>
                </StoryButton>
              ))}
            </div>
          )}
          <TeaField
            key={b.guest + (inspect ? 'i' : 'w')}
            brew={b}
            scene={shown}
            pouring={pouring}
            inspect={!!inspect}
            disabled={false}
            gesture={(h) => {
              setHeld(h);
              if (h && movie) {
                setMovie(null);
                setCursor(null);
              }
            }}
            handled={() => {
              physical.current = true;
            }}
            act={action}
            label={msg}
          />
          {
            <div className="yrsa-line">
              <svg
                className="yrsa-receipt"
                viewBox="0 0 110 33"
                aria-hidden="true"
              >
                <Receipt
                  events={b.events}
                  position={position}
                  x={0}
                  y={0}
                  width={110}
                />
              </svg>
              <input
                data-tea-scrub=""
                type="range"
                min="0"
                max={n || 1}
                disabled={n === 0}
                step=".01"
                value={position}
                aria-label={w.film}
                onChange={(e) => seek(Number(e.target.value))}
              />
              <svg viewBox="0 0 27 24" aria-hidden="true">
                <path
                  d="M3 5q0 17 10 15 9 0 9-15Z"
                  fill={ink(b.guest, shown.time)}
                  stroke="#f1c98d"
                  strokeWidth="2"
                />
              </svg>
            </div>
          }
          <div className="yrsa-tools">
            {(inspect
              ? (['previous', 'forward', 'replay', 'both'] as const)
              : (['small', 'large', 'next', 'serve', 'undo', 'stamp'] as const)
            ).map((k) => button(k, k === 'undo' && n === 0))}
          </div>
        </>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}
