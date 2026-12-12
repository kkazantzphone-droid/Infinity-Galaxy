import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { clickWheel, counted, emptyCounter } from './wheels';
import type { WheelSize, Wheels } from './wheels';
import { counterCopy } from './copy';
import art from './observatory.webp';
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
          {open ? <Lights amount={size} /> : <span aria-hidden="true">🏮</span>}
        </span>
      ))}
      <Lights amount={w.flashes} />
    </div>
  );
}
function Wheel({ w, size }: { w: Wheels; size: WheelSize }) {
  return (
    <>
      <circle
        cx="61"
        cy="63"
        r="44"
        fill="#ad7845"
        stroke="#f1c97e"
        strokeWidth="4"
      />
      <g transform={`rotate(${(w.flashes * 360) / size} 61 63)`}>
        {Array.from({ length: size }, (_, i) => (
          <g key={i} transform={`rotate(${(i * 360) / size} 61 63)`}>
            <circle cx="61" cy="29" r="6" fill={i ? '#e1b172' : '#ffe66e'} />
          </g>
        ))}
        <path
          d="M61 65L64 32"
          stroke="#603b2c"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="99" cy="63" r="6" fill="#ffe895" />
      </g>
      <circle
        cx="144"
        cy="63"
        r="32"
        fill="#886345"
        stroke="#cda276"
        strokeWidth="3"
      />
      <g transform={`rotate(${w.lanterns * 72} 144 63)`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path
            key={a}
            transform={`rotate(${a} 144 63)`}
            d="M140 32v10h8V32"
            fill="#edc683"
          />
        ))}
        <path d="M144 63l-1-20" stroke="#ffe199" strokeWidth="5" />
      </g>
      <path d="M55 8h12l-6 10zM139 19h10l-5 9z" fill="#d0eddf" />
    </>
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
  const track = useRef<{ id: number; angle: number; carry: number } | null>(
      null,
    ),
    afterDrag = useRef(false);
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
  function move(e: PointerEvent<SVGSVGElement>) {
    const d = track.current;
    if (!d || d.id !== e.pointerId) return;
    const next = bearing(e),
      delta = next - d.angle;
    d.angle = next;
    d.carry += Math.atan2(Math.sin(delta), Math.cos(delta));
    const step = (2 * Math.PI) / size,
      n = Math.trunc(d.carry / step);
    d.carry -= step * n;
    for (let i = 0; i < Math.abs(n); i++) turn(n > 0 ? 1 : -1);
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
            viewBox="0 0 196 119"
            aria-hidden="true"
            onPointerDown={(e) => {
              if (track.current) return;
              track.current = { id: e.pointerId, angle: bearing(e), carry: 0 };
              e.currentTarget.setPointerCapture(e.pointerId);
              if (e.pointerType === 'touch') afterDrag.current = true;
            }}
            onPointerMove={move}
            onLostPointerCapture={() => {
              track.current = null;
            }}
          >
            <Wheel w={w} size={size} />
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
