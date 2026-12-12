import { useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { holdingForce, drift } from './line';
import { ferryCopy } from './copy';
import landing from './landing.webp';
import './ferry.css';
interface Trip {
  position: number;
  wraps: number;
  tail: number;
  round: number;
}
const banks = [
  [4, 7],
  [7, 10],
] as const;
function Flower({ round }: { round: number }) {
  return (
    <g>
      <path d="M0 0v12" stroke="#68854f" strokeWidth="2" />
      {[0, 72, 144, 216, 288].map((d) => (
        <ellipse
          key={d}
          transform={`rotate(${d})`}
          cy="-4"
          rx="3"
          ry="4"
          fill={round ? '#e899a7' : '#f8cb5f'}
        />
      ))}
      <circle r="2.5" fill="#613e34" />
    </g>
  );
}
function Canal({
  position,
  wraps,
  tail,
  round,
  lifted = false,
}: Trip & { lifted?: boolean }) {
  const x = 45 + position * 17,
    [lo, hi] = banks[round === 1 ? 1 : 0];
  return (
    <svg viewBox="0 0 300 135" aria-hidden="true">
      <rect width="300" height="135" rx="10" fill="#466f77" />
      <path d="M0 32Q53 24 99 32T202 32T300 32V0H0Z" fill="#80906b" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          d={`M${35 + i * 42} 100q6 -3 13 0t13 0`}
          fill="none"
          stroke="#93b9aa"
        />
      ))}
      <path
        d={`M${45 + lo * 17} 38h${(hi - lo) * 17}v12h-${(hi - lo) * 17}Z`}
        fill="#ce9d6d"
        stroke="#675042"
      />
      <g transform={`translate(${45 + (lo + hi) * 8.5} 24)`}>
        <Flower round={round} />
      </g>
      <path
        d={`M25 92Q${(x + 25) / 2} ${95 - tail * 18} ${x} 73`}
        stroke="#e97e64"
        strokeWidth="3"
        fill="none"
      />
      <g transform={`translate(${x} 75)`}>
        <path d="M-17 -6H23l-9 12H-9Z" fill="#e1ae6f" stroke="#5d483b" />
        <g transform={`translate(0 ${lifted ? -37 : -24})`}>
          <Flower round={round} />
          {round === 1 && (
            <g transform="translate(9 1)">
              <Flower round={1} />
            </g>
          )}
        </g>
      </g>
      <path d="M7 122H53" stroke="#be936d" strokeWidth="10" />
      <rect x="15" y="77" width="18" height="38" rx="6" fill="#dbac72" />
      {Array.from({ length: wraps }, (_, i) => (
        <path
          key={i}
          d={`M14 ${90 + i * 6}q10 6 21 0`}
          stroke="#9e3f36"
          strokeWidth="4"
          fill="none"
        />
      ))}
      <path
        d={`M15 99Q8 106 ${7 + tail * 38} 121`}
        stroke="#e97e64"
        strokeWidth="3"
        fill="none"
      />
      <rect x="255" y="49" width="12" height="46" rx="5" fill="#d9ba84" />
    </svg>
  );
}
export function FlowerFerry({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = ferryCopy(locale),
    [trips, setTrips] = useState<Trip[]>([]),
    [position, setPosition] = useState(0),
    [wraps, setWraps] = useState(0),
    [tail, setTail] = useState(0),
    [raised, setRaised] = useState([false, false]),
    [hint, setHint] = useState<'start' | 'slip' | 'away'>('start');
  const round = trips.length,
    load = round ? 4 : 2,
    done = round === 2;
  function reset() {
    setPosition(0);
    setTail(0);
    setWraps(0);
    setHint('start');
  }
  function dock() {
    const [lo, hi] = banks[round === 1 ? 1 : 0];
    if (position < lo || position > hi) {
      setHint('away');
      return;
    }
    if (holdingForce(wraps, tail) < load) {
      setHint('slip');
      return;
    }
    setTrips([...trips, { position, wraps, tail, round }]);
    reset();
  }
  return (
    <section
      className="sigrid"
      data-mooring-post=""
      data-stage={round}
      data-position={position}
      lang={locale}
    >
      <header>
        <img src={landing} alt="" />
        <h2>{t.title}</h2>
        <button aria-label={t.home} data-sigrid-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {!done && (
        <>
          <Canal {...{ position, wraps, tail, round }} />
          <div className="sigrid-tail">
            <span aria-hidden="true">〰</span>
            <input
              aria-label={t.tail}
              type="range"
              min="0"
              max="1"
              step=".1"
              value={tail}
              onChange={(e) => {
                setTail(Number(e.target.value));
                setHint('start');
              }}
            />
            <span aria-hidden="true">✊</span>
          </div>
          <div className="sigrid-tools">
            {(
              [
                ['unwrap', '⊖', () => setWraps(Math.max(0, wraps - 1))],
                ['wrap', '➰', () => setWraps(Math.min(3, wraps + 1))],
                ['ease', '🖐', () => setTail(0)],
                ['grip', '✊', () => setTail(1)],
                [
                  'flow',
                  '🌊',
                  () => setPosition((p) => drift(p, load, wraps, tail)),
                ],
                ['reset', '⏪', reset],
                ['dock', '⚓', dock],
              ] as const
            ).map(([id, pic, action]) => (
              <button
                key={id}
                aria-label={t[id]}
                data-action={id}
                onClick={() => {
                  setHint('start');
                  action();
                }}
              >
                {pic}
              </button>
            ))}
          </div>
        </>
      )}
      {trips.map((trip, i) => (
        <button
          className="sigrid-card"
          key={i}
          data-kept={trip.position}
          data-wraps={trip.wraps}
          data-tail={trip.tail}
          aria-pressed={raised[i]}
          disabled={!done}
          aria-label={t.lift + ' ' + (i + 1)}
          onClick={() => setRaised(raised.map((v, j) => (i === j ? !v : v)))}
        >
          <Canal {...trip} lifted={raised[i] ?? false} />
        </button>
      ))}
      <p role="status">{done ? t.end : t[hint]}</p>
      {done && (
        <button
          data-sigrid-replay=""
          aria-label={t.again}
          onClick={() => {
            reset();
            setTrips([]);
            setRaised([false, false]);
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
