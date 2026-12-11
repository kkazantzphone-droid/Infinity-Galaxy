import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { cubesCopy } from './copy';
import { Board, FaceIcon, Guest, Guide, Receipts } from './Printing';
import {
  blank,
  current,
  directions,
  initial,
  inside,
  atGoal,
  matches,
  roll,
  undo,
  strides,
  swipe,
  tumble,
  type Goal,
  type Page,
  type Direction,
  type Point,
} from './rolling';
import studio from './studio.webp';
import album from './album.webp';
import './picture-cubes.css';
const fresh = () => ({ boat: blank('boat'), leaf: blank('leaf') });
const goals: Goal[] = ['boat', 'leaf'];
const arrows = { east: '↘', south: '↙', west: '↖', north: '↗' };
type Note =
  | 'start'
  | 'rolled'
  | 'match'
  | 'wrong'
  | 'edge'
  | 'short'
  | 'other'
  | 'ready'
  | 'show'
  | 'look'
  | 'empty';
const feedback = (page: Page): Note =>
  matches(page)
    ? 'match'
    : atGoal(page)
      ? 'wrong'
      : page.stamps.length
        ? 'rolled'
        : 'start';
function Btn({
  id,
  label,
  icon,
  press,
  disabled = false,
  selected,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  press: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <StoryButton
      data-cube-action={id}
      aria-pressed={selected}
      press={press}
      disabled={disabled}
    >
      <i aria-hidden="true">{icon}</i>
      <span>{label}</span>
    </StoryButton>
  );
}
type Move = { d: Direction; t: number };
type Hold = {
  id: number;
  start: Point;
  grip: boolean;
  destination: string | null;
  before: boolean;
  cue: boolean;
  move: Move | null;
};
export function PictureCubes({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = cubesCopy(locale),
    motion = useStoryMotion(),
    [pages, change] = useState(fresh),
    [goal, select] = useState<Goal>('boat'),
    [kept, store] = useState<Goal[]>([]),
    [finished, open] = useState(false),
    [lift, peek] = useState(false),
    [notice, say] = useState<Note>('start'),
    [cue, guide] = useState(true),
    [move, paint] = useState<Move | null>(null),
    [film, play] = useState<{ goal: Goal; at: number; run: number } | null>(
      null,
    );
  const ref = useRef(pages),
    root = useRef<HTMLElement>(null),
    field = useRef<SVGSVGElement>(null),
    title = useRef<HTMLHeadingElement>(null),
    hand = useRef<Hold | null>(null),
    auto = useRef<{ d: Direction; id: number } | null>(null),
    last = useRef(''),
    serial = useRef(0),
    recovery = useRef<string | null>(null);
  const page = pages[goal],
    phase = finished ? 'album' : kept.length === 2 ? 'ready' : 'work',
    playing = film?.goal,
    run = film?.run;
  useLayoutEffect(() => {
    const key = phase + ':' + goal;
    if (last.current === key && !recovery.current) return;
    const first = !last.current;
    last.current = key;
    const focus =
      recovery.current ??
      (phase === 'ready' ? 'album' : goal === 'boat' ? 'east' : 'south');
    recovery.current = null;
    if (first || phase === 'album')
      title.current?.focus({ preventScroll: true });
    else
      root.current
        ?.querySelector<HTMLButtonElement>('[data-cube-action="' + focus + '"]')
        ?.focus({ preventScroll: true });
  }, [phase, goal, page.stamps.length]);
  useEffect(
    () => () => {
      if (auto.current) cancelAnimationFrame(auto.current.id);
    },
    [],
  );
  useEffect(() => {
    if (!motion || !playing) return;
    let handle = 0,
      start: number | null = null;
    const length = pages[playing].stamps.length;
    const tick = (now: number) => {
      start ??= now;
      const at = Math.min(length, (now - start) / 650);
      play((f) =>
        !f || f.goal !== playing ? f : at === length ? null : { ...f, at },
      );
      if (at < length) handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [motion, playing, run, pages]);
  function write(next: Page) {
    ref.current = { ...ref.current, [next.goal]: next };
    change(ref.current);
  }
  function stop() {
    if (auto.current) cancelAnimationFrame(auto.current.id);
    auto.current = null;
    paint(null);
  }
  function commit(d: Direction) {
    const next = roll(ref.current[goal], d);
    write(next);
    guide(false);
    peek(false);
    say(feedback(next));
  }
  function settle() {
    const a = auto.current;
    if (a) {
      stop();
      commit(a.d);
    }
  }
  function start(d: Direction, from = 0) {
    settle();
    const p = ref.current[goal];
    if (!inside(current(p), d)) {
      say('edge');
      paint(null);
      return;
    }
    guide(false);
    peek(false);
    if (!motion || from > 0.985) {
      commit(d);
      paint(null);
      return;
    }
    let began: number | null = null;
    const duration = 210 * (1 - from);
    paint({ d, t: from });
    const tick = (now: number) => {
      began ??= now;
      const u = Math.max(0, Math.min(1, (now - began) / duration)),
        t = from + (1 - from) * (u * u * (3 - 2 * u));
      if (u === 1) {
        auto.current = null;
        paint(null);
        commit(d);
      } else {
        paint({ d, t });
        auto.current = { d, id: requestAnimationFrame(tick) };
      }
    };
    auto.current = { d, id: requestAnimationFrame(tick) };
  }
  function revert() {
    settle();
    hand.current = null;
    paint(null);
    const next = undo(ref.current[goal]);
    write(next);
    peek(false);
    say(feedback(next));
    if (
      next.stamps.length === 0 &&
      document.activeElement?.getAttribute('data-cube-action') === 'undo'
    )
      recovery.current = goal === 'boat' ? 'east' : 'south';
  }
  function pick(k: Goal) {
    settle();
    if (kept.includes(k)) return;
    select(k);
    peek(false);
    guide(!ref.current[k].stamps.length);
    say(feedback(ref.current[k]));
  }
  function inspect() {
    settle();
    if (!ref.current[goal].stamps.length) {
      start(goal === 'boat' ? 'east' : 'south');
      return;
    }
    peek(!lift);
    say(lift ? feedback(ref.current[goal]) : 'look');
  }
  function keep() {
    settle();
    if (!matches(ref.current[goal])) {
      say(atGoal(ref.current[goal]) ? 'wrong' : 'empty');
      return;
    }
    const ks = [...kept, goal];
    store(ks);
    peek(false);
    if (ks.length === 2) say('ready');
    else {
      const k = goal === 'boat' ? 'leaf' : 'boat';
      select(k);
      guide(!ref.current[k].stamps.length);
      say('other');
    }
  }
  function watch(k: Goal) {
    const n = pages[k].stamps.length;
    play((f) =>
      !motion && f?.goal === k
        ? f.at + 1 >= n
          ? null
          : { ...f, at: f.at + 1 }
        : { goal: k, at: 0, run: ++serial.current },
    );
  }
  function reset() {
    stop();
    hand.current = null;
    ref.current = fresh();
    change(ref.current);
    select('boat');
    store([]);
    open(false);
    play(null);
    guide(true);
    peek(false);
    say('start');
  }
  function xy(e: PointerEvent<SVGSVGElement>): Point | null {
    const m = field.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (phase !== 'work' || !e.isPrimary || e.button !== 0 || hand.current)
      return;
    const target = e.target instanceof Element ? e.target : null,
      grip = !!target?.closest('[data-cube-puppet]'),
      destination =
        target?.closest('[data-cube-cell]')?.getAttribute('data-cube-cell') ??
        null;
    if (!grip && !destination) return;
    const point = xy(e);
    if (!point) return;
    settle();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      start: point,
      grip,
      destination,
      before: lift,
      cue,
      move: null,
    };
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current,
      pt = xy(e);
    if (!h || !pt || h.id !== e.pointerId || !h.grip) return;
    const dx = pt[0] - h.start[0],
      dy = pt[1] - h.start[1];
    if (Math.hypot(dx, dy) < 3 && !h.move) return;
    const a = swipe(dx, dy);
    h.move = { d: a.direction, t: a.progress };
    guide(false);
    peek(false);
    paint({
      d: a.direction,
      t: inside(current(ref.current[goal]), a.direction)
        ? a.progress
        : Math.min(0.1, a.progress),
    });
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current,
      pt = xy(e);
    if (!h || !pt || h.id !== e.pointerId) return;
    drag(e);
    hand.current = null;
    paint(null);
    if (h.grip && h.move) {
      if (h.move.t >= 0.55) start(h.move.d, h.move.t);
      else {
        peek(h.before);
        say('short');
      }
      return;
    }
    if (Math.hypot(pt[0] - h.start[0], pt[1] - h.start[1]) > 9) return;
    if (h.grip) {
      inspect();
      return;
    }
    const p = current(ref.current[goal]);
    const d = directions.find(
      (k) =>
        [p.centre[0] + strides[k][0], p.centre[1] + strides[k][1]].join(',') ===
        h.destination,
    );
    if (d) start(d);
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      paint(null);
      peek(h.before);
      guide(h.cue);
    }
  }
  return (
    <section
      className="picture-cubes"
      ref={root}
      data-cube-root=""
      data-phase={phase}
      data-active={goal}
      data-order={kept.join(',')}
      data-count={page.stamps.length}
      data-down={page.stamps.at(-1)?.face ?? 'star'}
      data-progress={move?.t ?? 0}
      data-status={notice}
      data-lift={lift}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (phase === 'work') {
          const k = (
            {
              ArrowRight: 'east',
              ArrowLeft: 'west',
              ArrowUp: 'north',
              ArrowDown: 'south',
            } as Record<string, Direction>
          )[e.key];
          if (k) {
            e.preventDefault();
            start(k);
          }
        }
      }}
    >
      <header>
        <h2 ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        <Btn id="home" label={c.home} press={onHome} icon="🗺" />
      </header>
      <svg
        ref={field}
        data-cube-field=""
        viewBox="0 0 600 400"
        aria-label={c.title}
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <image
          href={finished ? album : studio}
          data-cube-art=""
          width="600"
          height="400"
        />
        {finished ? (
          kept.map((k, i) => {
            const pg = pages[k],
              n = pg.stamps.length,
              time = film?.goal === k ? film.at : n,
              shown = Math.floor(time),
              prior = pg.stamps[shown - 1]?.pose ?? initial,
              next = pg.stamps[shown],
              p = next ? tumble(prior, next.direction, time - shown) : null;
            return (
              <g
                key={k}
                data-cube-mount={k}
                transform={
                  'translate(' +
                  (i === 0 ? 194 : 427) +
                  ' 230) scale(.56) translate(-323 -226)'
                }
              >
                <Board page={pg} count={shown} pose={p} final trail />
                <foreignObject x="140" y="106" width="365" height="241">
                  <StoryButton
                    className="cube-clear"
                    aria-label={c.watch + ' · ' + c[k]}
                    press={() => watch(k)}
                  />
                </foreignObject>
              </g>
            );
          })
        ) : (
          <Board
            page={page}
            count={page.stamps.length}
            pose={move ? tumble(current(page), move.d, move.t) : current(page)}
            lift={lift ? 1.32 : 0}
          >
            {cue && phase === 'work' && <Guide goal={goal} />}
          </Board>
        )}
      </svg>
      <p className="cube-note" aria-live="polite">
        {c[notice]}
      </p>
      {phase === 'work' && (
        <>
          <div className="cube-guests">
            {goals.map((k) => (
              <Btn
                key={k}
                id={k}
                label={c[k]}
                selected={goal === k}
                disabled={kept.includes(k)}
                press={() => pick(k)}
                icon={
                  <>
                    <Guest goal={k} />
                    <FaceIcon face={k} />
                  </>
                }
              />
            ))}
          </div>
          <div className="cube-directions">
            {(['west', 'north', 'south', 'east'] as const).map((d) => (
              <Btn
                key={d}
                id={d}
                label={c[d]}
                press={() => start(d)}
                icon={arrows[d]}
              />
            ))}
          </div>
          <div className="cube-tools">
            <Btn
              id="undo"
              label={c.undo}
              press={revert}
              disabled={!page.stamps.length}
              icon="↶"
            />
            <Btn
              id="peek"
              label={lift ? c.lower : c.peek}
              press={inspect}
              disabled={!page.stamps.length}
              icon="↥"
            />
            <Btn id="keep" label={c.keep} press={keep} icon="✓" />
          </div>
        </>
      )}
      {phase === 'ready' && (
        <div className="cube-tools">
          <Btn
            id="album"
            label={c.album}
            press={() => {
              open(true);
              say('show');
            }}
            icon="▤"
          />
        </div>
      )}
      {finished && (
        <>
          <div className="cube-guests">
            {kept.map((k) => (
              <Btn
                id={'watch-' + k}
                key={k}
                label={c.watch + ' · ' + c[k]}
                icon={<FaceIcon face={k} />}
                press={() => watch(k)}
              />
            ))}
          </div>
          <div className="cube-tools">
            <Btn id="replay" label={c.replay} icon="↻" press={reset} />
          </div>
        </>
      )}
      {phase === 'work' && <Receipts page={page} count={page.stamps.length} />}
      {finished &&
        kept.map((k) => (
          <Receipts
            key={k}
            guest
            page={pages[k]}
            count={
              film?.goal === k ? Math.floor(film.at) : pages[k].stamps.length
            }
          />
        ))}
    </section>
  );
}
