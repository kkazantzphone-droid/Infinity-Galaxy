import { useLayoutEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  atHome,
  atFestival,
  carry,
  nextCarry,
  stands,
  type Tower,
  type Stand,
} from './tower';
import { bellCopy } from './copy';
import art from './festival.webp';
import './bells.css';
type BellGesture = {
  pointer: number;
  from: Stand;
  size: number;
  x: number;
  y: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  moving: boolean;
  prior: Stand | null;
  retry: boolean;
};
type MovingBell = {
  from: Stand;
  size: number;
  x: number;
  y: number;
  width: number;
  height: number;
};
type BellPointer = PointerEvent<HTMLButtonElement>;
export function BellTower({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const c = bellCopy(locale);
  const [bells, setBells] = useState<Tower>(atHome);
  const [arrivals, setArrivals] = useState<Tower>(atHome);
  const [source, pick] = useState<Stand | null>(null);
  const [retry, setRetry] = useState(false);
  const [moving, setMoving] = useState<MovingBell | null>(null);
  const done = atFestival(bells);
  const cue = nextCarry(bells);
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
  const scene = useRef<HTMLDivElement>(null),
    gesture = useRef<BellGesture | null>(null),
    handledPointer = useRef<number | null>(null);
  useLayoutEffect(() => {
    (done ? replay : first).current?.focus({ preventScroll: true });
  }, [done]);
  function tap(id: Stand) {
    if (source === null) {
      setRetry(!bells.includes(id));
      if (bells.includes(id)) pick(id);
      return;
    }
    if (source === id) {
      pick(null);
      setRetry(false);
      return;
    }
    place(source, id);
  }
  function place(from: Stand, id: Stand) {
    const moved = carry(bells, from, id);
    setRetry(moved === bells);
    if (moved !== bells) {
      if (id === 2) {
        const stamps: [Stand, Stand, Stand] = [...arrivals];
        stamps[bells.indexOf(from)] = from;
        setArrivals(stamps);
      }
      setBells(moved);
      pick(null);
    } else {
      pick(from);
    }
    return moved !== bells;
  }
  function standAt(x: number, y: number): Stand | null {
    const target = document
      .elementFromPoint(x, y)
      ?.closest<HTMLButtonElement>('button[data-stand]');
    if (!target || !scene.current?.contains(target)) return null;
    return stands.find((id) => String(id) === target.dataset.stand) ?? null;
  }
  function start(e: BellPointer, from: Stand) {
    if (!e.isPrimary || e.button !== 0 || gesture.current || done) return;
    const size = bells.indexOf(from),
      rect = e.currentTarget
        .querySelector<HTMLElement>('.mallow-pile i')
        ?.getBoundingClientRect();
    const onBell =
      rect &&
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    handledPointer.current = null;
    gesture.current = {
      pointer: e.pointerId,
      from,
      size,
      x: e.clientX,
      y: e.clientY,
      width: rect?.width ?? 0,
      height: rect?.height ?? 0,
      offsetX: onBell ? rect.left + rect.width / 2 - e.clientX : 0,
      offsetY: onBell ? rect.top + rect.height / 2 - e.clientY : 0,
      moving: false,
      prior: source,
      retry,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: BellPointer) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    if (!g.moving) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
      g.moving = true;
      if (g.size >= 0 && (g.prior === null || g.prior === g.from)) {
        pick(g.from);
        setRetry(false);
      }
    }
    if (g.size < 0 || (g.prior !== null && g.prior !== g.from)) return;
    const frame = scene.current?.getBoundingClientRect();
    if (!frame) return;
    const x = Math.max(
      g.width / 2,
      Math.min(frame.width - g.width / 2, e.clientX - frame.left + g.offsetX),
    );
    const y = Math.max(
      g.height / 2,
      Math.min(frame.height - g.height / 2, e.clientY - frame.top + g.offsetY),
    );
    setMoving({
      from: g.from,
      size: g.size,
      x,
      y,
      width: g.width,
      height: g.height,
    });
  }
  function end(e: BellPointer) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    move(e);
    const target = standAt(e.clientX, e.clientY);
    gesture.current = null;
    handledPointer.current = e.pointerId;
    setMoving(null);
    if (!g.moving) {
      if (target === g.from) tap(g.from);
      return;
    }
    if (g.size < 0 || (g.prior !== null && g.prior !== g.from)) return;
    if (target === null) {
      pick(g.from);
      setRetry(false);
      return;
    }
    if (target === g.from) {
      pick(null);
      setRetry(false);
      return;
    }
    const focusStand = place(g.from, target) ? target : g.from;
    scene.current
      ?.querySelector<HTMLButtonElement>('[data-stand="' + focusStand + '"]')
      ?.focus({ preventScroll: true });
  }
  function cancel(e: BellPointer) {
    const g = gesture.current;
    if (!g || g.pointer !== e.pointerId) return;
    gesture.current = null;
    handledPointer.current = e.pointerId;
    setMoving(null);
    if (g.moving) {
      pick(g.prior);
      setRetry(g.retry);
    }
  }
  return (
    <section
      className="mallow-bells"
      data-bell-tower=""
      data-tower={bells.join('')}
      data-held={source ?? ''}
      lang={locale}
    >
      <header>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-bell-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      <div ref={scene} className="mallow-scene">
        <img src={art} alt="" />
        <div className="mallow-stands">
          {stands.map((id) => {
            const top = bells.indexOf(id);
            return (
              <button
                key={id}
                ref={id === 0 ? first : undefined}
                data-stand={id}
                aria-label={
                  c.stands[id] + ' · ' + (top < 0 ? c.empty : c.bells[top])
                }
                disabled={done}
                aria-pressed={source === id}
                data-cue={
                  source === null
                    ? cue?.[0] === id
                    : cue?.[0] === source
                      ? cue[1] === id
                      : source !== id && carry(bells, source, id) !== bells
                }
                onClick={(e) => {
                  // A pointer release has already handled this physical contact.
                  // Keyboard and assistive activation still use the native button.
                  const native = e.nativeEvent;
                  if (
                    e.detail > 0 &&
                    handledPointer.current !== null &&
                    (!('pointerId' in native) ||
                      native.pointerId === handledPointer.current)
                  ) {
                    handledPointer.current = null;
                    return;
                  }
                  tap(id);
                }}
                onPointerDown={(e) => start(e, id)}
                onPointerMove={move}
                onPointerUp={end}
                onPointerCancel={cancel}
                onLostPointerCapture={cancel}
                onTouchEnd={(e) => e.preventDefault()}
              >
                <span aria-hidden="true" className="mallow-pile">
                  {stands
                    .filter((size) => bells[size] === id)
                    .map((size) => (
                      <i
                        key={size}
                        data-size={size}
                        data-lifted={source === id && top === size}
                        data-in-flight={
                          (moving?.from === id && moving.size === size) ||
                          undefined
                        }
                      />
                    ))}
                </span>
                <span aria-hidden="true" className="mallow-landmark">
                  {['🌼', '🌊', '🎪'][id]}
                </span>
              </button>
            );
          })}
        </div>
        {moving && (
          <i
            aria-hidden="true"
            className="mallow-carried"
            data-bell-carried=""
            data-size={moving.size}
            style={{
              width: moving.width,
              height: moving.height,
              left: moving.x,
              top: moving.y,
            }}
          />
        )}
        {done && (
          <div
            className="mallow-music"
            data-arrivals={arrivals.join('')}
            aria-label={arrivals
              .map((from, size) => c.bells[size] + ' · ' + c.stands[from])
              .join(', ')}
          >
            {stands.map((size) => (
              <span key={size} data-size={size} aria-hidden="true">
                {arrivals[size] === 0 ? '🌼' : '🌊'}
                <b>♫</b>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="mallow-status">
        <p role="status">
          {done ? c.end : retry ? c.retry : source === null ? c.pick : c.set}
        </p>
        {[c.pick, c.set, c.retry, c.end].map((message) => (
          <span key={message} aria-hidden="true">
            {message}
          </span>
        ))}
      </div>
      {done && (
        <button
          ref={replay}
          data-bell-replay=""
          onClick={() => {
            setBells(atHome);
            setArrivals(atHome);
            pick(null);
            setRetry(false);
          }}
        >
          ↻ {c.again}
        </button>
      )}
    </section>
  );
}
