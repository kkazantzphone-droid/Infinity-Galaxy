import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  canCouple,
  canRelease,
  closestDistance,
  dock,
  endOfTravel,
  fresh,
  hitch,
  position,
  shunt,
  sidings,
  wheelbase,
} from './rails';
import type { Point, Pose, Siding } from './rails';
import {
  Car,
  HookDetail,
  Link,
  Load,
  MeadowTrack,
  YardTrack,
} from './RailYardArt';
import { railwayCopy } from './copy';
import yard from './yard.webp';
import meadow from './meadow.webp';
import './picnic-railway.css';

function Button({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  press: (from: HTMLButtonElement | null) => void;
}) {
  const finger = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        finger.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        finger.current = null;
      }}
      onTouchEnd={(e) => {
        const t = Array.from(e.changedTouches).find(
          (p) => p.identifier === finger.current,
        );
        finger.current = null;
        e.preventDefault();
        if (
          t &&
          !e.touches.length &&
          e.currentTarget.contains(
            document.elementFromPoint(t.clientX, t.clientY),
          )
        )
          press(null);
      }}
      onClick={(e) => press(e.detail === 0 ? e.currentTarget : null)}
    />
  );
}
type Kind =
  | 'home'
  | 'back'
  | 'forward'
  | 'couple'
  | 'release'
  | 'depart'
  | 'next'
  | 'replay'
  | Siding;
