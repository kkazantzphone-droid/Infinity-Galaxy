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
import { combOrigin, dance, launch, lengthen, opening, turn } from './dances';
import type { Flower, Point, Trip } from './dances';
import { Bee, Comb, Pollen } from './Wax';
import { waggleCopy } from './copy';
import meadowArt from './meadow.webp';
import hiveArt from './hive.webp';
import './waggle-dance.css';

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
  | 'left'
  | 'right'
  | 'shorter'
  | 'longer'
  | 'send'
  | 'next'
  | 'again'
  | 'collect'
  | 'open'
  | 'replay'
  | Flower;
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
      {kind === 'cornflower' || kind === 'poppy' ? (
        <g transform="scale(.82)">
          <Pollen kind={kind} />
        </g>
      ) : kind === 'home' ? (
        <path d="m-13 -8 8 -3 10 4 8 -4v22l-8 3-10 -4-8 3Zm8 -3v21M5 -7v21" />
      ) : kind === 'left' || kind === 'right' ? (
        <g transform={kind === 'right' ? 'scale(-1 1)' : undefined}>
          <path d="M7 11Q12 -8 -9 -8m5 -6 -7 6 7 6" strokeWidth="3" />
        </g>
      ) : kind === 'longer' || kind === 'shorter' ? (
        <>
          <path
            d="M-10 8 11 -9"
            stroke="#bea977"
            strokeWidth="2"
            strokeDasharray="2 4"
          />
          <path
            d={
              kind === 'shorter'
                ? 'M-10 8 -2 1m7 1 -8 0 0 -7'
                : 'M-10 8 12 -10m-9 0h9v9'
            }
            strokeWidth="3"
          />
          <circle cx="-10" cy="8" r="2.7" fill="#edc56e" />
        </>
      ) : kind === 'again' || kind === 'replay' ? (
        <path d="M-11 0a11 11 0 1 1 2 9M-12 -7v8h8" />
      ) : kind === 'collect' ? (
        <>
          <circle cx="-5" cy="2" r="7" fill="#e2b55c" />
          <path d="M3 9h9V-5m-6 4 6 -6 4 6" />
        </>
      ) : kind === 'open' ? (
        <>
          <path d="m-13 12 1 -11q0 -13 12 -13T12 1l2 11Z" fill="#cfa464" />
          <path d="M-9 -3h18M-11 3h7m8 0h8M-3 12V6q3 -6 6 0v6" />
        </>
      ) : kind === 'send' ? (
        <Bee p={{ x: 0, y: 4 }} angle={-12} scale={0.72} />
      ) : (
        <path d="m-8 -10 17 10 -17 10Z" fill="currentColor" />
      )}
    </svg>
  );
}
const mix = (p: Point, q: Point, t: number): Point => ({
  x: p.x + (q.x - p.x) * t,
  y: p.y + (q.y - p.y) * t,
});
function Recruitment({
  trip,
  fraction,
  returning,
  load,
  reel = false,
}: {
  trip: Trip;
  fraction: number;
  returning: boolean;
  load: Flower | null;
  reel?: boolean;
}) {
  const pos = mix(launch, trip.end, fraction),
    angle =
      (Math.atan2(trip.vector.y, trip.vector.x) * 180) / Math.PI +
      (returning ? 180 : 0),
    a = (angle * Math.PI) / 180;
  return (
    <g>
      {reel && (
        <line
          data-waggle-recording=""
          x1={launch.x}
          y1={launch.y}
          x2={trip.end.x}
          y2={trip.end.y}
          stroke="#6b603f"
          strokeWidth="3.5"
          strokeDasharray="3 7"
        />
      )}
      <line
        data-waggle-flight={reel ? undefined : ''}
        x1={launch.x}
        y1={launch.y}
        x2={pos.x}
        y2={pos.y}
        stroke="#6e603f"
        strokeWidth="5.6"
        strokeLinecap="round"
      />
      <line
        x1={launch.x}
        y1={launch.y}
        x2={pos.x}
        y2={pos.y}
        stroke="#ffe29a"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray="3 6"
      />
      {[-1, 1].map((side) => {
        const offset = Math.min(1, fraction * 7);
        return (
          <Bee
            key={side}
            p={{
              x: pos.x + (-15 * Math.cos(a) - side * 11 * Math.sin(a)) * offset,
              y: pos.y + (-15 * Math.sin(a) + side * 11 * Math.cos(a)) * offset,
            }}
            angle={angle}
            scale={0.53}
            load={load}
          />
        );
      })}
      <Bee
        p={pos}
        angle={angle}
        scale={0.77}
        load={load}
        mark={reel ? 'replay' : 'recruit'}
      />
    </g>
  );
}
function subscribe(callback: () => void) {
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
export function WaggleDance({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [s, act] = useReducer(dance, opening),
    [progress, setProgress] = useState<{ key: string; value: number }>({
      key: '',
      value: 0,
    });
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    comb = useRef<HTMLDivElement>(null),
    focus = useRef<boolean>(false),
    drag = useRef<{ id: number; start: Point } | null>(null);
  const c = waggleCopy(locale),
    id = useId(),
    animate = useSyncExternalStore(subscribe, allowMotion, () => false),
    phase = s.phase;
  const opened = phase === 'hive' || phase === 'replaying',
    busy = phase === 'flying' || phase === 'returning' || phase === 'replaying',
    key = phase + ':' + s.step + ':' + s.reel,
    t = key === progress.key ? progress.value : 0;
  const fraction = busy ? (s.step + (animate ? t : 0)) / 2 : 1,
    fly =
      phase === 'returning' ? 1 - fraction : phase === 'flying' ? fraction : 1,
    record = s.records[s.reel];
  useLayoutEffect(() => {
    heading.current?.focus();
  }, []);
  useLayoutEffect(() => {
    if (!focus.current) return;
    focus.current = false;
    const target = busy
      ? '[data-waggle-action="next"]'
      : phase === 'flower'
        ? '[data-waggle-action="collect"]'
        : phase === 'grass' || phase === 'known'
          ? '[data-waggle-action="again"]'
          : phase === 'ready'
            ? '[data-waggle-action="open"]'
            : phase === 'hive'
              ? `button[data-waggle-replay="${s.reel}"]`
              : s === opening
                ? 'h2'
                : '[data-waggle-control]';
    root.current?.querySelector<HTMLElement>(target)?.focus();
  }, [s, busy, phase]);
  useEffect(() => {
    if (!busy || !animate) return;
    let raf = 0;
    const at = performance.now(),
      duration = phase === 'replaying' ? 620 : 530;
    function tick(now: number) {
      const value = Math.max(0, Math.min(1, (now - at) / duration));
      setProgress({ key, value });
      if (value === 1) {
        if (document.activeElement?.matches('[data-waggle-action="next"]'))
          focus.current = true;
        act({ type: 'next' });
      } else raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [busy, animate, phase, key]);
  function draw(p: Point) {
    act({ type: 'pose', run: p });
  }
  function adjust(k: 'left' | 'right' | 'shorter' | 'longer') {
    draw(
      k === 'left' || k === 'right'
        ? turn(s.run, k === 'right' ? 1 : -1)
        : lengthen(s.run, k === 'longer' ? 1 : -1),
    );
  }
  function loc(e: PointerEvent<HTMLButtonElement>) {
    const matrix = comb.current?.querySelector('svg')?.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    return { x: p.x - combOrigin.x, y: p.y - combOrigin.y };
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || phase !== 'dance') return;
    const p = loc(e);
    if (!p) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, start: s.run };
    if (Math.hypot(p.x, p.y) > 7) draw(p);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const p = loc(e);
    if (drag.current?.id === e.pointerId && p && Math.hypot(p.x, p.y) > 4)
      draw(p);
  }
  function action(
    type: 'send' | 'next' | 'again' | 'collect' | 'open' | 'replay',
    from: HTMLButtonElement | null,
  ) {
    focus.current = !!from;
    act({ type });
  }
  function keydown(e: KeyboardEvent<HTMLButtonElement>) {
    const a = (
      {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'longer',
        ArrowDown: 'shorter',
      } as const
    )[e.key as 'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown'];
    if (a) {
      e.preventDefault();
      adjust(a);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      action('send', e.currentTarget);
    }
  }
  const note =
    phase === 'hive'
      ? c.hive
      : phase === 'replaying'
        ? c.replaying
        : phase === 'flower'
          ? s.trip?.flower === 'cornflower'
            ? c.foundBlue
            : c.foundRed
          : phase === 'dance'
            ? s.records.length
              ? c.another
              : s.trip || s.run !== opening.run
                ? c.change
                : c.start
            : c[phase];
  const actionType = busy
    ? 'next'
    : phase === 'grass' || phase === 'known'
      ? 'again'
      : phase === 'flower'
        ? 'collect'
        : phase === 'ready'
          ? 'open'
          : phase === 'hive'
            ? 'replay'
            : 'send';
  return (
    <section
      className="waggle-dance"
      ref={root}
      data-waggle-dance=""
      data-waggle-phase={phase}
      data-waggle-count={s.records.length}
      data-waggle-order={s.records.map((r) => r.flower).join(',')}
      data-waggle-step={s.step}
      data-waggle-reel={s.reel}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="waggle-head">
        <h2 id={id} ref={heading} tabIndex={-1}>
          {opened ? c.ending : c.title}
        </h2>
        <Button
          className="waggle-home"
          data-waggle-action="home"
          press={onHome}
          aria-label={c.home}
        >
          <Icon kind="home" />
          <span>{c.home}</span>
        </Button>
      </header>
      <div className="waggle-picture">
        <img
          src={opened ? hiveArt : meadowArt}
          data-waggle-art=""
          alt=""
          draggable={false}
        />
        <svg
          className="waggle-overlay"
          viewBox="0 0 600 400"
          data-waggle-map={opened ? undefined : ''}
          aria-hidden="true"
        >
          {opened ? (
            s.records.map((r, i) => (
              <g
                key={r.flower}
                transform={`translate(${i ? 446 : 216} 190)`}
                data-waggle-cell={i}
              >
                <ellipse cy="15" rx="43" ry="15" fill="#75582f" opacity=".24" />
                <g transform="scale(2.42)">
                  <Pollen kind={r.flower} marked />
                </g>
              </g>
            ))
          ) : (
            <>
              {s.records.map((r, i) => (
                <g key={r.flower}>
                  <line
                    data-waggle-stored-route={r.flower}
                    x1={launch.x}
                    y1={launch.y}
                    x2={r.end.x}
                    y2={r.end.y}
                    stroke={r.flower === 'cornflower' ? '#565f91' : '#995942'}
                    strokeWidth="2.3"
                    strokeDasharray="4 7"
                  />
                  <g
                    data-waggle-home-pollen={r.flower}
                    transform={`translate(${i ? 325 : 276} 294) scale(.92)`}
                  >
                    <path
                      d="M-17 1Q0 -7 17 1l-3 11q-14 8 -28 0Z"
                      fill="#c69e61"
                      stroke="#745c3a"
                      strokeWidth="2"
                    />
                    <Pollen kind={r.flower} />
                  </g>
                </g>
              ))}
              {!s.trip || phase === 'dance' || phase === 'ready' ? (
                <Bee p={launch} angle={-24} scale={0.8} mark="recruit" />
              ) : (
                s.trip && (
                  <Recruitment
                    trip={s.trip}
                    fraction={fly}
                    returning={phase === 'returning'}
                    load={
                      phase === 'returning' || phase === 'flower'
                        ? s.trip.flower
                        : null
                    }
                  />
                )
              )}
              {s.trip &&
                phase === 'dance' &&
                !s.records.some(
                  (r) => r === s.trip || r.end === s.trip?.end,
                ) && (
                  <line
                    data-waggle-previous=""
                    x1={launch.x}
                    y1={launch.y}
                    x2={s.trip.end.x}
                    y2={s.trip.end.y}
                    stroke="#736e51"
                    strokeWidth="2.5"
                    strokeDasharray="2 7"
                  />
                )}
              {phase === 'grass' && s.trip && (
                <path
                  transform={`translate(${s.trip.end.x} ${s.trip.end.y + 9})`}
                  d="M-8 0 -12 -10 -4 -4 -5 -15 1 -6 5 -11 4 -2 12 -9 8 0Z"
                  fill="#63834c"
                  stroke="#455d34"
                  strokeWidth="1.3"
                />
              )}
            </>
          )}
        </svg>
      </div>
      {!opened ? (
        <div className="waggle-studio">
          <div className="waggle-comb" ref={comb}>
            <Comb
              run={s.run}
              fraction={phase === 'flying' ? fraction : 1}
              hint={s === opening}
            />
            {phase === 'dance' && (
              <button
                type="button"
                className="waggle-control"
                data-waggle-control=""
                aria-label={c.control}
                onKeyDown={keydown}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={(e) => {
                  move(e);
                  drag.current = null;
                }}
                onPointerCancel={(e) => {
                  const d = drag.current;
                  if (d?.id === e.pointerId) {
                    draw(d.start);
                    drag.current = null;
                  }
                }}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
              />
            )}
          </div>
          <div className="waggle-instruments">
            {phase === 'dance' &&
              (['left', 'right', 'shorter', 'longer'] as const).map((k) => (
                <Button
                  key={k}
                  data-waggle-action={k}
                  press={() => adjust(k)}
                  aria-label={c[k]}
                  title={c[k]}
                >
                  <Icon kind={k} />
                  <span>{c[k]}</span>
                </Button>
              ))}
            {phase !== 'dance' && s.records.length > 0 && (
              <div className="waggle-pouch">
                {s.records.map((r) => (
                  <svg
                    key={r.flower}
                    viewBox="-20 -20 40 40"
                    aria-label={c[r.flower]}
                    role="img"
                  >
                    <Pollen kind={r.flower} marked />
                  </svg>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        record && (
          <div className="waggle-memories">
            <div className="waggle-reels">
              {s.records.map((r, i) => (
                <Button
                  key={r.flower}
                  data-waggle-replay={i}
                  aria-pressed={i === s.reel}
                  aria-label={c.watch + ' · ' + c[r.flower]}
                  press={(from) => {
                    focus.current = !!from;
                    act({ type: 'reel', index: i });
                  }}
                >
                  <Icon kind={r.flower} />
                  <span>{c[r.flower]}</span>
                </Button>
              ))}
            </div>
            <div className="waggle-film">
              <Comb
                run={record.vector}
                fraction={phase === 'replaying' ? fraction : 1}
                replay
              />
              <svg
                data-waggle-replay-map=""
                viewBox="0 0 600 400"
                aria-hidden="true"
              >
                <image href={meadowArt} width="600" height="400" />
                <Recruitment
                  trip={record}
                  fraction={phase === 'replaying' ? fraction : 1}
                  returning={false}
                  reel
                  load={phase === 'hive' ? record.flower : null}
                />
              </svg>
            </div>
          </div>
        )
      )}
      <div className="waggle-note">
        {!opened &&
          [
            c.start,
            c.change,
            c.another,
            c.grass,
            c.known,
            c.foundBlue,
            c.foundRed,
          ].map((v) => (
            <span key={v} aria-hidden="true">
              {v}
            </span>
          ))}
        <p aria-live="polite">{note}</p>
      </div>
      <div className="waggle-actions">
        <Button
          data-waggle-action={actionType}
          data-waggle-cue={actionType !== 'send' || s.run !== opening.run}
          press={(from) => action(actionType, from)}
        >
          <Icon kind={actionType} />
          {c[actionType]}
        </Button>
      </div>
    </section>
  );
}
