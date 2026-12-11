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
  clamp,
  fallenPose,
  finalPlaces,
  ids,
  pedestal,
  place,
  shapes,
  source,
  support,
  topY,
  type Fall,
  type Marker,
  type Placed,
  type Point,
  type StoneId,
  type Trail,
} from './balance';
import { Badge, Base, Contacts, Cue, Icon, Piece, Tip } from './StoneArt';
import { stonesCopy } from './copy';
import quarry from './quarry.webp';
import twilight from './trail.webp';
import './balancing-stones.css';
type Note =
  | 'first'
  | 'holding'
  | 'stacked'
  | 'finished'
  | 'low'
  | 'fall'
  | 'miss'
  | 'other'
  | 'both'
  | 'ending';
const trails = ['lake', 'ridge'] as const;
type Drag = {
  id: number;
  piece: StoneId;
  start: Point;
  offset: Point;
  moved: boolean;
  prior: Placed | null;
  stack: Placed[];
  base: Placed[];
  note: Note;
};
function Action({
  name,
  label,
  icon,
  onPress,
  disabled = false,
  hot = false,
}: {
  name: string;
  label: string;
  icon: string;
  onPress: () => void;
  disabled?: boolean;
  hot?: boolean;
}) {
  return (
    <StoryButton
      data-stones-action={name}
      disabled={disabled}
      aria-label={label}
      press={onPress}
      className={hot ? 'lit' : ''}
    >
      <b aria-hidden="true">{icon}</b>
      <span>{label}</span>
    </StoryButton>
  );
}
function sparkAt(marker: Marker, t: number) {
  const path = [
    { x: pedestal.x, y: pedestal.y + 6 },
    ...marker.stack.map((p) => ({
      x: p.x + shapes[p.id].cx,
      y: p.y - shapes[p.id].height - 4,
    })),
  ];
  const k = clamp(t, 0, 1) * 3,
    i = Math.min(2, Math.floor(k)),
    u = k - i;
  const a = path[i] ?? pedestal,
    b = path[i + 1] ?? a;
  return {
    x: a.x + (b.x - a.x) * u + Math.sin(u * Math.PI) * 9,
    y: a.y + (b.y - a.y) * u,
  };
}
export function BalancingStones({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = stonesCopy(locale),
    motion = useStoryMotion();
  const [route, setRoute] = useState<Trail>('lake'),
    [stack, setStack] = useState<Placed[]>([]),
    [stored, store] = useState<Marker[]>([]),
    [sel, select] = useState<StoneId>('slate'),
    [hand, hold] = useState<Placed | null>(null);
  const [fall, setFall] = useState<Fall | null>(null),
    [fallen, setFallen] = useState(0),
    [settling, setSettling] = useState(false),
    [show, setShow] = useState(false),
    [hint, say] = useState<Note>('first'),
    [fire, setFire] = useState<{ trail: Trail; t: number } | null>(null);
  const drag = useRef<Drag | null>(null),
    frame = useRef(0),
    head = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null),
    focus = useRef<string | null>(null);
  const kept = stored.length === 2,
    phase = show
      ? 'trail'
      : kept
        ? 'both'
        : settling
          ? 'settling'
          : fall
            ? 'fall'
            : hand
              ? 'carry'
              : stack.length === 3
                ? 'ready'
                : 'quarry';
  const removed = new Set([
    ...stored.flatMap((m) => m.stack.map((s) => s.id)),
    ...stack.map((s) => s.id),
    ...(fall?.pieces.map((v) => v.id) ?? []),
    ...(hand ? [hand.id] : []),
  ]);
  const free = ids.filter((k) => !removed.has(k)),
    choice = free.includes(sel) ? sel : (free[0] ?? sel);
  const standing = (s: Placed[]): Note =>
    s.length === 3
      ? 'finished'
      : s.length
        ? 'stacked'
        : stored.length
          ? 'other'
          : 'first';
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [show]);
  useLayoutEffect(() => {
    if (focus.current) {
      section.current
        ?.querySelector<HTMLElement>(
          '[data-stones-action="' + focus.current + '"]',
        )
        ?.focus({ preventScroll: true });
      focus.current = null;
    }
  });
  function stop() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }
  function animate(ms: number, paint: (t: number) => void, done?: () => void) {
    stop();
    let start: number | undefined;
    function tick(now: number) {
      start ??= now;
      const t = clamp((now - start) / ms, 0, 1);
      paint(t);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else done?.();
    }
    frame.current = requestAnimationFrame(tick);
  }
  function chooseTrail(r: Trail) {
    if (!stack.length && !hand && !fall && !stored.length) setRoute(r);
  }
  function homePose(id: StoneId, base = stack): Placed {
    const [a, b] = support(base, route);
    return { id, x: (a + b) / 2, y: topY(base) - 42 };
  }
  function pick() {
    if (!free.length || stack.length >= 3 || fall || settling) return;
    hold(homePose(choice));
    say('holding');
    focus.current = 'drop';
  }
  function cycle(k: number) {
    if (!free.length) return;
    select(
      free[(free.indexOf(choice) + k + free.length) % free.length] ?? choice,
    );
  }
  function shift(dx: number) {
    if (hand && !settling) {
      hold({ ...hand, x: clamp(hand.x + dx, 140, 540) });
      say('holding');
    }
  }
  function back() {
    if (!hand) return;
    select(hand.id);
    hold(null);
    say(standing(stack));
    focus.current = 'pick';
  }
  function lift() {
    const p = stack.at(-1);
    if (!p || hand || fall || settling) return;
    const base = stack.slice(0, -1);
    setStack(base);
    hold({ ...p, y: p.y - 42 });
    select(p.id);
    say('holding');
    focus.current = 'drop';
  }
  function reclaim() {
    if (!fall) return;
    stop();
    select(fall.pieces[0]?.id ?? 'slate');
    setFall(null);
    setFallen(0);
    say(standing(stack));
    focus.current = 'pick';
  }
  function drop(p: Placed, base: Placed[]) {
    if (p.y > topY(base) + 18) {
      hold({ ...p, y: topY(base) - 42 });
      say('low');
      focus.current = 'drop';
      return;
    }
    const result = place(base, p.id, p.x, route);
    function land() {
      hold(null);
      setSettling(false);
      setStack(result.stack);
      if (result.fall) {
        setFall(result.fall);
        setFallen(motion ? 0 : 0.45);
        say(result.fall.joint.left > result.fall.joint.right ? 'miss' : 'fall');
        focus.current = motion ? 'recover' : 'step';
        if (motion) animate(720, setFallen);
      } else {
        say(standing(result.stack));
        focus.current = result.stack.length === 3 ? 'keep' : 'pick';
      }
    }
    const y = topY(base);
    if (motion && p.y < y - 3) {
      setSettling(true);
      hold(p);
      animate(
        Math.min(250, 110 + (y - p.y)),
        (t) => hold({ ...p, y: p.y + (y - p.y) * t * t }),
        land,
      );
    } else land();
  }
  function keep() {
    if (stack.length !== 3 || hand || fall || settling || kept) return;
    const n = [...stored, { trail: route, stack: [...stack] }];
    store(n);
    if (n.length === 2) {
      say('both');
      focus.current = 'trail';
      return;
    }
    setStack([]);
    setRoute(route === 'lake' ? 'ridge' : 'lake');
    say('other');
    focus.current = 'pick';
  }
  function visit(r: Trail) {
    stop();
    if (!motion) {
      const t =
        fire?.trail === r && fire.t < 1 ? Math.min(1, fire.t + 1 / 3) : 1 / 3;
      setFire({ trail: r, t });
      return;
    }
    setFire({ trail: r, t: 0 });
    animate(1150, (t) => setFire({ trail: r, t }));
  }
  function reset() {
    stop();
    setRoute('lake');
    setStack([]);
    store([]);
    select('slate');
    hold(null);
    setFall(null);
    setFallen(0);
    setSettling(false);
    setShow(false);
    setFire(null);
    say('first');
  }
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : pedestal;
  }
  function pointer(
    e: PointerEvent<SVGSVGElement>,
    mode: 'down' | 'move' | 'up' | 'cancel',
  ) {
    if (mode === 'down') {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        drag.current ||
        show ||
        kept ||
        settling ||
        fall
      )
        return;
      const el = (e.target as Element).closest('[data-stones-grip]'),
        id = el?.getAttribute('data-stones-grip') as StoneId | null;
      if (!id || !ids.includes(id)) return;
      const old = stack.at(-1),
        top = !hand && old?.id === id,
        start = point(e),
        original =
          hand?.id === id
            ? hand
            : top
              ? old
              : free.includes(id) && stack.length < 3
                ? { id, ...source(id) }
                : null;
      if (!original || (hand && hand.id !== id)) return;
      const base = top ? stack.slice(0, -1) : stack;
      drag.current = {
        id: e.pointerId,
        piece: id,
        start,
        offset: { x: original.x - start.x, y: original.y - start.y },
        prior: hand,
        stack,
        base,
        note: hint,
        moved: false,
      };
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (top) setStack(base);
      hold(original);
      select(id);
      say('holding');
      return;
    }
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const pos = point(e),
      p = {
        id: g.piece,
        x: clamp(pos.x + g.offset.x, 50, 550),
        y: clamp(pos.y + g.offset.y, 55, 390),
      };
    if (mode === 'cancel') {
      drag.current = null;
      hold(g.prior);
      setStack(g.stack);
      say(g.note);
      return;
    }
    if (Math.hypot(pos.x - g.start.x, pos.y - g.start.y) > 3) g.moved = true;
    if (mode === 'move') {
      if (g.moved) hold(p);
      return;
    }
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (!g.moved) {
      hold(homePose(p.id, g.base));
      focus.current = 'drop';
      return;
    }
    if (p.y >= groundLine) {
      hold(null);
      say(standing(g.base));
      focus.current = 'pick';
      return;
    }
    drop(p, g.base);
  }
  const groundLine = 280;
  function key(e: React.KeyboardEvent<SVGSVGElement>) {
    if (
      show ||
      kept ||
      settling ||
      ![
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Enter',
        ' ',
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    if (fall) {
      if (!motion && fallen < 1) setFallen(1);
      else reclaim();
      return;
    }
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (hand) {
      if (dir) shift(dir * 8);
      else if (e.key === 'ArrowUp') back();
      else drop(hand, stack);
    } else if (dir) cycle(dir);
    else if (e.key === 'ArrowUp') lift();
    else if (stack.length === 3) keep();
    else pick();
  }
  return (
    <section
      ref={section}
      className="balancing-stones"
      data-stones-root=""
      data-phase={phase}
      data-trail={route}
      data-stack={stack.map((p) => p.id).join(',')}
      data-selection={choice}
      data-hand={hand?.id ?? ''}
      data-fallen={fall?.pieces.map((p) => p.id).join(',') ?? ''}
      data-progress={fallen}
      data-order={stored.map((m) => m.trail).join(',')}
      data-note={hint}
    >
      <header>
        <h2 ref={head} tabIndex={-1}>
          {c.title}
        </h2>
        <StoryButton
          data-stones-action="home"
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          🗺️
        </StoryButton>
      </header>
      <svg
        role="group"
        data-stones-field=""
        viewBox="0 0 600 400"
        tabIndex={show ? -1 : 0}
        aria-label={show ? c.ending : c.scene}
        onKeyDown={key}
        onPointerDown={(e) => pointer(e, 'down')}
        onPointerMove={(e) => pointer(e, 'move')}
        onPointerUp={(e) => pointer(e, 'up')}
        onPointerCancel={(e) => pointer(e, 'cancel')}
        onLostPointerCapture={(e) => pointer(e, 'cancel')}
      >
        <image
          data-stones-art=""
          href={show ? twilight : quarry}
          width="600"
          height="400"
        />
        {show ? (
          stored.map((m) => {
            const target = finalPlaces[m.trail],
              spark = sparkAt(m, fire?.trail === m.trail ? fire.t : 0);
            return (
              <g
                key={m.trail}
                data-stones-display={m.trail}
                transform={
                  'translate(' +
                  target.x +
                  ' ' +
                  target.y +
                  ') scale(1.17) translate(-355 -231)'
                }
                onClick={() => visit(m.trail)}
              >
                <ellipse
                  cx="355"
                  cy="232"
                  rx="51"
                  ry="3"
                  fill="#53483c"
                  opacity=".37"
                />
                {m.stack.map((p) => (
                  <Piece key={p.id} p={p} place="kept" />
                ))}
                <Contacts stack={m.stack} trail={m.trail} />
                {fire?.trail === m.trail && (
                  <g
                    data-stones-firefly=""
                    transform={'translate(' + spark.x + ' ' + spark.y + ')'}
                  >
                    <circle r="10" fill="#ffe384" opacity=".43" />
                    <ellipse rx="3.3" ry="2" fill="#63452f" />
                    <circle cx="2.4" r="2.6" fill="#ffe588" />
                    <path
                      d="M-1-2q-8-7-8-2 2 3 8 2m0 1q-6 7-7 3 1-3 7-3"
                      fill="#f3e7ad"
                    />
                  </g>
                )}
              </g>
            );
          })
        ) : (
          <>
            <Base trail={route} />
            {free.map((k) => {
              const pt = source(k);
              return (
                <g key={k}>
                  <ellipse
                    cx={pt.x}
                    cy={pt.y + 1}
                    rx="42"
                    ry="4"
                    fill="#51443a"
                    opacity=".24"
                  />
                  <Piece
                    p={{ id: k, ...pt }}
                    place="quarry"
                    selected={
                      !hand &&
                      !fall &&
                      !kept &&
                      stack.length < 3 &&
                      choice === k
                    }
                    grab={!hand && !fall && !kept && stack.length < 3}
                  />
                </g>
              );
            })}
            {stack.map((p, i) => (
              <Piece
                key={p.id}
                p={p}
                place="stack"
                grab={!hand && !fall && !kept && i === stack.length - 1}
              />
            ))}
            <Contacts stack={stack} trail={route} />
            {hand && (
              <>
                <ellipse
                  cx={hand.x}
                  cy={topY(stack)}
                  rx="22"
                  ry="2.2"
                  fill="#514137"
                  opacity=".4"
                />
                <Piece p={hand} place="hand" grab={!settling} />
              </>
            )}
            {fall && (
              <>
                <Tip j={fall.joint} />
                {fall.pieces.map((p, i) => {
                  const pose = fallenPose(fall, i, fallen);
                  return (
                    <Piece
                      key={p.id}
                      p={{ ...p, x: pose.x, y: pose.y }}
                      angle={pose.angle}
                      place="fall"
                    />
                  );
                })}
              </>
            )}
            {!hand && !fall && !stack.length && !kept && free.length > 0 && (
              <Cue
                from={{
                  x: source(choice).x,
                  y: source(choice).y - shapes[choice].height / 2,
                }}
                to={{
                  x: pedestal.x,
                  y: pedestal.y - shapes[choice].height / 2,
                }}
              />
            )}
          </>
        )}
      </svg>
      <p className="stones-note" role="status">
        {c[hint]}
      </p>
      {!show && !kept && (
        <div className="stones-controls">
          <div className="stones-pair">
            {trails.map((t) => (
              <StoryButton
                key={t}
                data-stones-action={t}
                aria-pressed={t === route}
                disabled={!!hand || !!fall || !!stack.length || !!stored.length}
                press={() => chooseTrail(t)}
              >
                <svg viewBox="-16 -14 32 28" aria-hidden="true">
                  <Badge trail={t} />
                </svg>
                {c[t]}
                {stored.some((m) => m.trail === t) ? ' ✓' : ''}
              </StoryButton>
            ))}
          </div>
          {fall ? (
            <div className="stones-pair">
              <Action
                name="step"
                label={c.step}
                icon="↘"
                disabled={fallen >= 1}
                onPress={() => {
                  stop();
                  setFallen(1);
                  focus.current = 'recover';
                }}
              />
              <Action
                name="recover"
                label={c.recover}
                icon="⤴"
                hot
                onPress={reclaim}
              />
            </div>
          ) : hand ? (
            <>
              <div className="stones-trio">
                <Action
                  name="left"
                  label={c.left}
                  icon="◀"
                  disabled={settling}
                  onPress={() => shift(-8)}
                />
                <Action
                  name="drop"
                  label={c.drop}
                  icon="⇣"
                  hot
                  disabled={settling}
                  onPress={() => drop(hand, stack)}
                />
                <Action
                  name="right"
                  label={c.right}
                  icon="▶"
                  disabled={settling}
                  onPress={() => shift(8)}
                />
              </div>
              <div className="stones-single">
                <Action
                  name="back"
                  label={c.back}
                  icon="↶"
                  disabled={settling}
                  onPress={back}
                />
              </div>
            </>
          ) : (
            <>
              <div className="stones-trio">
                <Action
                  name="previous"
                  label={c.previous}
                  icon="◀"
                  disabled={stack.length === 3}
                  onPress={() => cycle(-1)}
                />
                <StoryButton
                  data-stones-action="pick"
                  disabled={stack.length === 3}
                  aria-label={c.pick + ' · ' + c[choice]}
                  press={pick}
                >
                  <Icon id={choice} />
                  {c.pick}
                </StoryButton>
                <Action
                  name="next"
                  label={c.next}
                  icon="▶"
                  disabled={stack.length === 3}
                  onPress={() => cycle(1)}
                />
              </div>
              <div className="stones-pair">
                <Action
                  name="undo"
                  label={c.undo}
                  icon="↑"
                  disabled={!stack.length}
                  onPress={lift}
                />
                <Action
                  name="keep"
                  label={c.keep}
                  icon="✓"
                  hot={stack.length === 3}
                  disabled={stack.length !== 3}
                  onPress={keep}
                />
              </div>
            </>
          )}
        </div>
      )}
      {kept && !show && (
        <div className="stones-single">
          <Action
            name="trail"
            label={c.trail}
            icon="☀"
            hot
            onPress={() => {
              setShow(true);
              say('ending');
            }}
          />
        </div>
      )}
      {show && (
        <>
          <div className="stones-pair">
            {stored.map((m) => (
              <StoryButton
                key={m.trail}
                data-stones-action={'visit-' + m.trail}
                press={() => visit(m.trail)}
              >
                <svg viewBox="-16 -14 32 28">
                  <Badge trail={m.trail} />
                </svg>
                {c[m.trail]}
              </StoryButton>
            ))}
          </div>
          <div className="stones-single">
            <Action name="replay" label={c.replay} icon="↻" onPress={reset} />
          </div>
        </>
      )}
    </section>
  );
}