function Icon({ kind }: { kind: Kind }) {
  return (
    <svg
      viewBox="-16 -16 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="2"
      strokeLinecap="round"
    >
      {kind === 'berries' || kind === 'tea' ? (
        <g transform="translate(0 3) scale(.6)">
          <Load kind={kind} />
        </g>
      ) : kind === 'home' ? (
        <path d="m-13 -8 8 -3 10 4 8 -4v22l-8 3-10 -4-8 3Zm8 -3v21M5 -7v21" />
      ) : kind === 'back' || kind === 'forward' ? (
        <g transform={kind === 'back' ? 'scale(-1 1)' : undefined}>
          <path
            d="M12 -3H-2v-6L-13 0 -2 9V3h14Z"
            fill="currentColor"
            stroke="none"
          />
        </g>
      ) : kind === 'couple' || kind === 'release' ? (
        <>
          <path
            d={
              kind === 'couple'
                ? 'M-14 3h12v-8M14 -3H2v8'
                : 'M-14 3h7v-8M14 -3H7v8'
            }
            strokeWidth="3.3"
          />
          {kind === 'release' ? (
            <path d="m-3 -8 2 -4m2 20 2 -4" />
          ) : (
            <circle r="3" fill="#e9bd67" stroke="#887742" />
          )}
        </>
      ) : kind === 'replay' ? (
        <path d="M-11 0a11 11 0 1 1 2 9M-12 -7v8h8" />
      ) : kind === 'depart' ? (
        <>
          <path
            d="M-9 13V-12M-8 -11q6 -5 12 0l6 -1v13q-6 3 -12 -1l-6 2Z"
            fill="#efc474"
          />
        </>
      ) : (
        <path d="m9 -10 -17 10 17 10Z" fill="currentColor" />
      )}
    </svg>
  );
}
function subscribeMotion(callback: () => void) {
  const m = window.matchMedia('(prefers-reduced-motion: reduce)'),
    f = document.querySelector('.infinity-galaxy[data-motion]'),
    o = new MutationObserver(callback);
  m.addEventListener('change', callback);
  if (f) o.observe(f, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    m.removeEventListener('change', callback);
    o.disconnect();
  };
}
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
export function PicnicRailway({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [s, act] = useReducer(shunt, fresh),
    [progress, setProgress] = useState<{ key: unknown; value: number }>({
      key: null,
      value: 0,
    });
  const c = railwayCopy(locale),
    id = useId(),
    root = useRef<HTMLElement>(null),
    svg = useRef<SVGSVGElement>(null),
    h2 = useRef<HTMLHeadingElement>(null),
    focus = useRef<string | null>(null);
  const drag = useRef<{
    id: number;
    kind: 'lever' | 'engine' | 'hook';
    start: Point;
    offset: Point;
    distance: number;
  } | null>(null);
  const animate = useSyncExternalStore(
      subscribeMotion,
      allowMotion,
      () => false,
    ),
    outdoors = s.phase === 'meadow' || s.phase === 'picnic',
    key = s.moving ?? (s.phase === 'meadow' ? s.meadowStop : null);
  const t = key !== null && key === progress.key ? progress.value : 0,
    distance = s.moving
      ? s.moving.from + (s.moving.to - s.moving.from) * t
      : s.distance;
  const mx = 410 - (277 / 3) * (s.meadowStop + t),
    poseAt = (i: number): Pose =>
      outdoors
        ? { x: mx + wheelbase * i, y: 275, angle: 0 }
        : position(s.side, distance + i * wheelbase);
  const engine = poseAt(0),
    train = [engine, ...s.order.map((_, i) => poseAt(i + 1))],
    joined = canCouple(s),
    canDrop = canRelease(s);
  const rear = hitch(train.at(-1) ?? engine, 'rear'),
    hookPoint = joined ? rear : hitch(poseAt(s.order.length), 'front');
  useLayoutEffect(() => {
    h2.current?.focus();
  }, []);
  useLayoutEffect(() => {
    if (s.moving || !focus.current) return;
    const job = focus.current;
    focus.current = null;
    const target =
      job === 'arrive'
        ? s.at === 'station'
          ? s.phase === 'ready'
            ? '[data-rail-action="depart"]'
            : 'button[data-rail-switch]'
          : joined
            ? '[data-rail-action="couple"]'
            : canDrop
              ? '[data-rail-action="release"]'
              : '[data-rail-action="forward"]'
        : job === 'meadow'
          ? s.phase === 'picnic'
            ? '[data-rail-action="replay"]'
            : '[data-rail-action="next"]'
          : job;
    root.current?.querySelector<HTMLElement>(target)?.focus();
  }, [s, joined, canDrop]);
  useEffect(() => {
    const moving = s.moving;
    if (!moving && s.phase !== 'meadow') return;
    if (!moving && !animate) return;
    const end = () => {
      if (
        !moving &&
        document.activeElement?.matches('[data-rail-action="next"]')
      )
        focus.current = 'meadow';
      act({ type: moving ? 'settle' : 'next' });
    };
    if (!animate) {
      const timeout = window.setTimeout(end, 160);
      return () => window.clearTimeout(timeout);
    }
    let raf = 0;
    const begin = performance.now(),
      duration = moving
        ? Math.max(240, Math.abs(moving.to - moving.from) * 2.1)
        : 900;
    function tick(now: number) {
      const value = Math.max(0, Math.min(1, (now - begin) / duration));
      setProgress({ key, value });
      if (value < 1) raf = requestAnimationFrame(tick);
      else end();
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [s.moving, s.phase, animate, key]);
  function aim(side: Siding, from: HTMLButtonElement | null) {
    focus.current = from ? '[data-rail-action="back"]' : null;
    act({ type: 'switch', side });
  }
  function drive(type: 'back' | 'forward', from: HTMLButtonElement | null) {
    focus.current = from ? 'arrive' : null;
    act({ type });
  }
  function couple(from: HTMLButtonElement | null) {
    focus.current = from
      ? joined
        ? '[data-rail-action="forward"]'
        : s.at === 'siding'
          ? '[data-rail-action="forward"]'
          : '[data-rail-action="back"]'
      : null;
    act({ type: 'couple' });
  }
  function release(from: HTMLButtonElement | null) {
    focus.current = from && canDrop ? '[data-rail-action="forward"]' : null;
    act({ type: 'release' });
  }
  function xy(e: PointerEvent<HTMLButtonElement>) {
    const m = svg.current?.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function startDrag(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || s.moving || outdoors) return;
    const p = xy(e);
    if (!p) return;
    const lever = s.at === 'station' && Math.hypot(p.x - 273, p.y - 249) < 32,
      hook =
        (joined || canDrop) &&
        Math.hypot(p.x - hookPoint.x, p.y - hookPoint.y) < 14;
    if (
      !lever &&
      !hook &&
      (Math.abs(p.x - engine.x) > 34 ||
        p.y < engine.y - 49 ||
        p.y > engine.y + 13)
    )
      return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      kind: lever ? 'lever' : hook ? 'hook' : 'engine',
      start: p,
      offset: { x: p.x - engine.x, y: p.y - engine.y },
      distance: s.distance,
    };
  }
  function moveDrag(
    e: PointerEvent<HTMLButtonElement>,
    releasePointer = false,
  ) {
    const d = drag.current,
      p = xy(e);
    if (!d || d.id !== e.pointerId || !p) return;
    if (d.kind === 'engine') {
      const desired = closestDistance(s.side, {
        x: p.x - d.offset.x,
        y: p.y - d.offset.y,
      });
      if (Math.hypot(p.x - d.start.x, p.y - d.start.y) > 2)
        act({
          type: 'place',
          distance:
            releasePointer && Math.abs(desired - endOfTravel(s)) < 10
              ? endOfTravel(s)
              : desired,
        });
    } else if (releasePointer && d.kind === 'lever') {
      const delta = p.y - d.start.y;
      aim(
        Math.abs(delta) > 6
          ? delta < 0
            ? 'berries'
            : 'tea'
          : s.side === 'berries'
            ? 'tea'
            : 'berries',
        null,
      );
    } else if (
      releasePointer &&
      d.kind === 'hook' &&
      Math.hypot(p.x - d.start.x, p.y - d.start.y) < 12
    ) {
      if (joined) couple(null);
      else if (canDrop) release(null);
    }
    if (releasePointer) drag.current = null;
  }
  function handleKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (s.moving) return;
    if (e.key === 'ArrowRight' && s.at !== 'siding') {
      e.preventDefault();
      drive('back', e.currentTarget);
    } else if (e.key === 'ArrowLeft' && s.at !== 'station') {
      e.preventDefault();
      drive('forward', e.currentTarget);
    } else if (
      (e.key === 'ArrowUp' || e.key === 'ArrowDown') &&
      s.at === 'station'
    ) {
      e.preventDefault();
      aim(e.key === 'ArrowUp' ? 'berries' : 'tea', e.currentTarget);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      couple(e.currentTarget);
    }
  }
  const feedback = s.feedback;
  const note = outdoors
    ? s.phase === 'picnic'
      ? c.finish
      : c.trip
    : s.moving
      ? c.moving
      : s.phase === 'ready'
        ? c.ready
        : feedback === 'home'
          ? s.order.length
            ? c.again
            : c.start
          : c[feedback];
  const cue = outdoors
    ? ''
    : s.phase === 'ready'
      ? 'depart'
      : s.moving
        ? ''
        : feedback === 'start' || (feedback === 'home' && s.at === 'station')
          ? 'switch'
          : s.at !== 'siding'
            ? 'back'
            : joined
              ? 'couple'
              : 'forward';
  return (
    <section
      ref={root}
      className="picnic-railway"
      data-picnic-railway=""
      data-rail-phase={s.phase}
      data-rail-at={s.at}
      data-rail-switch={s.side}
      data-rail-order={s.order.join(',')}
      data-rail-feedback={feedback}
      data-rail-meadow-stop={s.meadowStop}
      data-rail-distance={distance}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="rail-head">
        <h2 ref={h2} id={id} tabIndex={-1}>
          {outdoors ? c.ending : c.title}
        </h2>
        <Button
          data-rail-action="home"
          className="rail-home"
          press={onHome}
          aria-label={c.home}
        >
          <Icon kind="home" />
          <span>{c.home}</span>
        </Button>
      </header>
      <div className="rail-picture">
        <img
          src={outdoors ? meadow : yard}
          alt=""
          draggable={false}
          data-rail-art=""
        />
        <svg
          viewBox="0 0 600 400"
          ref={svg}
          className="rail-overlay"
          data-rail-scene=""
          aria-hidden="true"
        >
          {outdoors ? <MeadowTrack /> : <YardTrack side={s.side} />}
          {!outdoors &&
            sidings.map((side) => {
              const load = s.parked[side];
              return load ? (
                <Car
                  key={side}
                  p={position(side, dock(side))}
                  load={load}
                  parked={side}
                  attached={false}
                />
              ) : null;
            })}
          <Car p={engine} spin={outdoors ? mx * 5 : distance * 5} />
          {s.order.map((load, i) => (
            <Car
              key={load}
              p={poseAt(i + 1)}
              load={load}
              attached
              spin={outdoors ? mx * 5 : distance * 5}
            />
          ))}
          {s.order.map((load, i) => (
            <Link key={load} a={poseAt(i)} b={poseAt(i + 1)} index={i} />
          ))}
          {!outdoors &&
            !s.moving &&
            (joined || (canDrop && feedback === 'joined')) && (
              <HookDetail p={hookPoint} closed={!joined} />
            )}
        </svg>
        {!outdoors && (
          <button
            type="button"
            className="rail-touch"
            data-rail-control=""
            aria-label={c.control}
            onKeyDown={handleKey}
            onPointerDown={startDrag}
            onPointerMove={(e) => moveDrag(e)}
            onPointerUp={(e) => moveDrag(e, true)}
            onPointerCancel={(e) => {
              const d = drag.current;
              if (d?.id === e.pointerId) {
                drag.current = null;
                if (d.kind === 'engine')
                  act({ type: 'place', distance: d.distance });
              }
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          />
        )}
      </div>
      <div className="rail-note">
        {!outdoors &&
          [
            c.needBay,
            c.remote,
            c.contact,
            c.switched,
            c.again,
            c.ready,
            c.released,
            c.park,
            c.start,
            c.empty,
            c.joined,
          ].map((msg) => (
            <span key={msg} aria-hidden="true">
              {msg}
            </span>
          ))}
        <p aria-live="polite">{note}</p>
      </div>
      {!outdoors ? (
        <div className="rail-tools">
          <div className="rail-switches" data-rail-cue={cue === 'switch'}>
            {sidings.map((side) => (
              <Button
                key={side}
                data-rail-switch={side}
                aria-pressed={s.side === side}
                disabled={s.at !== 'station' || !!s.moving}
                press={(from) => aim(side, from)}
              >
                <Icon kind={side} />
                <span>{c[side]}</span>
              </Button>
            ))}
          </div>
          <div className="rail-driving">
            {(['forward', 'back'] as const).map((type) => (
              <Button
                key={type}
                data-rail-action={type}
                data-rail-cue={cue === type}
                disabled={
                  !!s.moving ||
                  (type === 'back' ? s.at === 'siding' : s.at === 'station')
                }
                press={(from) => drive(type, from)}
              >
                <Icon kind={type} />
                {c[type]}
              </Button>
            ))}
          </div>
          <div className="rail-hooks">
            <Button
              data-rail-action="couple"
              data-rail-cue={cue === 'couple'}
              disabled={!!s.moving}
              press={couple}
            >
              <Icon kind="couple" />
              {c.couple}
            </Button>
            <Button
              data-rail-action="release"
              disabled={!!s.moving || !s.order.length}
              press={release}
            >
              <Icon kind="release" />
              {c.release}
            </Button>
          </div>
          {s.order.length === 2 && (
            <Button
              data-rail-action="depart"
              disabled={s.phase !== 'ready'}
              data-rail-cue={cue === 'depart'}
              press={(from) => {
                focus.current = from ? 'meadow' : null;
                act({ type: 'depart' });
              }}
            >
              <Icon kind="depart" />
              {c.depart}
            </Button>
          )}
        </div>
      ) : (
        <div className="rail-tools">
          {s.phase === 'meadow' ? (
            <Button
              data-rail-action="next"
              press={(from) => {
                focus.current = from ? 'meadow' : null;
                act({ type: 'next' });
              }}
            >
              <Icon kind="next" />
              {c.next}
            </Button>
          ) : (
            <Button
              data-rail-action="replay"
              press={(from) => {
                focus.current = from ? 'h2' : null;
                act({ type: 'replay' });
              }}
            >
              <Icon kind="replay" />
              {c.replay}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
