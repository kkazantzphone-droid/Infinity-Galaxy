import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { clickWheel, counted, emptyCounter } from './wheels';
import type { WheelSize, Wheels } from './wheels';
import { counterCopy } from './copy';
import art from './observatory.webp';
import { CounterArt } from './CounterArt';
import { driveAngle, driveCount } from './movement';
import './counter.css';
function Lights({ amount }: { amount: number }) {
  return (
    <span className="asta-lights" aria-hidden="true">
      {Array.from({ length: amount }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}
function Display({
  w,
  size,
  open,
}: {
  w: Wheels;
  size: WheelSize;
  open: boolean;
}) {
  return (
    <div className="asta-display">
      {Array.from({ length: w.lanterns }, (_, i) => (
        <span className="asta-lantern" key={i}>
          {open ? (
            <Lights amount={size} />
          ) : (
            <span className="asta-shut" aria-hidden="true" />
          )}
        </span>
      ))}
      <Lights amount={w.flashes} />
    </div>
  );
}
export function FireflyCounter({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = counterCopy(locale),
    [w, setW] = useState<Wheels>(emptyCounter),
    [kept, setKept] = useState<Wheels[]>([]),
    [choice, setChoice] = useState(0),
    [miss, setMiss] = useState(false),
    [opened, setOpened] = useState([false, false]);
  const [heldAngle, setHeldAngle] = useState<number | null>(null);
  const track = useRef<{
    id: number;
    lastBearing: number;
    angle: number;
    start: Wheels;
    x: number;
    y: number;
    moved: boolean;
    knob: boolean;
  } | null>(null);
  const afterDrag = useRef(false);
  const done = kept.length === 2,
    size: WheelSize = kept.length ? 5 : 3,
    targets = kept.length ? [7, 11] : [4, 7],
    target = targets[choice] ?? 7;
  function turn(direction: -1 | 1) {
    setW((prev) => clickWheel(prev, size, direction));
    setMiss(false);
  }
  function bearing(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget,
      point = svg.createSVGPoint(),
      matrix = svg.getScreenCTM();
    if (!matrix) return 0;
    point.x = e.clientX;
    point.y = e.clientY;
    const p = point.matrixTransform(matrix.inverse());
    return Math.atan2(p.y - 63, p.x - 61);
  }
  function begin(e: PointerEvent<SVGSVGElement>) {
    if (
      track.current ||
      !e.isPrimary ||
      e.button !== 0 ||
      !(e.target instanceof Element)
    )
      return;
    const knob = Boolean(e.target.closest('[data-asta-grip]'));
    if (!knob && !e.target.closest('[data-asta-rim]')) return;
    e.preventDefault();
    track.current = {
      id: e.pointerId,
      lastBearing: bearing(e),
      angle: driveAngle(counted(w, size), size),
      start: w,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      knob,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.pointerType === 'touch') afterDrag.current = true;
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = track.current;
    if (!d || d.id !== e.pointerId) return;
    const current = bearing(e),
      delta = current - d.lastBearing;
    d.lastBearing = current;
    const max = 5 * size - 1;
    d.angle = Math.max(
      0,
      Math.min(
        driveAngle(max, size),
        d.angle +
          (Math.atan2(Math.sin(delta), Math.cos(delta)) * 180) / Math.PI,
      ),
    );
    d.moved ||= Math.hypot(e.clientX - d.x, e.clientY - d.y) > 3;
    if (!d.moved) return;
    setHeldAngle(d.angle);
    const start = counted(d.start, size),
      change = driveCount(d.angle, size) - start;
    const count = start + Math.trunc(change + Math.sign(change) * 1e-8);
    setW({ lanterns: Math.floor(count / size), flashes: count % size });
    setMiss(false);
  }
  function release(e: PointerEvent<SVGSVGElement>, cancelled: boolean) {
    const d = track.current;
    if (!d || d.id !== e.pointerId) return;
    if (cancelled) setW(d.start);
    else {
      move(e);
      if (
        !d.moved &&
        d.knob &&
        document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest('[data-asta-grip]')
      )
        turn(1);
    }
    track.current = null;
    setHeldAngle(null);
  }
  function keep() {
    if (counted(w, size) !== target) {
      setMiss(true);
      return;
    }
    setKept([...kept, w]);
    setChoice(0);
    setW(emptyCounter);
    setMiss(false);
  }
  return (
    <section
      className="asta"
      data-firefly-counter=""
      lang={locale}
      data-stage={kept.length}
      data-wheels={w.lanterns + ',' + w.flashes}
      onTouchEnd={(e) => {
        if (!afterDrag.current) return;
        const b =
            e.target instanceof Element ? e.target.closest('button') : null,
          touch = e.changedTouches[0];
        if (
          !b ||
          !touch ||
          e.touches.length ||
          !b.contains(document.elementFromPoint(touch.clientX, touch.clientY))
        )
          return;
        afterDrag.current = false;
        e.preventDefault();
        b.click();
      }}
    >
      <header>
        <img src={art} alt="" />
        <h2>{t.title}</h2>
        <button aria-label={t.home} data-asta-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {!done && (
        <>
          <div className="asta-swarms">
            {targets.map((n, i) => (
              <button
                key={i}
                data-swarm={i}
                aria-label={t.choose + ' ' + n}
                aria-pressed={i === choice}
                onClick={() => {
                  setChoice(i);
                  setMiss(false);
                }}
              >
                <Lights amount={n} />
              </button>
            ))}
          </div>
          <svg
            className="asta-wheel"
            data-asta-field=""
            viewBox="-50 -8 229 128"
            aria-label={t.title}
            onPointerDown={begin}
            onPointerMove={move}
            onPointerUp={(e) => release(e, false)}
            onPointerCancel={(e) => release(e, true)}
            onLostPointerCapture={(e) => release(e, true)}
          >
            <CounterArt
              angle={heldAngle ?? driveAngle(counted(w, size), size)}
              size={size}
              cue={heldAngle === null && counted(w, size) === 0}
              label={t.right}
              onKey={(e) => {
                if (!['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key))
                  return;
                e.preventDefault();
                turn(e.key === 'ArrowLeft' ? -1 : 1);
              }}
            />
          </svg>
          <Display w={w} size={size} open={true} />
          <div className="asta-tools">
            <button data-back="" aria-label={t.left} onClick={() => turn(-1)}>
              ↶
            </button>
            <button data-next="" aria-label={t.right} onClick={() => turn(1)}>
              ↷
            </button>
            <button data-keep="" aria-label={t.keep} onClick={keep}>
              🌙 ✓
            </button>
          </div>
        </>
      )}
      {done && (
        <div className="asta-records">
          {kept.map((v, i) => (
            <button
              key={i}
              data-record={v.lanterns + ',' + v.flashes}
              aria-label={t.open + ' ' + (i + 1)}
              aria-pressed={opened[i]}
              onClick={() =>
                setOpened(opened.map((s, j) => (j === i ? !s : s)))
              }
            >
              <Display w={v} size={i === 0 ? 3 : 5} open={opened[i] ?? false} />
            </button>
          ))}
        </div>
      )}
      <p role="status">{done ? t.end : miss ? t.miss : t.start}</p>
      {done && (
        <button
          data-asta-replay=""
          aria-label={t.again}
          onClick={() => {
            setW(emptyCounter);
            setKept([]);
            setChoice(0);
            setMiss(false);
            setOpened([false, false]);
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
