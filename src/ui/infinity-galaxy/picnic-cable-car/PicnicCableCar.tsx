import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { useStoryMotion } from '../useStoryMotion';
import { StoryButton } from '../StoryButton';
import { Garden } from './Garden';
import { portraits, dagny } from './art';
import { cableCopy } from './copy';
import {
  car,
  cross,
  finished,
  guests,
  lastArrivals,
  pick,
  risk,
  start,
  suggest,
  visit,
  type Crossing,
  type Passenger,
  type Stage,
} from './journeys';
import './cable.css';
type P = { x: number; y: number };
type Finger = {
  id: number;
  piece: Passenger | 'handle';
  inverse: DOMMatrix;
  p: P;
  origin: P;
  live: P;
  distance: number;
  progress: number;
};
type Film = { trip: Crossing; from: number };
const hints = [
  'start',
  'more',
  'choose',
  'full',
  'unsafe',
  'short',
  'arrived',
  'look',
] as const;
const paths = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  go: 'M2 5h28m-15 0v5l-8 8m8-8 8 8M7 18h16l-2 9H9z',
  back: 'm4 10 8-7v5h5a10 10 0 1 1-8 16m-5-14 8 7v-5',
  keep: 'M3 12l18-6 10 15-21 7zM9 10l10 15m-4-17 10 15M6 17l18-6m-15 13 18-6',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  startTrip: 'M6 4v24m19-23L9 16l16 11z',
  step: 'm4 7 12 9-12 9zm14 0 12 9-12 9z',
};
type Key = keyof typeof paths;
export function PicnicCableCar({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = cableCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    finger = useRef<Finger | null>(null);
  const [book, save] = useState<Crossing[][]>([]),
    [index, select] = useState<Stage>(0),
    [moves, record] = useState<Crossing[]>([]),
    [shown, show] = useState(0),
    [loaded, load] = useState<Passenger[]>([]),
    [warning, warn] = useState<readonly Passenger[]>(),
    [advice, help] = useState<Passenger[] | null>(null),
    [drag, lift] = useState<{ id: Passenger; at: P }>(),
    [progress, slide] = useState(0),
    [film, roll] = useState<Film | null>(null),
    [msg, say] = useState<(typeof hints)[number]>('start');
  const done = book.length === 2,
    stage = done ? index : book.length === 0 ? 0 : 1,
    saved = book[stage] ?? [],
    rows = done ? saved.slice(0, shown) : moves,
    stop = rows.at(-1)?.end ?? start(),
    all = finished(stage, stop),
    aboard = film?.trip.guests ?? loaded,
    rank = lastArrivals(stage, rows),
    hasClue = advice !== null;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done
          ? '[data-cable-picture]'
          : '[data-cable-board="rabbit"],[data-cable-board="kitten"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  function closeFlight(trip: Crossing) {
    if (done) show((s) => s + 1);
    else {
      record((s) => [...s, trip]);
      load([]);
    }
    slide(0);
    roll(null);
    warn(undefined);
    help(null);
    say('choose');
  }
  useEffect(() => {
    if (!film) return;
    const start = performance.now(),
      from = film.from;
    let id = 0,
      t = from;
    const f = film;
    function step(now: number) {
      const elapsed = Math.max(0, (now - start) / 650);
      t = motion ? Math.min(1, Math.max(t, from + elapsed)) : 1;
      slide(t);
      if (t >= 1) {
        if (done) show((s) => s + 1);
        else {
          record((s) => [...s, f.trip]);
          load([]);
        }
        slide(0);
        roll(null);
        warn(undefined);
        help(null);
        say('choose');
      } else id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [film, motion, done]);
  function depart(from = 0) {
    if (done || film) return;
    const pair = risk(stage, stop, loaded),
      trip = cross(stage, stop, loaded);
    if (!trip) {
      warn(pair);
      say('unsafe');
      slide(0);
      return;
    }
    warn(undefined);
    if (motion) {
      slide(from);
      roll({ trip, from });
    } else closeFlight(trip);
  }
  function choose(id: Passenger) {
    if (film || done || all || stop.places[id] !== stop.bank) return;
    const next = pick(stage, stop, loaded, id);
    say(next.length === loaded.length ? 'full' : 'choose');
    load(next);
    warn(undefined);
  }
  function action(k: Key) {
    if (k === 'home') {
      onHome();
      return;
    }
    if (film) return;
    if (k === 'again') {
      save([]);
      record([]);
      load([]);
      warn(undefined);
      help(null);
      select(0);
      show(0);
      slide(0);
      say('start');
      return;
    }
    if (k === 'startTrip') {
      show(0);
      return;
    }
    if (k === 'step') {
      const next = saved[shown];
      if (!next) return;
      if (motion) roll({ trip: next, from: 0 });
      else closeFlight(next);
      return;
    }
    if (done) return;
    if (k === 'back') {
      record(moves.slice(0, -1));
      load([]);
      warn(undefined);
      help(null);
      say('choose');
      return;
    }
    if (k === 'keep') {
      if (!all) return;
      save([...book, moves]);
      record([]);
      load([]);
      help(null);
      if (stage === 0) say('more');
      else {
        select(0);
        show(book[0]?.length ?? 0);
      }
      return;
    }
    depart();
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (film || done || all || finger.current || e.button !== 0) return;
    const svg = e.currentTarget,
      node = (e.target as Element).closest<SVGElement>('[data-cable-grip]'),
      m = svg.getScreenCTM();
    if (!node || !m) return;
    const inverse = m.inverse(),
      p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    let piece = node.dataset.cableGrip as Passenger | 'handle';
    let origin: P = p;
    if (piece !== 'handle') {
      const selectable = [
        ...svg.querySelectorAll<SVGGElement>('[data-cable-guest]'),
      ].filter((el) => el.querySelector('[data-cable-grip]'));
      const near = selectable.reduce<SVGGElement | null>((best, n) => {
        const distance = (g: SVGGElement) =>
          Math.hypot(Number(g.dataset.x) - p.x, Number(g.dataset.y) - p.y);
        return !best || distance(n) < distance(best) ? n : best;
      }, null);
      if (!near) return;
      piece = near.dataset.cableGuest as Passenger;
      origin = { x: Number(near.dataset.x), y: Number(near.dataset.y) };
    }
    finger.current = {
      id: e.pointerId,
      piece,
      inverse,
      p,
      origin,
      live: origin,
      distance: 0,
      progress: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inverse),
      dx = p.x - h.p.x,
      dy = p.y - h.p.y;
    h.distance = Math.max(h.distance, Math.hypot(dx, dy));
    h.live = { x: h.origin.x + dx, y: h.origin.y + dy };
    if (h.distance < 3) return;
    if (h.piece === 'handle') {
      const requested = Math.max(0, Math.min(1, (stop.bank ? -dx : dx) / 198)),
        pair = risk(stage, stop, loaded);
      h.progress = pair ? Math.min(0.13, requested) : requested;
      slide(h.progress);
      if (pair && requested > 0.1) {
        warn(pair);
        say('unsafe');
      }
    } else lift({ id: h.piece, at: h.live });
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    finger.current = null;
    lift(undefined);
    if (h.piece === 'handle') {
      if (h.distance < 5 || h.progress > 0.72 || risk(stage, stop, loaded)) {
        depart(h.progress);
        return;
      }
      slide(0);
      say('short');
      return;
    }
    const cabin = car(stop.bank, 0),
      inCar =
        Math.abs(h.live.x - cabin.x) < (stage ? 65 : 55) &&
        Math.abs(h.live.y - cabin.y) < 58,
      onBank = stop.bank ? h.live.x > 393 : h.live.x < 146;
    if (h.distance < 6 || (loaded.includes(h.piece) ? onBank : inCar))
      choose(h.piece);
    else say('choose');
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (finger.current?.id === e.pointerId) {
      finger.current = null;
      lift(undefined);
      slide(0);
      warn(undefined);
    }
  }
  const button = (k: Key, disabled = false) => (
    <StoryButton
      key={k}
      data-cable-action={k}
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
      className="dagny-cable"
      data-cable-story=""
      data-cable-stage={done ? 2 : stage}
      data-cable-trip={stage}
      data-cable-code={visit(stage, stop)}
      data-cable-count={rows.length}
      data-cable-load={loaded.join(',')}
      data-cable-ready={all}
      data-cable-busy={!!film}
      data-cable-progress={progress}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home')}
      </header>
      {done && (
        <div className="cable-tools">
          {book.map((story, i) => (
            <StoryButton
              key={i}
              data-cable-picture={i}
              disabled={!!film}
              aria-pressed={i === index}
              press={() => {
                select(i === 0 ? 0 : 1);
                show(story.length);
              }}
            >
              <img src={portraits[i ? 'kitten' : 'rabbit']} alt="" />
              {i ? c.secondDay : c.firstDay}
            </StoryButton>
          ))}
        </div>
      )}
      <Garden
        stage={stage}
        stop={stop}
        loaded={aboard}
        progress={progress}
        drag={drag}
        risk={warning}
        arrivals={rank}
        finished={all && !film}
        done={done}
        cue={
          !done && !all && rows.length === 0 && !loaded.length
            ? stage
              ? 'kitten'
              : 'rabbit'
            : undefined
        }
        label={c.scene}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {done ? (
        <div className="cable-tools">
          {button('startTrip', !shown || !!film)}
          {button('step', shown >= saved.length || !!film)}
          {button('again', !!film)}
        </div>
      ) : (
        <>
          {!all && (
            <div className="cable-guests">
              {(guests[stage] ?? []).map((id) => (
                <StoryButton
                  key={id}
                  data-cable-board={id}
                  aria-pressed={loaded.includes(id)}
                  disabled={stop.places[id] !== stop.bank || !!film}
                  press={() => choose(id)}
                >
                  <img src={portraits[id]} alt="" />
                  {c[id]}
                </StoryButton>
              ))}
            </div>
          )}
          <div className="cable-tools">
            {all ? button('keep') : button('go', !!film)}
            {button('back', !rows.length || !!film)}
            {!all && (
              <StoryButton
                data-cable-help=""
                disabled={!!film}
                press={() => help(hasClue ? null : suggest(stage, stop))}
              >
                <img src={dagny} alt="" />
                {locale === 'el-GR'
                  ? 'Δείξε μου'
                  : locale === 'de-DE'
                    ? 'Zeig es mir'
                    : 'Show me'}
              </StoryButton>
            )}
          </div>
        </>
      )}
      {!done && advice && (
        <div className="cable-clue" aria-live="polite">
          <img src={dagny} alt="" />
          {advice.map((id) => (
            <img key={id} src={portraits[id]} alt={c[id]} />
          ))}
          <span aria-hidden="true">{stop.bank ? '←' : '→'}</span>
        </div>
      )}
      <div className="cable-hint">
        {hints.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[done ? 'look' : all ? 'arrived' : msg]}</p>
      </div>
    </section>
  );
}
