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
import { wheels, washer, nut } from './art';
import { Workbench, ellipseX } from './Workbench';
import {
  clip,
  clearance,
  fit,
  hub,
  make,
  nutHub,
  pose,
  position,
  rotate,
  testSpin,
  turnAtFinger,
  thread,
  tray,
  type Stage,
  type Stock,
  type Trial,
  type Washer,
} from './axle';
import { wheelBenchCopy } from './copy';
import './workshop.css';
type Point = { x: number; y: number };
type Hold = {
  id: number;
  piece: string;
  matrix: DOMMatrix;
  start: Point;
  live: Point;
  offset: Point;
  distance: number;
  angle: number;
  swept: number;
  current: Stock;
  original: Stock;
};
type Memo = { work: Stock; trial: Trial };
type Msg =
  | 'start'
  | 'next'
  | 'mounted'
  | 'other'
  | 'loose'
  | 'rattle'
  | 'free'
  | 'tight'
  | 'closer'
  | 'look';
export function ToyWheelWorkshop({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = wheelBenchCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    finger = useRef<Hold | null>(null);
  const [history, remember] = useState<Stock[]>([make(0)]),
    [album, file] = useState<Memo[]>([]),
    [index, select] = useState<Stage>(0),
    [hand, show] = useState<Hold | null>(null),
    [film, run] = useState<Trial | null>(null),
    [progress, tick] = useState(0),
    [last, record] = useState<Trial | null>(null),
    [rest, settle] = useState(0),
    [message, say] = useState<Msg>('start');
  const done = album.length === 2,
    work = (done ? album[index]?.work : history.at(-1)) ?? make(0),
    live = hand?.piece === 'nut' ? hand.current : work,
    showing = film
      ? pose(film, progress)
      : { angle: rest, travel: 0, dropped: 0 };
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-rakel-picture]' : '[data-rakel-action="fit"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, album.length]);
  useEffect(() => {
    if (!film) return;
    const start = performance.now();
    let handle = 0,
      maxSeen = 0;
    function step(now: number) {
      if (!film) return;
      maxSeen = motion ? Math.max(maxSeen, clip((now - start) / 650, 0, 1)) : 1;
      tick(maxSeen);
      if (maxSeen < 1) {
        handle = requestAnimationFrame(step);
        return;
      }
      settle(pose(film, 1).angle);
      if (!done) {
        record(film);
        say(film.response);
        if (film.response === 'loose')
          remember((h) => {
            const current = h.at(-1);
            return current
              ? [...h, { ...current, mounted: false, turns: 0 }]
              : h;
          });
      }
      run(null);
    }
    handle = requestAnimationFrame(step);
    return () => cancelAnimationFrame(handle);
  }, [film, motion, done]);
  function change(next: Stock, msg: Msg) {
    if (next !== work) {
      remember((h) => [...h, next]);
      record(null);
    }
    say(msg);
  }
  function turn(v: number) {
    const next = rotate(work, v);
    change(next, next === work ? 'other' : 'closer');
  }
  function spin(power: number) {
    if (!live.mounted || film) return;
    const trial = testSpin(live, rest, power);
    tick(0);
    run(trial);
  }
  function give() {
    if (!last || last.response !== 'free' || film) return;
    file((a) => [...a, { work, trial: last }]);
    record(null);
    if (work.stage === 0) {
      remember([make(1)]);
      settle(0);
      say('next');
    } else {
      select(1);
      say('look');
    }
  }
  function replay() {
    file([]);
    select(0);
    remember([make(0)]);
    settle(0);
    record(null);
    show(null);
    say('start');
  }
  function undo() {
    if (history.length < 2) return;
    const next = history.at(-2);
    remember((h) => h.slice(0, -1));
    record(null);
    say(next?.mounted ? 'closer' : 'start');
  }
  function setWasher(v: Washer) {
    if (!work.mounted)
      change({ ...work, washer: v }, work.stage ? 'next' : 'start');
  }
  function bearing(p: Point, h: Point, scale: number) {
    return Math.atan2(p.y - h.y, (p.x - h.x) / scale);
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (film || !e.isPrimary || e.button !== 0 || finger.current) return;
    let piece = (e.target as Element).closest<SVGElement>('[data-rakel-grip]')
      ?.dataset.rakelGrip;
    const m = e.currentTarget.getScreenCTM()?.inverse();
    if (work.mounted) {
      const screen = new DOMPoint(e.clientX, e.clientY);
      const painted = (selector: string) => {
        const shape =
            e.currentTarget.querySelector<SVGGeometryElement>(selector),
          matrix = shape?.getScreenCTM();
        return !!(
          shape &&
          matrix &&
          shape.isPointInFill(screen.matrixTransform(matrix.inverse()))
        );
      };
      if (
        !done &&
        (painted('[data-rakel-wing-mark]') ||
          painted('[data-rakel-paint="nut"]'))
      )
        piece = 'nut';
      else if (painted('[data-rakel-paint="wheel"]')) piece = 'spin';
    }
    if (!m || !piece || (done && piece !== 'spin')) return;
    const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(m),
      center = piece === 'nut' ? nutHub(work) : work.mounted ? hub(work) : tray,
      offset =
        piece === 'wheel'
          ? { x: tray.x - start.x, y: tray.y - start.y }
          : { x: 0, y: 0 };
    const h: Hold = {
      id: e.pointerId,
      piece,
      matrix: m,
      start,
      offset,
      live: { x: start.x + offset.x, y: start.y + offset.y },
      distance: 0,
      angle: bearing(start, center, ellipseX),
      swept: 0,
      current: work,
      original: work,
    };
    finger.current = h;
    show({ ...h });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function project(e: PointerEvent<SVGSVGElement>, h: Hold) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.matrix);
    h.live = { x: p.x + h.offset.x, y: p.y + h.offset.y };
    h.distance = Math.max(
      h.distance,
      Math.hypot(p.x - h.start.x, p.y - h.start.y),
    );
    if (h.piece === 'wheel') return;
    if (h.piece === 'nut') {
      h.swept = turnAtFinger(h.original, h.swept, h.start, p, ellipseX);
      h.current = rotate(h.original, h.swept);
      return;
    }
    const centre = hub(h.current);
    const a = bearing(p, centre, ellipseX),
      delta = Math.atan2(Math.sin(a - h.angle), Math.cos(a - h.angle));
    if (Math.hypot(p.x - centre.x, p.y - centre.y) > 7) h.swept += delta;
    h.angle = a;
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    show({ ...h });
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (finger.current?.id === e.pointerId) {
      finger.current = null;
      show(null);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    finger.current = null;
    show(null);
    const tap = h.distance < 6;
    if (h.piece === 'wheel') {
      if (
        tap ||
        Math.hypot(
          h.live.x - (157 + thread(work.stage).length * 2.65),
          h.live.y - hub(work).y,
        ) < 57 ||
        Math.hypot(h.live.x - hub(work).x, h.live.y - hub(work).y) < 56
      )
        change(fit(work), 'mounted');
      else say('start');
    } else if (h.piece === 'nut') {
      if (tap) turn(thread(work.stage).sign * 0.5);
      else change(h.current, h.current === work ? 'other' : 'closer');
    } else if (h.piece === 'spin')
      spin(
        tap
          ? 1
          : Math.abs(h.swept) > 0.12
            ? clip(h.swept * 1.35, -2.5, 2.5)
            : 1,
      );
  }
  const button = (
    key: 'home' | 'fit' | 'cw' | 'ccw' | 'spin' | 'give' | 'undo' | 'again',
    action: () => void,
    img?: string,
    disabled = false,
  ) => (
    <StoryButton
      key={key}
      data-rakel-action={key}
      press={action}
      disabled={disabled}
    >
      {img && <img src={img} alt="" />}
      {(key === 'cw' || key === 'ccw') && (
        <span aria-hidden="true">{key === 'cw' ? '↻' : '↺'}</span>
      )}
      {c[key]}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="rakel-wheel"
      data-rakel-story=""
      data-rakel-stage={done ? 2 : work.stage}
      data-rakel-board={work.stage}
      data-rakel-mounted={work.mounted}
      data-rakel-washer={work.washer}
      data-rakel-turns={live.turns}
      data-rakel-gap={clearance(live)}
      data-rakel-position={position(live)}
      data-rakel-response={last?.response ?? ''}
      data-rakel-busy={!!film}
      data-rakel-angle={showing.angle}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home', onHome)}
      </header>
      {done && (
        <div className="wheelbench-tools">
          {album.map((m, i) => (
            <StoryButton
              key={i}
              data-rakel-picture={i}
              aria-pressed={i === index}
              disabled={!!film}
              press={() => {
                select(m.work.stage);
                settle(pose(m.trial, 1).angle);
              }}
            >
              <img src={wheels[i === 0 ? 0 : 1]} alt="" />
              {i ? c.mill : c.cart}
            </StoryButton>
          ))}
        </div>
      )}
      <Workbench
        work={live}
        wheelAngle={showing.angle}
        travel={showing.travel}
        dropped={showing.dropped}
        hand={hand?.piece === 'wheel' ? hand.live : undefined}
        done={done}
        label={c.scene}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {!done && !work.mounted && (
        <div className="wheelbench-tools">
          {(['thin', 'thick'] as const).map((v) => (
            <StoryButton
              key={v}
              data-rakel-choice={v}
              aria-pressed={work.washer === v}
              press={() => setWasher(v)}
            >
              <img src={washer} alt="" />
              {c[v]}
            </StoryButton>
          ))}
        </div>
      )}
      <div className="wheelbench-tools">
        {done ? (
          <>
            {button('spin', () => spin(1), wheels[work.stage], !!film)}
            {button('again', replay, undefined, !!film)}
          </>
        ) : (
          <>
            {!work.mounted ? (
              button(
                'fit',
                () => change(fit(work), 'mounted'),
                wheels[work.stage],
              )
            ) : (
              <>
                {button('ccw', () => turn(-0.5), nut, !!film)}
                {button('cw', () => turn(0.5), nut, !!film)}
                {button('spin', () => spin(1), wheels[work.stage], !!film)}
              </>
            )}
            {last?.response === 'free' &&
              button('give', give, undefined, !!film)}
            {button('undo', undo, undefined, !!film || history.length < 2)}
          </>
        )}
      </div>
      <p aria-live="polite">{c[message]}</p>
    </section>
  );
}
