import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { skaterCopy } from './copy';
import { Rink, type Gliding } from './Rink';
import { skaters } from './art';
import {
  cell,
  clue,
  colours,
  directions,
  glide,
  home,
  locate,
  ponds,
  towards,
  type Who,
  type Direction,
  type Colour,
  type Track,
} from './skate';
import './ice.css';
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  left: 'M28 16H5m9-9-9 9 9 9',
  right: 'M4 16h23m-9-9 9 9-9 9',
  up: 'M16 28V4m-9 10 9-10 9 10',
  down: 'M16 4v24m-9-10 9 10 9-10',
  undo: 'm4 10 8-7v5h5a10 10 0 1 1-8 16m-5-14 8 7v-5',
  hint: 'M8 12a8 8 0 1 1 15 4l-3 5H12l-3-5Zm4 15h8',
  keep: 'M4 16l8 9L28 7',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  first: 'M6 4v24m19-23L9 16l16 11z',
  next: 'm4 7 12 9-12 9zm14 0 12 9-12 9z',
};
const hints = ['start', 'slide', 'bump', 'lit', 'look'] as const;
type Words = ReturnType<typeof skaterCopy>;
type Finger = {
  id: number;
  who: Who;
  inv: DOMMatrix;
  p: DOMPoint;
  dist: number;
  track: Track | null;
  f: number;
};
function Control({
  k,
  c,
  press,
  disabled = false,
}: {
  k: keyof typeof icons;
  c: Words;
  press: () => void;
  disabled?: boolean;
}) {
  return (
    <StoryButton
      data-hilde-action={k}
      aria-label={c[k]}
      disabled={disabled}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={icons[k]} />
      </svg>
      {!directions.some((d) => d === k) && c[k]}
    </StoryButton>
  );
}
export function IceSkatingFriends({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = skaterCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    finger = useRef<Finger | null>(null);
  const [book, save] = useState<Track[][]>([]),
    [index, select] = useState<Who>(0),
    [trace, record] = useState<Track[]>([]),
    [shown, show] = useState(0),
    [who, choose] = useState<Who>(1),
    [colour, dye] = useState<Colour>('peach'),
    [touched, touch] = useState(false),
    [marked, mark] = useState(true),
    [bumped, bump] = useState(false),
    [held, hold] = useState<Gliding | null>(null),
    [coast, setCoast] = useState<Gliding | null>(null),
    [fraction, advance] = useState(0);
  const done = book.length === 2,
    stage = done ? index : book.length === 0 ? 0 : 1,
    p = ponds[stage],
    saved = book[stage] ?? [],
    rows = done ? saved.slice(0, shown) : trace,
    pos = locate(p, rows),
    lit = home(p, pos),
    tip = marked && !done ? clue(p, pos) : null,
    sliding = held ?? (coast ? { track: coast.track, fraction } : null),
    busy = !!coast;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-hilde-picture]' : '[data-hilde-choose]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  useEffect(() => {
    if (!coast) return;
    const start = performance.now(),
      duration = 155 + coast.track.length * 75;
    let last = coast.fraction,
      handle = 0;
    function tick(now: number) {
      if (!coast) return;
      const u = Math.max(0, Math.min(1, (now - start) / duration));
      last = motion
        ? Math.max(
            last,
            coast.fraction + (1 - coast.fraction) * (1 - (1 - u) ** 2),
          )
        : 1;
      advance(last);
      if (last >= 1) {
        record((t) => [...t, coast.track]);
        setCoast(null);
      } else handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [coast, motion]);
  function start(t: Track, f = 0) {
    if (done || busy) return;
    choose(t.who);
    touch(true);
    bump(!t.length);
    mark(false);
    if (!t.length) return;
    if (!motion || f >= 0.999) {
      record([...trace, t]);
    } else {
      advance(f);
      setCoast({ track: t, fraction: f });
    }
  }
  function push(d: Direction) {
    if (finger.current) return;
    start(glide(p, pos, who, d, colour));
  }
  function undo() {
    if (busy) return;
    hold(null);
    finger.current = null;
    record(trace.slice(0, -1));
    bump(false);
    mark(false);
  }
  function keep() {
    if (busy || !lit || done) return;
    const all = [...book, trace];
    save(all);
    if (book.length === 0) {
      record([]);
      choose(0);
      mark(true);
      touch(false);
      dye('mint');
    } else {
      select(0);
      show(all[0]?.length ?? 0);
    }
    bump(false);
  }
  function reset() {
    save([]);
    record([]);
    select(0);
    show(0);
    choose(1);
    touch(false);
    mark(true);
    bump(false);
    dye('peach');
    hold(null);
    setCoast(null);
    finger.current = null;
  }
  function down(i: Who) {
    return (e: PointerEvent<SVGGElement>) => {
      if (done || busy || e.button !== 0 || finger.current) return;
      const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
      if (!m) return;
      const inv = m.inverse();
      finger.current = {
        id: e.pointerId,
        who: i,
        inv,
        p: new DOMPoint(e.clientX, e.clientY).matrixTransform(inv),
        dist: 0,
        track: null,
        f: 0,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = finger.current;
    if (!h || h.id !== e.pointerId) return;
    const a = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inv),
      dx = a.x - h.p.x,
      dy = a.y - h.p.y;
    h.dist = Math.max(h.dist, Math.hypot(dx, dy));
    if (h.dist < 9) return;
    const t = glide(p, pos, h.who, towards(dx, dy), colour),
      a0 = cell(t.from),
      a1 = cell(t.to),
      len = Math.hypot(a1.x - a0.x, a1.y - a0.y);
    h.track = t;
    h.f = len
      ? Math.min(
          1,
          Math.max(0, (dx * (a1.x - a0.x) + dy * (a1.y - a0.y)) / (len * len)),
        )
      : 0;
    hold({ track: t, fraction: h.f });
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    finger.current = null;
    hold(null);
    if (h.track && h.dist >= 9) start(h.track, h.f);
    else {
      choose(h.who);
      touch(true);
      mark(false);
      bump(false);
    }
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    if (finger.current?.id === e.pointerId) {
      finger.current = null;
      hold(null);
    }
  }
  const hint = done
    ? 'look'
    : lit
      ? 'lit'
      : bumped
        ? 'bump'
        : trace.length
          ? 'slide'
          : 'start';
  return (
    <section
      className="hilde-rink"
      ref={root}
      data-hilde-story=""
      data-hilde-stage={done ? 2 : stage}
      data-hilde-village={stage}
      data-hilde-at={pos.join(',')}
      data-hilde-selected={who}
      data-hilde-record={rows
        .map((t) => t.who + t.dir + '-' + t.to + '-' + t.colour)
        .join(',')}
      data-hilde-ready={lit}
      data-hilde-busy={busy}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        <Control k="home" c={c} press={onHome} />
      </header>
      {done && (
        <div className="hilde-tools">
          {book.map((story, i) => (
            <StoryButton
              key={i}
              data-hilde-picture={i}
              aria-pressed={i === index}
              press={() => {
                select(i === 0 ? 0 : 1);
                show(story.length);
              }}
            >
              <img src={skaters[i === 0 ? 0 : 1]} alt="" />
              {i ? c.pine : c.bay}
            </StoryButton>
          ))}
        </div>
      )}
      <Rink
        pond={p}
        positions={pos}
        trail={rows}
        choice={who}
        sliding={sliding}
        hint={tip}
        touched={touched}
        finished={done}
        names={[c.hilde, c.poppy]}
        label={c.scene}
        down={down}
        move={move}
        up={up}
        cancel={cancel}
      />
      {done ? (
        <div className="hilde-tools">
          <Control k="first" c={c} press={() => show(0)} />
          <Control
            k="next"
            c={c}
            press={() => show(Math.min(saved.length, shown + 1))}
            disabled={shown >= saved.length}
          />
          <Control k="again" c={c} press={reset} />
        </div>
      ) : (
        <>
          <div className="hilde-tools">
            {([0, 1] as const).map((i) => (
              <StoryButton
                key={i}
                data-hilde-choose={i}
                disabled={busy}
                aria-label={i ? c.poppy : c.hilde}
                aria-pressed={who === i}
                press={() => {
                  choose(i);
                  touch(true);
                  bump(false);
                  mark(false);
                }}
              >
                <img alt="" src={skaters[i]} />
              </StoryButton>
            ))}
            {directions.map((d) => (
              <Control
                key={d}
                k={d}
                c={c}
                disabled={busy}
                press={() => push(d)}
              />
            ))}
          </div>
          <div className="hilde-tools">
            {(Object.keys(colours) as Colour[]).map((k) => (
              <StoryButton
                data-hilde-colour={k}
                aria-label={c[k]}
                aria-pressed={colour === k}
                key={k}
                press={() => dye(k)}
              >
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <path
                    d="M2 23q9-22 16-10t12-6M2 28q9-22 16-10t12-6"
                    fill="none"
                    stroke={colours[k]}
                    strokeWidth="3"
                  />
                </svg>
              </StoryButton>
            ))}
            <Control
              k="hint"
              c={c}
              disabled={busy}
              press={() => {
                mark(true);
                const t = clue(p, pos);
                if (t) choose(t.who);
              }}
            />
            <Control
              k="undo"
              c={c}
              press={undo}
              disabled={busy || !trace.length}
            />
            {lit && <Control k="keep" c={c} press={keep} />}
          </div>
        </>
      )}
      <div className="hilde-hint">
        {hints.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[hint]}</p>
      </div>
    </section>
  );
}
