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
  base,
  clamp,
  degrees,
  dist,
  endOf,
  fresh,
  high,
  inks,
  join,
  low,
  phase,
  pinch,
  prefix,
  reachable,
  release,
  rootAt,
  rotate,
  sides,
  toys,
  turnBetween,
  unwind,
  type Build,
  type Point,
  type Side,
  type Toy,
} from './shapes';
import { Badge, Bench, Puppet } from './ToyArt';
import { balloonCopy } from './copy';
import studio from './studio.webp';
import theatre from './theatre.webp';
import './balloon-animals.css';
type Note =
  | 'first'
  | 'second'
  | 'short'
  | 'bend'
  | 'near'
  | 'one'
  | 'twist'
  | 'turning'
  | 'loose'
  | 'locked'
  | 'other'
  | 'both'
  | 'ending';
type Drag = {
  id: number;
  part: 'pinch' | 'turn' | Side;
  before: Build;
  start: Point;
  previous: number;
  offset: Point;
  moved: boolean;
};
const goals: Record<Toy, Point> = {
  rabbit: { x: 242, y: 179 },
  butterfly: { x: 462, y: 182 },
};
function instruction(b: Build): Note {
  const f = phase(b);
  return f === 'locked'
    ? 'locked'
    : f === 'bend'
      ? b.joined.length
        ? 'one'
        : 'bend'
      : f === 'twist'
        ? 'twist'
        : b.pinches.length
          ? 'second'
          : 'first';
}
export function BalloonAnimals({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = balloonCopy(locale),
    motion = useStoryMotion();
  const [b, setB] = useState(() => fresh('rabbit')),
    state = useRef(b),
    [saved, setSaved] = useState<Build[]>([]),
    [show, setShow] = useState(false),
    [mark, setMark] = useState(88),
    [note, say] = useState<Note>('first');
  const [hand, setHand] = useState<{ side: Side; p: Point } | null>(null),
    [spring, setSpring] = useState<number | null>(null),
    [performance, setPerformance] = useState<{
      toy: Toy;
      angle: number;
    } | null>(null);
  const drag = useRef<Drag | null>(null),
    frame = useRef(0),
    head = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null),
    focus = useRef<string | null>(null),
    all = saved.length === 2,
    f = phase(b);
  function set(next: Build) {
    state.current = next;
    setB(next);
  }
  function stop() {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
    setSpring(null);
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [show]);
  useLayoutEffect(() => {
    if (focus.current) {
      section.current
        ?.querySelector<HTMLButtonElement>(
          '[data-balloon-action="' + focus.current + '"]',
        )
        ?.focus({ preventScroll: true });
      focus.current = null;
    }
  });
  function switchTo(t: Toy) {
    if (show || saved.some((v) => v.toy === t) || t === b.toy) return;
    stop();
    set(fresh(t));
    setHand(null);
    setMark(88);
    say('first');
  }
  function pin(x: number) {
    const before = state.current,
      next = pinch(before, x);
    if (next === before) {
      say('short');
      return;
    }
    set(next);
    setMark(88);
    say(instruction(next));
    if (next.pinches.length === 2) focus.current = 'left';
  }
  function fold(side: Side, p: Point) {
    const before = state.current,
      next = join(before, side, p);
    if (next === before) {
      say('near');
      return;
    }
    set(next);
    say(instruction(next));
    focus.current =
      phase(next) === 'twist'
        ? 'right-turn'
        : side === 'left'
          ? 'right'
          : 'left';
  }
  function turnBy(d: number) {
    stop();
    set(rotate(state.current, d));
    say('turning');
  }
  function letGo() {
    const before = state.current,
      next = release(before);
    set(next);
    if (next.locked) {
      say('locked');
      focus.current = 'keep';
      return;
    }
    say('loose');
    if (!motion || !before.twist) return;
    let start: number | undefined;
    setSpring(before.twist);
    function tick(now: number) {
      start ??= now;
      const t = clamp((now - start) / 430, 0, 1);
      setSpring(t === 1 ? null : before.twist * (1 - t) * (1 - t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else frame.current = 0;
    }
    frame.current = requestAnimationFrame(tick);
  }
  function undo() {
    stop();
    const n = unwind(state.current);
    set(n);
    setHand(null);
    setMark(88);
    say(instruction(n));
    focus.current =
      phase(n) === 'pinch'
        ? 'pinch'
        : phase(n) === 'bend'
          ? n.joined.includes('left')
            ? 'right'
            : 'left'
          : 'right-turn';
  }
  function keep() {
    if (!b.locked || saved.some((v) => v.toy === b.toy)) return;
    const list = [...saved, b];
    setSaved(list);
    if (list.length === 2) {
      say('both');
      focus.current = 'show';
    } else {
      const other = b.toy === 'rabbit' ? 'butterfly' : 'rabbit';
      set(fresh(other));
      setMark(88);
      say('other');
      focus.current = 'pinch';
    }
  }
  function bow(t: Toy) {
    stop();
    if (!motion) {
      setPerformance({
        toy: t,
        angle: performance?.toy === t && performance.angle !== 0 ? 0 : 15,
      });
      return;
    }
    let start: number | undefined;
    function animate(now: number) {
      start ??= now;
      const t1 = clamp((now - start) / 850, 0, 1);
      setPerformance({
        toy: t,
        angle: (t === 'rabbit' ? 15 : -17) * Math.sin(t1 * Math.PI),
      });
      if (t1 < 1) frame.current = requestAnimationFrame(animate);
      else frame.current = 0;
    }
    frame.current = requestAnimationFrame(animate);
  }
  function reset() {
    stop();
    setShow(false);
    setSaved([]);
    set(fresh('rabbit'));
    setMark(88);
    setHand(null);
    setPerformance(null);
    say('first');
  }
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : base;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      show ||
      all ||
      b.locked ||
      drag.current ||
      !e.isPrimary ||
      e.button !== 0
    )
      return;
    const node = e.target as Element,
      p = point(e),
      r = rootAt(b),
      local = { x: p.x - r.x, y: p.y - r.y };
    const g = node
      .closest('[data-balloon-grip]')
      ?.getAttribute('data-balloon-grip');
    const part =
      f === 'pinch' && node.closest('[data-balloon-pinch]')
        ? 'pinch'
        : f === 'bend' && (g === 'left' || g === 'right')
          ? g
          : f === 'twist' &&
              node.closest('[data-balloon-turn-grip],[data-balloon-crank]')
            ? 'turn'
            : null;
    if (!part) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    stop();
    const end = part === 'left' || part === 'right' ? endOf(b, part) : local;
    drag.current = {
      id: e.pointerId,
      part,
      before: b,
      start: p,
      previous: degrees(local),
      offset: { x: end.x - local.x, y: end.y - local.y },
      moved: false,
    };
    if (part === 'pinch') setMark(clamp(p.x - prefix(b), low, high));
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = point(e),
      r = rootAt(g.before),
      local = { x: p.x - r.x, y: p.y - r.y };
    if (dist(p, g.start) > 1) g.moved = true;
    if (g.part === 'pinch') {
      setMark(clamp(p.x - prefix(state.current), low, high));
      return;
    }
    if (g.part === 'turn') {
      if (Math.hypot(local.x, local.y) > 8) {
        const a = degrees(local),
          delta = turnBetween(g.previous, a);
        if (Math.abs(delta) > 0.001) {
          set(rotate(state.current, delta));
          say('turning');
        }
        g.previous = a;
      }
      return;
    }
    if (g.moved)
      setHand({
        side: g.part,
        p: reachable(g.before, g.part, {
          x: local.x + g.offset.x,
          y: local.y + g.offset.y,
        }),
      });
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = point(e);
    if (!cancel) move(e);
    drag.current = null;
    setHand(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      set(g.before);
      setMark(88);
      say(instruction(g.before));
      return;
    }
    if (g.part === 'pinch') {
      if (Math.abs(p.y - base.y) <= 36) pin(p.x);
      return;
    }
    if (g.part === 'turn') {
      if (g.moved) letGo();
      return;
    }
    const r = rootAt(g.before);
    fold(g.part, { x: p.x - r.x + g.offset.x, y: p.y - r.y + g.offset.y });
  }
  function key(e: React.KeyboardEvent<SVGSVGElement>) {
    if (
      show ||
      all ||
      !['ArrowLeft', 'ArrowRight', 'Enter', ' '].includes(e.key)
    )
      return;
    e.preventDefault();
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (f === 'pinch') {
      if (step) setMark(clamp(mark + step * 8, low, high));
      else pin(prefix(b) + mark);
    } else if (f === 'bend') {
      const side =
        step < 0
          ? 'left'
          : step > 0
            ? 'right'
            : b.joined.includes('left')
              ? 'right'
              : 'left';
      if (!b.joined.includes(side)) fold(side, { x: 0, y: 0 });
    } else if (f === 'twist') {
      if (step) turnBy(step * 60);
      else letGo();
    } else if (f === 'locked' && !step) keep();
  }
  return (
    <section
      ref={section}
      className="balloon-animals"
      data-balloon-root=""
      data-phase={show ? 'show' : all ? 'ready' : f}
      data-toy={b.toy}
      data-ink={b.ink}
      data-lengths={b.pinches.join(',')}
      data-root-x={rootAt(b).x}
      data-root-y={rootAt(b).y}
      data-joined={b.joined.join(',')}
      data-twist={b.twist}
      data-order={saved.map((v) => v.toy).join(',')}
      data-note={note}
      data-spring={spring ?? ''}
    >
      <header>
        <h2 ref={head} tabIndex={-1}>
          {c.title}
        </h2>
        <StoryButton
          data-balloon-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          🗺️
        </StoryButton>
      </header>
      <svg
        role="group"
        data-balloon-field=""
        aria-label={show ? c.ending : c.scene}
        tabIndex={show ? -1 : 0}
        viewBox="0 0 600 400"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
        onKeyDown={key}
      >
        <image
          href={show ? theatre : studio}
          data-balloon-art=""
          width="600"
          height="400"
        />
        {show ? (
          saved.map((v) => {
            const target = goals[v.toy],
              angle = performance?.toy === v.toy ? performance.angle : 0;
            return (
              <g
                key={v.toy}
                data-balloon-display={v.toy}
                transform={
                  'translate(' +
                  target.x +
                  ' ' +
                  target.y +
                  ') scale(1.48) rotate(' +
                  angle +
                  ')'
                }
                onClick={() => bow(v.toy)}
              >
                <Puppet b={v} stage={false} />
              </g>
            );
          })
        ) : (
          <Bench b={b} pinchAt={mark} hand={hand} spring={spring} />
        )}
      </svg>
      <p className="balloon-note" role="status">
        {c[note]}
      </p>
      <div className="balloon-row balloon-pair">
        {toys.map((t) => (
          <StoryButton
            key={t}
            data-balloon-action={t}
            aria-pressed={!show && b.toy === t}
            disabled={
              !show &&
              (saved.some((v) => v.toy === t) || all || b.pinches.length > 0)
            }
            press={() => (show ? bow(t) : switchTo(t))}
          >
            <Badge toy={t} />
            {c[t]}
            {!show && saved.some((v) => v.toy === t) ? ' ✓' : ''}
          </StoryButton>
        ))}
      </div>
      {!show && !all && (
        <>
          <div className="balloon-row balloon-trio">
            {inks.map((i) => (
              <StoryButton
                key={i}
                data-balloon-action={i}
                aria-pressed={i === b.ink}
                disabled={b.locked}
                press={() => set({ ...state.current, ink: i })}
              >
                <i className={'toy-swatch ' + i} aria-hidden="true" />
                {c[i]}
              </StoryButton>
            ))}
          </div>
          {f === 'pinch' && (
            <div className="balloon-row balloon-trio">
              <StoryButton
                data-balloon-action="less"
                aria-label={c.less}
                title={c.less}
                press={() => setMark(clamp(mark - 8, low, high))}
              >
                ◀
              </StoryButton>
              <StoryButton
                data-balloon-action="pinch"
                press={() => pin(prefix(b) + mark)}
              >
                <b aria-hidden="true">⌁</b>
                {c.pinch}
              </StoryButton>
              <StoryButton
                data-balloon-action="more"
                aria-label={c.more}
                title={c.more}
                press={() => setMark(clamp(mark + 8, low, high))}
              >
                ▶
              </StoryButton>
            </div>
          )}
          {f === 'bend' && (
            <div className="balloon-row balloon-pair">
              {sides.map((side) => (
                <StoryButton
                  key={side}
                  data-balloon-action={side}
                  disabled={b.joined.includes(side)}
                  press={() => fold(side, { x: 0, y: 0 })}
                >
                  <b>{side === 'left' ? '↷' : '↶'}</b>
                  {c[side]}
                </StoryButton>
              ))}
            </div>
          )}
          {f === 'twist' && (
            <div className="balloon-row balloon-trio">
              <StoryButton
                data-balloon-action="left-turn"
                press={() => turnBy(-90)}
              >
                ↶ {c.ccw}
              </StoryButton>
              <StoryButton data-balloon-action="let-go" press={letGo}>
                ✋ {c.letGo}
              </StoryButton>
              <StoryButton
                data-balloon-action="right-turn"
                press={() => turnBy(90)}
              >
                ↷ {c.cw}
              </StoryButton>
            </div>
          )}
          <div className="balloon-row balloon-bottom">
            <StoryButton
              data-balloon-action="undo"
              disabled={!b.pinches.length}
              press={undo}
            >
              ↶ {c.undo}
            </StoryButton>
            {b.locked && (
              <StoryButton
                data-balloon-action="keep"
                className="primary"
                press={keep}
              >
                ★ {c.keep}
              </StoryButton>
            )}
          </div>
        </>
      )}
      {!show && all && (
        <StoryButton
          className="balloon-next"
          data-balloon-action="show"
          press={() => {
            setShow(true);
            say('ending');
          }}
        >
          ✦ {c.show}
        </StoryButton>
      )}
      {show && (
        <StoryButton
          className="balloon-next"
          data-balloon-action="replay"
          press={reset}
        >
          ⟳ {c.replay}
        </StoryButton>
      )}
    </section>
  );
}
