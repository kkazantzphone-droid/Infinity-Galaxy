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
import {
  coves,
  duckPose,
  launch,
  origin,
  radians,
  row,
  rowPair,
  wakePoints,
  type Cove,
  type Paddle,
  type Point,
  type Trip,
} from './rowing';
import { Blade, Rider, StrokePicture, Symbol } from './CanoeArt';
import { canoeCopy } from './copy';
import pond from './pond.webp';
import paradeArt from './parade.webp';
import './canoe.css';
type Result = 'start' | 'row' | 'bank' | 'willow' | 'lily' | 'both';
function Control({
  id,
  label,
  press,
  disabled = false,
}: {
  id: 'parade' | 'step' | 'encore' | 'replay' | 'home';
  label: string;
  press: () => void;
  disabled?: boolean;
}) {
  return (
    <StoryButton
      data-canoe-action={id}
      aria-label={label}
      title={label}
      press={press}
      disabled={disabled}
    >
      <Symbol name={id} />
      <span>{label}</span>
    </StoryButton>
  );
}
type Frame = {
  trip: Trip;
  cursor: number;
  phase: 'pond' | 'parade';
  result: Result;
  moving: boolean;
  blade: Paddle | null;
  sweep: number;
  fingers: Partial<Record<'left' | 'right', Point>>;
};
const firstFrame = (): Frame => ({
  trip: launch(),
  cursor: 0,
  phase: 'pond',
  result: 'start',
  moving: false,
  blade: null,
  sweep: 0,
  fingers: {},
});
type Contact = {
  id: number;
  start: Point;
  at: Point;
  down: boolean;
  paddle: 'left' | 'right' | 'both';
};
type Grip = {
  contacts: Contact[];
  before: Frame;
  angle: number;
};
function outcome(t: Trip, previous: Trip): Result {
  if (t.guests.length > previous.guests.length)
    return t.guests.length === 2 ? 'both' : (t.guests[0]?.cove ?? 'row');
  if (t.bank) return 'bank';
  if (t.guests.length === 2) return 'both';
  return 'row';
}
const controls: Paddle[] = ['left', 'both', 'right', 'back'];
export function DucklingCanoe({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = canoeCopy(locale),
    motion = useStoryMotion(),
    [frame, setFrame] = useState(firstFrame);
  const heading = useRef<HTMLHeadingElement>(null),
    stage = useRef<SVGSVGElement>(null),
    grip = useRef<Grip | null>(null),
    animation = useRef(0);
  const { trip, cursor, phase, result, moving, blade, sweep, fingers } = frame,
    boat = trip.wake[cursor] ?? origin,
    last = trip.wake.length - 1,
    night = phase === 'parade',
    both = trip.guests.length === 2,
    arrival = trip.guests.at(-1)?.cove;
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [phase]);
  useEffect(() => () => cancelAnimationFrame(animation.current), []);
  useEffect(() => {
    if (motion) return;
    const id = requestAnimationFrame(() => {
      cancelAnimationFrame(animation.current);
      setFrame((f) =>
        f.moving
          ? {
              ...f,
              moving: false,
              blade: null,
              sweep: 0,
              cursor: f.phase === 'pond' ? f.trip.wake.length - 1 : f.cursor,
            }
          : f,
      );
    });
    return () => cancelAnimationFrame(id);
  }, [motion]);
  const stop = () => cancelAnimationFrame(animation.current);
  function advance(to: Frame, from: number, ms: number) {
    stop();
    const end = to.trip.wake.length - 1;
    if (!motion || end === from) {
      setFrame({ ...to, cursor: end, moving: false, blade: null, sweep: 0 });
      return;
    }
    const start = performance.now();
    setFrame({ ...to, cursor: from, moving: true, sweep: 0 });
    const tick = (now: number) => {
      const u = Math.max(0, Math.min(1, (now - start) / ms));
      setFrame({
        ...to,
        cursor: Math.min(end, from + Math.floor((end - from) * u)),
        moving: u < 1,
        blade: u < 1 ? to.blade : null,
        sweep: u < 1 ? Math.sin(u * Math.PI) : 0,
      });
      if (u < 1) animation.current = requestAnimationFrame(tick);
    };
    animation.current = requestAnimationFrame(tick);
  }
  function push(p: Paddle) {
    if (night || grip.current) return;
    const next = row(trip, p);
    advance(
      {
        ...frame,
        trip: next,
        result: outcome(next, trip),
        fingers: {},
        blade: p,
      },
      last,
      250,
    );
  }
  function showParade() {
    if (!both) return;
    const next: Frame = {
      ...frame,
      phase: 'parade',
      cursor: 0,
      moving: false,
      blade: null,
      sweep: 0,
      fingers: {},
    };
    stop();
    grip.current = null;
    if (motion) advance(next, 0, Math.min(8000, Math.max(2600, last * 16)));
    else setFrame(next);
  }
  function step() {
    stop();
    const done = cursor + Math.max(1, Math.ceil(last / 8)) >= last;
    if (
      done &&
      document.activeElement?.matches(
        '[data-canoe-action="step"]:focus-visible',
      )
    )
      requestAnimationFrame(() =>
        stage.current?.parentElement
          ?.querySelector<HTMLButtonElement>('[data-canoe-action="encore"]')
          ?.focus({ preventScroll: true }),
      );
    setFrame((f) => ({
      ...f,
      cursor: Math.min(
        f.trip.wake.length - 1,
        f.cursor + Math.max(1, Math.ceil((f.trip.wake.length - 1) / 8)),
      ),
      moving: false,
      blade: null,
      sweep: 0,
    }));
  }
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (night || e.button !== 0) return;
    const target = (e.target as Element).closest<SVGElement>(
      '[data-canoe-pick]',
    )?.dataset.canoePick;
    const at = point(e);
    if (!at || (target !== 'left' && target !== 'right' && target !== 'both'))
      return;
    const active = grip.current;
    if (
      active &&
      (e.pointerType !== 'touch' ||
        target === 'both' ||
        active.contacts.length !== 1 ||
        active.contacts.some((p) => p.paddle === target || p.paddle === 'both'))
    )
      return;
    if (!active && !e.isPrimary) return;
    e.preventDefault();
    stop();
    stage.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const before = {
      ...frame,
      cursor: last,
      moving: false,
      sweep: 0,
      blade: null,
      fingers: {},
    };
    const g: Grip = active ?? {
      before,
      angle: radians(trip.wake[last]?.angle ?? 0),
      contacts: [],
    };
    g.contacts.push({
      id: e.pointerId,
      start: at,
      at,
      down: true,
      paddle: target,
    });
    grip.current = g;
    drawContacts(g);
  }
  function drawContacts(g: Grip) {
    let left = 0,
      right = 0;
    const fingers: Frame['fingers'] = {};
    for (const p of g.contacts) {
      const force =
        (-(p.at.x - p.start.x) * Math.sin(g.angle) +
          (p.at.y - p.start.y) * Math.cos(g.angle)) /
        48;
      if (p.paddle !== 'right') left = force;
      if (p.paddle !== 'left') right = force;
      if (p.down && p.paddle !== 'both') fingers[p.paddle] = p.at;
    }
    const next = rowPair(g.before.trip, left, right);
    const down = g.contacts.filter((p) => p.down);
    setFrame({
      ...g.before,
      trip: next,
      cursor: next.wake.length - 1,
      result:
        next === g.before.trip ? g.before.result : outcome(next, g.before.trip),
      blade: down.length === 2 ? 'both' : (down[0]?.paddle ?? null),
      sweep: 0,
      fingers,
    });
  }
  function held(e: PointerEvent<SVGSVGElement>, done = false) {
    const g = grip.current,
      contact = g?.contacts.find((p) => p.id === e.pointerId && p.down),
      at = point(e);
    if (!g || !contact || !at) return;
    contact.at = at;
    contact.down = !done;
    drawContacts(g);
    if (g.contacts.every((p) => !p.down)) grip.current = null;
    if (done && e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current;
    if (!g?.contacts.some((p) => p.id === e.pointerId && p.down)) return;
    setFrame(g.before);
    grip.current = null;
  }
  function tip(s: 'left' | 'right'): Point {
    const sign = s === 'left' ? -1 : 1;
    const finger = fingers[s];
    if (finger) {
      const dx = finger.x - boat.x,
        dy = finger.y - boat.y,
        a = radians(boat.angle);
      return {
        x: Math.cos(a) * dx + Math.sin(a) * dy,
        y: -Math.sin(a) * dx + Math.cos(a) * dy,
      };
    }
    const active = blade === s || blade === 'both' || blade === 'back';
    return {
      x: sign * 32,
      y: -13 + (active ? sweep * (blade === 'back' ? -22 : 30) : 0),
    };
  }
  return (
    <section
      className="duckling-canoe"
      data-duckling-canoe=""
      data-canoe-phase={phase}
      data-canoe-result={result}
      data-canoe-arrivals={trip.guests.map((g) => g.cove).join(',')}
      data-canoe-moving={moving}
      data-canoe-cursor={cursor}
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {c.title}
        </h2>
        <Control id="home" label={c.home} press={onHome} />
      </header>
      <svg
        ref={stage}
        className="canoe-pond"
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        data-canoe-scene=""
        onPointerDown={down}
        onPointerMove={held}
        onPointerUp={(e) => held(e, true)}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          if (night) {
            if (e.key === 'ArrowRight' && cursor < last) {
              e.preventDefault();
              step();
            }
            return;
          }
          const side = (
            {
              ArrowLeft: 'left',
              ArrowRight: 'right',
              ArrowUp: 'both',
              ArrowDown: 'back',
            } as const
          )[e.key as 'ArrowLeft'];
          if (side) {
            e.preventDefault();
            push(side);
          }
        }}
      >
        <image
          width="600"
          height="400"
          data-canoe-art=""
          href={night ? paradeArt : pond}
        />
        {night && arrival && (
          <g
            data-canoe-cove={arrival}
            transform={
              'translate(' + coves[arrival].x + ' ' + coves[arrival].y + ')'
            }
            stroke="#fff4a8"
            fill="#ffdb61"
          >
            <path
              d="M-40 5Q-15-23 13-13T49-23"
              fill="none"
              strokeWidth="2"
              strokeDasharray="2 7"
            />
            {[
              [-40, 5],
              [-5, -15],
              [26, -12],
              [49, -23],
            ].map(([x, y]) => (
              <path
                key={x}
                transform={'translate(' + x + ' ' + y + ')'}
                d="m0-5 1.8 3.2L5 0 1.8 1.8 0 5-1.8 1.8-5 0-1.8-1.8Z"
              />
            ))}
          </g>
        )}
        <polyline
          data-canoe-wake=""
          points={wakePoints(trip.wake, cursor)}
          fill="none"
          stroke={night ? '#ffe9a7' : '#e0ffed'}
          strokeWidth={night ? 2.8 : 3.3}
          strokeOpacity={night ? 0.78 : 0.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {!night && trip.bank && cursor === last && (
          <g
            data-canoe-bank=""
            transform={'translate(' + trip.bank.x + ' ' + trip.bank.y + ')'}
            pointerEvents="none"
            fill="none"
            strokeLinecap="round"
          >
            <path
              d="M-15 0q1 7 11 8m8 0q10-2 12-10M-5-4l-3-7m8 5 1-9m4 10 5-6"
              stroke="#6d5537"
              strokeWidth="4.3"
            />
            <path
              d="M-15 0q1 7 11 8m8 0q10-2 12-10M-5-4l-3-7m8 5 1-9m4 10 5-6"
              stroke="#ffedac"
              strokeWidth="2.1"
            />
          </g>
        )}
        {(['willow', 'lily'] as Cove[]).map((id) => {
          const p = duckPose(trip, id, cursor, night);
          return (
            <g
              key={id}
              data-canoe-duck={id}
              transform={
                'translate(' + p.x + ' ' + p.y + ') rotate(' + p.angle + ')'
              }
            >
              <Rider kind={id} size={49} />
            </g>
          );
        })}
        <g
          data-canoe-boat=""
          transform={
            'translate(' +
            boat.x +
            ' ' +
            boat.y +
            ') rotate(' +
            boat.angle +
            ')'
          }
        >
          <Rider kind="boat" size={76} />
          <rect
            x="-13"
            y="-30"
            width="26"
            height="60"
            rx="10"
            fill="transparent"
            data-canoe-pick="both"
          />
          <Blade side="left" tip={tip('left')} />
          <Blade side="right" tip={tip('right')} />
          {result === 'start' && !blade && !night && (
            <g
              data-canoe-cue="pull"
              pointerEvents="none"
              transform="translate(40 4)"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {['#594222', '#ffed96'].map((color, i) => (
                <g key={color} stroke={color} strokeWidth={i ? 3 : 6}>
                  <path d="M0 0q7 13 0 28" strokeDasharray="3 5" />
                  <path d="m-4 22 4 7 6-5" />
                </g>
              ))}
            </g>
          )}
        </g>
      </svg>
      <p className="canoe-speech" role="status">
        {night ? (arrival === 'willow' ? c.willowEnd : c.lilyEnd) : c[result]}
      </p>
      <div className="canoe-deck">
        {night ? (
          <>
            <Control
              id="step"
              label={c.step}
              press={step}
              disabled={cursor >= last}
            />
            <Control id="encore" label={c.encore} press={showParade} />
            <Control
              id="replay"
              label={c.replay}
              press={() => {
                stop();
                grip.current = null;
                setFrame(firstFrame());
              }}
            />
          </>
        ) : (
          <>
            {controls.map((p) => (
              <StoryButton
                key={p}
                data-canoe-action={p}
                className={
                  p === 'back' && result === 'bank' ? 'canoe-lead' : undefined
                }
                aria-label={p === 'both' ? c.bothOars : c[p]}
                title={p === 'both' ? c.bothOars : c[p]}
                press={() => push(p)}
              >
                <StrokePicture kind={p} />
                <span>{p === 'both' ? c.bothOars : c[p]}</span>
              </StoryButton>
            ))}
            {both && (
              <Control id="parade" label={c.parade} press={showParade} />
            )}
          </>
        )}
      </div>
    </section>
  );
}
