import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { Track } from './Track';
import { reelCopy } from './copy';
import { baskets } from './art';
import {
  aim,
  baseLength,
  clamp,
  critical,
  fresh,
  geometry,
  parked,
  tug,
  type Frame,
  type Stage,
  type P,
} from './mechanics';
import './reels.css';
type Pull = { angle: number; strength: number; frames: Frame[] };
type Hand = {
  id: number;
  inverse: DOMMatrix;
  p: P;
  origin: P;
  distance: number;
  angle: number;
  stretch: number;
};
const paths = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  low: 'M3 19l23-7m-6-2 7 2-4 6',
  high: 'M8 29l8-24m-6 5 6-6 3 8',
  through: 'M7 29L20 3m-7 11 7 4M2 28h15',
  short: 'M3 17h17m-5-5 6 5-6 5',
  long: 'M2 17h25m-7-8 8 8-8 8',
  undo: 'm4 10 8-7v5h5a10 10 0 1 1-8 16m-5-14 8 7v-5',
  tie: 'M3 17q-1-16 12-1 16-18 15-3t-15 3L6 27m9-11 10 12',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  first: 'M6 4v24m19-23L9 16l16 11z',
  step: 'm4 7 12 9-12 9zm14 0 12 9-12 9z',
};
const messages = [
  'start',
  'second',
  'aim',
  'toward',
  'away',
  'still',
  'at',
  'look',
] as const;
type Key = keyof typeof paths;
export function RibbonReels({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = reelCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [book, save] = useState<Pull[][]>([]),
    [index, select] = useState<Stage>(0),
    [moves, record] = useState<Pull[]>([]),
    [shown, show] = useState(0),
    [selected, choose] = useState(25),
    [gesture, grasp] = useState<{ angle: number; stretch: number } | null>(
      null,
    ),
    [film, roll] = useState<Pull | null>(null),
    [clock, seek] = useState(0),
    [message, say] = useState<(typeof messages)[number]>('start');
  const done = book.length === 2,
    stage = done ? index : book.length === 0 ? 0 : 1,
    saved = book[stage] ?? [],
    rows = done ? saved.slice(0, shown) : moves,
    last = rows.at(-1),
    reel = last?.frames.at(-1)?.reel ?? fresh(stage),
    at = parked(stage, reel) && !film,
    angle = gesture?.angle ?? (done ? (last?.angle ?? 25) : selected);
  const firstFrame = useRef(0);
  const heldFrames =
    gesture && gesture.stretch > 7
      ? tug(stage, reel, gesture.angle, gesture.stretch)
      : null;
  const frame = film?.frames[clock] ?? heldFrames?.[14],
    trails = rows.map((r) => r.frames.map((f) => f.reel));
  if (film) trails.push(film.frames.slice(0, clock + 1).map((f) => f.reel));
  else if (heldFrames) trails.push(heldFrames.slice(0, 15).map((f) => f.reel));
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-reel-picture]' : '[data-reel-action="low"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  useEffect(() => {
    if (!film) return;
    const origin = firstFrame.current,
      start = performance.now();
    let handle = 0,
      n = origin;
    function tick(now: number) {
      if (!film) return;
      n = motion
        ? Math.max(
            n,
            Math.min(
              film.frames.length - 1,
              origin + Math.floor((now - start) / 20),
            ),
          )
        : film.frames.length - 1;
      seek(n);
      if (n === film.frames.length - 1) {
        if (done) show((s) => s + 1);
        else record((s) => [...s, film]);
        roll(null);
      } else handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [film, motion, done]);
  function pull(phi: number, strength: number, from = 0) {
    if (film || done) return;
    const frames = tug(stage, reel, phi, strength),
      dist = (frames.at(-1)?.reel.x ?? reel.x) - reel.x;
    const m = { angle: phi, strength, frames };
    choose(phi);
    say(Math.abs(dist) < 1 ? 'still' : dist > 0 ? 'toward' : 'away');
    if (motion) {
      firstFrame.current = from;
      seek(from);
      roll(m);
    } else record([...moves, m]);
  }
  function action(k: Key) {
    if (k === 'home') {
      onHome();
      return;
    }
    if (film) return;
    if (k === 'again') {
      save([]);
      select(0);
      record([]);
      choose(25);
      show(0);
      say('start');
      return;
    }
    if (k === 'first') {
      show(0);
      return;
    }
    if (k === 'step') {
      const next = saved[shown];
      if (!next) return;
      if (motion) {
        firstFrame.current = 0;
        seek(0);
        roll(next);
      } else show(shown + 1);
      return;
    }
    if (done) return;
    if (k === 'tie') {
      if (!at) return;
      save([...book, moves]);
      if (stage === 0) {
        record([]);
        choose(25);
        say('second');
      } else {
        select(0);
        show(book[0]?.length ?? 0);
      }
      return;
    }
    if (k === 'undo') {
      record(moves.slice(0, -1));
      choose(last?.angle ?? 25);
      say(stage ? 'second' : 'aim');
      return;
    }
    if (k === 'short' || k === 'long') {
      pull(selected, k === 'short' ? 27 : 61);
      return;
    }
    choose(k === 'low' ? 20 : k === 'high' ? 82 : critical(stage));
    say('aim');
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      film ||
      done ||
      hand.current ||
      e.button !== 0 ||
      !(e.target as Element).closest('[data-reel-grip]')
    )
      return;
    const m = e.currentTarget.getScreenCTM();
    if (!m) return;
    const inverse = m.inverse(),
      p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse),
      origin = geometry(stage, reel, selected).hand;
    hand.current = {
      id: e.pointerId,
      inverse,
      p,
      origin,
      distance: 0,
      angle: selected,
      stretch: 0,
    };
    grasp({ angle: selected, stretch: 0 });
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inverse),
      dx = q.x - h.p.x,
      dy = q.y - h.p.y;
    h.distance = Math.max(h.distance, Math.hypot(dx, dy));
    const where = aim(stage, reel, { x: h.origin.x + dx, y: h.origin.y + dy });
    h.angle = where.angle;
    h.stretch = where.stretch;
    grasp(where);
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    grasp(null);
    if (h.distance < 4) {
      pull(selected, 27);
      return;
    }
    if (h.stretch > 7) {
      pull(h.angle, clamp(h.stretch, 7, 66), 14);
      return;
    }
    choose(h.angle);
    say('aim');
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (hand.current?.id === e.pointerId) {
      hand.current = null;
      grasp(null);
    }
  }
  const button = (k: Key, disabled = false) => (
    <StoryButton
      key={k}
      data-reel-action={k}
      disabled={disabled}
      press={() => action(k)}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={paths[k]} />
      </svg>
      {c[k]}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="vigga-reels"
      data-reel-story=""
      data-reel-stage={done ? 2 : stage}
      data-reel-trip={stage}
      data-reel-count={rows.length}
      data-reel-ready={at}
      data-reel-busy={!!film}
      data-reel-aim={angle}
      data-reel-stretch={gesture?.stretch ?? 0}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home')}
      </header>
      {done && (
        <div className="vigga-tools">
          {book.map((story, i) => (
            <StoryButton
              key={i}
              data-reel-picture={i}
              disabled={!!film}
              aria-pressed={i === index}
              press={() => {
                select(i === 0 ? 0 : 1);
                show(story.length);
              }}
            >
              <img src={baskets[i === 0 ? 0 : 1]} alt="" />
              {i ? c.bird : c.cherry}
            </StoryButton>
          ))}
        </div>
      )}
      <Track
        stage={stage}
        reel={reel}
        angle={angle}
        frame={frame}
        length={baseLength + (gesture?.stretch ?? 0)}
        tracks={trails}
        tied={at}
        done={done}
        label={c.scene}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {done ? (
        <div className="vigga-tools">
          {button('first', !!film || !shown)}
          {button('step', !!film || shown >= saved.length)}
          {button('again', !!film)}
        </div>
      ) : (
        <>
          <div className="vigga-tools">
            {(['low', 'through', 'high'] as const).map((k) =>
              button(k, !!film),
            )}
          </div>
          <div className="vigga-tools">
            {button('short', !!film)}
            {button('long', !!film)}
            {button('undo', !last || !!film)}
            {at && button('tie')}
          </div>
        </>
      )}
      <div className="vigga-message">
        {messages.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[done ? 'look' : at ? 'at' : message]}</p>
      </div>
    </section>
  );
}
