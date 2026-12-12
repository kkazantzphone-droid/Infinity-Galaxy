import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { basketCopy } from './copy';
import { filledBasket, brakeBasket, pourBowl, turnBasket } from './spinner';
import type { Basket } from './spinner';
import art from './kitchen.webp';
import './basket.css';
function Leaves({
  round,
  angle,
  wet,
}: {
  round: number;
  angle: number;
  wet: number;
}) {
  return (
    <g transform={`rotate(${angle})`}>
      {[0, 72, 144, 216, 288].map((deg, i) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path
            d={
              round
                ? 'M0 6C-22 -8 -15 -19 -7 -19C-12 -30 3 -32 5 -25C17 -33 17 -16 13 -15Q20 -5 0 6'
                : 'M0 6Q-25 -9 -5 -31Q19 -12 0 6'
            }
            fill={round ? '#73977b' : '#9eb354'}
            stroke="#446a45"
            strokeWidth="1.5"
          />
          <path d="M0 5L-3 -18" stroke="#e6d58a" />
          {wet > i * 0.18 && (
            <ellipse cx="4" cy="-9" rx="2.7" ry="3.5" fill="#b5ecff" />
          )}
        </g>
      ))}
    </g>
  );
}
function Jar({ water }: { water: number }) {
  return (
    <g>
      <path
        d="M0 0H30L27 36H3Z"
        fill="#d2e7db"
        stroke="#b09b71"
        strokeWidth="2"
      />
      <rect
        x="5"
        y={33 - 29 * water}
        width="20"
        height={29 * water}
        fill="#589eb1"
      />
    </g>
  );
}
export function SpinningBasket({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = basketCopy(locale),
    [basket, setBasket] = useState(filledBasket(8)),
    [plates, setPlates] = useState<Basket[]>([]),
    [raised, setRaised] = useState([false, false]),
    [hint, setHint] = useState<'start' | 'moving' | 'wet'>('start');
  const drag = useRef<{ id: number; angle: number; carry: number } | null>(
      null,
    ),
    done = plates.length === 2,
    capacity = plates.length === 0 ? 8 : 10;
  const afterTouchTurn = useRef(false);
  function crank(push: number) {
    setBasket((b) => turnBasket(b, push));
    setHint('start');
  }
  function bearing(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.atan2(
      e.clientY - rect.top - rect.height / 2,
      e.clientX - rect.left - rect.width / 2,
    );
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const track = drag.current;
    if (!track || track.id !== e.pointerId) return;
    const next = bearing(e),
      delta = next - track.angle;
    track.angle = next;
    track.carry += Math.atan2(Math.sin(delta), Math.cos(delta));
    const steps = Math.trunc(track.carry / (Math.PI / 8));
    track.carry -= (steps * Math.PI) / 8;
    for (let i = 0; i < Math.abs(steps); i++) crank(Math.sign(steps) * 1.25);
  }
  function pour() {
    if (basket.speed !== 0) setHint('moving');
    else {
      setBasket(pourBowl);
      setHint('start');
    }
  }
  function serve() {
    if (
      basket.speed !== 0 ||
      basket.inBowl > 0 ||
      basket.poured < capacity * 0.5
    ) {
      setHint(basket.speed !== 0 ? 'moving' : 'wet');
      return;
    }
    setPlates([...plates, basket]);
    setBasket(filledBasket(10));
    setHint('start');
  }
  return (
    <section
      onTouchEnd={(e) => {
        if (!afterTouchTurn.current) return;
        const button =
          e.target instanceof Element ? e.target.closest('button') : null;
        const touch = e.changedTouches[0];
        if (
          !button ||
          !touch ||
          e.touches.length ||
          !button.contains(
            document.elementFromPoint(touch.clientX, touch.clientY),
          )
        )
          return;
        afterTouchTurn.current = false;
        e.preventDefault();
        button.click();
      }}
      className="runa"
      data-spinning-basket=""
      data-stage={plates.length}
      data-speed={basket.speed}
      data-bowl={basket.inBowl}
      lang={locale}
    >
      <header>
        <img src={art} alt="" />
        <h2>{t.title}</h2>
        <button data-runa-home="" aria-label={t.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      {!done && (
        <>
          <div className="runa-table">
            <svg
              className="runa-wheel"
              viewBox="-58 -58 116 116"
              aria-hidden="true"
              onPointerDown={(e) => {
                if (drag.current) return;
                if (e.pointerType === 'touch') afterTouchTurn.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { id: e.pointerId, angle: bearing(e), carry: 0 };
              }}
              onPointerMove={move}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
            >
              <circle r="55" fill="#d2c9a0" stroke="#9bc5bc" strokeWidth="3" />
              <circle
                r="50"
                fill="none"
                stroke="#4d9eb7"
                strokeWidth={(8 * basket.inBowl) / capacity}
              />
              <g transform={`rotate(${basket.angle})`}>
                <circle
                  r="43"
                  fill="#936a41"
                  stroke="#e5ba74"
                  strokeWidth="3"
                />
                <circle
                  r="37"
                  fill="none"
                  stroke="#573d32"
                  strokeWidth="5"
                  strokeDasharray="3 5"
                />
              </g>
              <Leaves
                round={plates.length}
                angle={basket.angle}
                wet={basket.onLeaves / capacity}
              />
              <g transform={`rotate(${basket.angle})`}>
                <path d="M0 0L34 -4" stroke="#ebbf76" strokeWidth="5" />
                <circle cx="34" cy="-4" r="6" fill="#914c2a" stroke="#e6b975" />
              </g>
            </svg>
            <svg className="runa-jar" viewBox="-2 -2 34 40" aria-hidden="true">
              <Jar water={basket.poured / capacity} />
              <path d="M-1 18H7" stroke="#733f3a" strokeWidth="2" />
            </svg>
          </div>
          <div className="runa-tools">
            {(
              [
                ['left', '↶', () => crank(-1.5)],
                ['right', '↷', () => crank(1.5)],
                ['coast', '➰', () => crank(0)],
                [
                  'brake',
                  '✋',
                  () => {
                    setBasket(brakeBasket);
                    setHint('start');
                  },
                ],
                ['pour', '🫗', pour],
                ['serve', '🍽️', serve],
              ] as const
            ).map(([id, icon, action]) => (
              <button
                key={id}
                data-action={id}
                aria-label={t[id]}
                onClick={action}
              >
                {icon}
              </button>
            ))}
          </div>
        </>
      )}
      <div className="runa-plates">
        {plates.map((b, i) => (
          <button
            key={i}
            data-kept={b.poured}
            aria-label={t.lift}
            aria-pressed={raised[i]}
            disabled={!done}
            onClick={() => setRaised(raised.map((v, j) => (j === i ? !v : v)))}
          >
            <svg viewBox="-45 -45 90 90">
              <circle r="41" fill="#f3ddb0" stroke="#96b9a2" strokeWidth="4" />
              {raised[i] ? (
                <g transform="translate(-15 -18)">
                  <Jar water={b.poured / (i ? 10 : 8)} />
                </g>
              ) : (
                <Leaves
                  round={i}
                  angle={b.angle}
                  wet={b.onLeaves / (i ? 10 : 8)}
                />
              )}
            </svg>
          </button>
        ))}
      </div>
      <p role="status">{done ? t.end : t[hint]}</p>
      {done && (
        <button
          data-runa-replay=""
          aria-label={t.again}
          onClick={() => {
            setBasket(filledBasket(8));
            setPlates([]);
            setRaised([false, false]);
            setHint('start');
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
