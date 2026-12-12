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
import {
  ready,
  shape,
  shoot,
  cups,
  TOP,
  type Setup,
  type Flight,
} from './bounce';
import { Meadow } from './Meadow';
import { flowers } from './art';
import { trampolineCopy } from './copy';
import './garden.css';
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  left: 'M28 16H5m9-9-9 9 9 9',
  right: 'M4 16h23m-9-9 9 9-9 9',
  deep: 'M3 24q13 8 26 0M16 3v18m-6-6 6 6 6-6',
  light: 'M3 24q13 8 26 0M16 21V4m-6 6 6-6 6 6',
  jump: 'M3 26q6-28 18-19l7 9m-9-3 9 3 1-10',
  back: 'm4 10 8-7v5h5a10 10 0 1 1-8 16m-5-14 8 7v-5',
  keep: 'M4 16l8 9L28 7',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  rewind: 'M6 5v22m19-20L9 16l16 9z',
  step: 'm4 7 12 9-12 9zm14 0 12 9-12 9z',
  play: 'M7 5l20 11L7 27Z',
};
const hints = ['start', 'aim', 'miss', 'caught', 'air', 'look'] as const;
type Words = ReturnType<typeof trampolineCopy>;
type Finger = {
  id: number;
  start: Setup;
  live: Setup;
  inv: DOMMatrix;
  p: DOMPoint;
  dist: number;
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
    <StoryButton data-fenja-action={k} disabled={disabled} press={press}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={icons[k]} />
      </svg>
      {c[k]}
    </StoryButton>
  );
}
export function TrampolineGarden({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = trampolineCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    hand = useRef<Finger | null>(null);
  const [book, save] = useState<Flight[]>([]),
    [index, select] = useState<0 | 1>(0),
    [s, set] = useState<Setup>(ready),
    [flight, put] = useState<Flight | null>(null),
    [time, seek] = useState(0),
    [playing, run] = useState(false);
  const ending = book.length === 2,
    stage = ending ? index : book.length === 0 ? 0 : 1,
    landed = !!flight && time >= flight.duration,
    won = flight?.kind === 'flower';
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        ending ? '[data-fenja-picture]' : '[data-fenja-action="deep"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, ending]);
  useEffect(() => {
    if (!playing || !flight) return;
    const start = performance.now();
    let request = 0,
      last = 0;
    function tick(now: number) {
      if (!flight) return;
      last = !motion
        ? flight.duration
        : Math.min(flight.duration, Math.max(last, (now - start) / 1000));
      seek(last);
      if (last >= flight.duration) run(false);
      else request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [flight, playing, motion]);
  function animate(f: Flight) {
    put(f);
    if (!motion || f.duration === 0) {
      seek(f.duration);
      run(false);
    } else {
      seek(0);
      run(true);
    }
  }
  function jump(setting: Setup) {
    if (flight || setting.depth < 4) return;
    set(setting);
    animate(shoot(setting, cups[stage]));
  }
  function resetBoard() {
    run(false);
    put(null);
    seek(0);
    set(ready());
    hand.current = null;
  }
  function keep() {
    if (!flight || !landed || !won || ending) return;
    const saved = [...book, flight];
    save(saved);
    if (saved.length < 2) resetBoard();
    else {
      const first = saved[0];
      if (first) {
        select(0);
        put(first);
        seek(first.duration);
        set(first.setup);
        run(false);
      }
    }
  }
  function picture(i: 0 | 1) {
    const f = book[i];
    if (f) {
      select(i);
      run(false);
      set(f.setup);
      put(f);
      seek(f.duration);
    }
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (e.button !== 0 || hand.current || flight) return;
    const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!m) return;
    const inv = m.inverse();
    hand.current = {
      id: e.pointerId,
      start: s,
      live: s,
      inv,
      p: new DOMPoint(e.clientX, e.clientY).matrixTransform(inv),
      dist: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inv),
      dx = p.x - h.p.x,
      dy = p.y - h.p.y;
    h.dist = Math.max(h.dist, Math.hypot(dx, dy));
    h.live = shape(h.start.x + dx, h.start.depth + dy);
    set(h.live);
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    if (h.dist < 6) {
      set(shape(h.start.x, h.start.depth + 16));
    } else if (h.live.depth >= 4) jump(h.live);
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      set(h.start);
    }
  }
  const hint = ending
    ? 'look'
    : flight
      ? landed
        ? won
          ? 'caught'
          : 'miss'
        : 'air'
      : s.depth
        ? 'aim'
        : 'start';
  return (
    <section
      className="fenja-garden"
      ref={root}
      data-fenja-story=""
      data-fenja-stage={ending ? 2 : stage}
      data-fenja-cup={stage}
      data-fenja-x={s.x}
      data-fenja-depth={s.depth}
      data-fenja-state={flight ? (landed ? flight.kind : 'flying') : 'ready'}
      data-fenja-time={time}
      data-fenja-duration={flight?.duration ?? 0}
      data-fenja-vx={flight?.vx ?? 0}
      data-fenja-vy={flight?.vy ?? 0}
      data-fenja-takeoff={flight?.takeoff ?? s.x}
      data-fenja-height={TOP}
    >
      <header>
        <h2>{ending ? c.ending : c.title}</h2>
        <Control k="home" c={c} press={onHome} />
      </header>
      {ending && (
        <div className="fenja-album">
          {book.map((_, n) => (
            <StoryButton
              key={n}
              data-fenja-picture={n}
              aria-pressed={index === n}
              press={() => picture(n === 0 ? 0 : 1)}
            >
              <img alt="" src={flowers[n === 0 ? 0 : 1]} />
              {n ? c.pink : c.gold}
            </StoryButton>
          ))}
        </div>
      )}
      <Meadow
        stage={stage}
        setting={s}
        flight={flight}
        time={time}
        label={c.scene}
        grip={c.frog}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      <div className="fenja-tools">
        {ending && flight ? (
          <>
            <Control
              k="rewind"
              c={c}
              press={() => {
                run(false);
                seek(0);
              }}
            />
            <Control
              k="step"
              c={c}
              press={() => {
                run(false);
                seek(Math.min(flight.duration, time + flight.duration / 5));
              }}
            />
            <Control k="play" c={c} press={() => animate(flight)} />
            <Control
              k="again"
              c={c}
              press={() => {
                save([]);
                select(0);
                resetBoard();
              }}
            />
          </>
        ) : flight ? (
          <>
            {landed && won ? (
              <Control k="keep" c={c} press={keep} />
            ) : (
              <Control k="back" c={c} press={resetBoard} />
            )}
          </>
        ) : (
          <>
            <Control
              k="left"
              c={c}
              press={() => set(shape(s.x - 10, s.depth))}
            />
            <Control
              k="right"
              c={c}
              press={() => set(shape(s.x + 10, s.depth))}
            />
            <Control
              k="deep"
              c={c}
              press={() => set(shape(s.x, s.depth + 16))}
            />
            <Control
              k="light"
              c={c}
              press={() => set(shape(s.x, s.depth - 9))}
            />
            <Control
              k="jump"
              c={c}
              disabled={s.depth < 4}
              press={() => jump(s)}
            />
          </>
        )}
      </div>
      <div className="fenja-hint">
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
