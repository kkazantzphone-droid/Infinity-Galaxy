import { useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { ticketCopy } from './copy';
import { atRest, leverStop, moveLever, toothPitch } from './ratchet';
import booth from './booth.webp';
import './press.css';
const motifs = ['', '★', '☾', '❀', '☀'];
const motif = (tooth: number) =>
  tooth <= 0 ? '' : motifs[1 + ((tooth - 1) % 4)];
function Machine({ wheel, lever }: { wheel: number; lever: number }) {
  const tooth = wheel / toothPitch;
  return (
    <svg viewBox="0 0 300 145" aria-hidden="true">
      <rect x="3" y="7" width="294" height="65" rx="8" fill="#452f36" />
      {[-3, -2, -1, 0, 1, 2, 3].map((offset) => {
        const k = Math.floor(tooth) + offset;
        return (
          <g key={offset} transform={`translate(${150 + (k - tooth) * 49} 0)`}>
            <rect
              x="-24"
              y="16"
              width="48"
              height="45"
              rx="5"
              fill={k % 2 ? '#f2c889' : '#eeddb0'}
            />
            <text x="0" y="50" textAnchor="middle" fill="#553865" fontSize="33">
              {motif(k)}
            </text>
          </g>
        );
      })}
      <rect
        x="126"
        y="11"
        width="48"
        height="55"
        rx="7"
        fill="none"
        stroke="#e77347"
        strokeWidth="6"
      />
      <g transform={`translate(150 105) rotate(${wheel * 7.5})`}>
        <circle r="26" fill="#cc8840" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 30})`}
            d="M-5 -24 L5 -32 L6 -23Z"
            fill="#efd18b"
          />
        ))}
        <path d="M-19 0H19 M0 -19V19" stroke="#573e46" strokeWidth="4" />
      </g>
      <path
        d="M201 114L180 95L176 105"
        stroke="#9fdac0"
        fill="none"
        strokeWidth="6"
      />
      <g transform={`rotate(${lever * 7.5} 150 105)`}>
        <path d="M150 105L86 112" stroke="#c69064" strokeWidth="9" />
        <circle cx="86" cy="112" r="10" fill="#81cdc3" />
        <path
          d="M131 107L122 97L125 91"
          stroke="#e9b653"
          fill="none"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}
export function TicketPress({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = ticketCopy(locale),
    [pos, setPos] = useState(atRest),
    [kept, setKept] = useState<number[]>([]),
    [turned, setTurned] = useState([false, false]),
    [miss, setMiss] = useState(false);
  const done = kept.length === 2,
    tooth = Math.floor(pos.wheel / toothPitch);
  function travel(target: number) {
    setPos((old) => moveLever(old, target));
    setMiss(false);
  }
  function stamp() {
    if (
      pos.lever !== 0 ||
      tooth === 0 ||
      kept.some((k) => motif(k) === motif(tooth))
    ) {
      setMiss(true);
      return;
    }
    setKept([...kept, tooth]);
    setMiss(false);
  }
  return (
    <section
      className="gwen"
      lang={locale}
      data-ticket-press=""
      data-stage={kept.length}
      data-wheel={pos.wheel}
    >
      <header>
        <img src={booth} alt="" />
        <h2>{t.title}</h2>
        <button data-gwen-home="" aria-label={t.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      {!done && (
        <>
          <Machine {...pos} />
          <input
            aria-label={t.lever}
            type="range"
            min="0"
            max={leverStop}
            value={pos.lever}
            onChange={(e) => travel(Number(e.target.value))}
          />
          <div className="gwen-tools">
            <button
              data-return=""
              aria-label={t.back}
              onClick={() => travel(0)}
            >
              ↶
            </button>
            <button
              data-feed=""
              aria-label={t.push}
              onClick={() => travel(pos.lever + toothPitch)}
            >
              ↷
            </button>
            <button data-stamp="" aria-label={t.stamp} onClick={stamp}>
              🎟️
            </button>
          </div>
        </>
      )}
      <div className="gwen-tray">
        {kept.map((k, i) => (
          <button
            key={k}
            className="gwen-ticket"
            data-kept={k}
            aria-label={t.flip + ' ' + motif(k)}
            disabled={!done}
            aria-pressed={turned[i]}
            onClick={() => setTurned(turned.map((v, j) => (j === i ? !v : v)))}
          >
            {turned[i] ? '✥ ' : ''}
            {motif(k)}
          </button>
        ))}
      </div>
      <p role="status">
        {done ? t.end : miss ? t.miss : kept.length ? t.more : t.intro}
      </p>
      {done && (
        <button
          data-gwen-replay=""
          aria-label={t.again}
          onClick={() => {
            setKept([]);
            setPos(atRest);
            setTurned([false, false]);
            setMiss(false);
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
