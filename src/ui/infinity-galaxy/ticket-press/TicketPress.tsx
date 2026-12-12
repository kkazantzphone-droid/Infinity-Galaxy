import { useLayoutEffect, useRef, useState } from 'react';
import { GwenBooth, TicketArt } from './GwenBooth';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { ticketCopy } from './copy';
import { atRest, leverStop, moveLever, toothPitch } from './ratchet';
import './press.css';
const motifs = ['', '★', '☾', '❀', '☀'];
const motif = (tooth: number) =>
  tooth <= 0 ? '' : motifs[1 + ((tooth - 1) % 4)];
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
  const board = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    board.current
      ?.querySelector<HTMLElement>(done ? '[data-kept]' : '[data-feed]')
      ?.focus({ preventScroll: true });
  }, [done]);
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
      ref={board}
      className="gwen"
      lang={locale}
      data-ticket-press=""
      data-stage={kept.length}
      data-wheel={pos.wheel}
    >
      <header>
        <h2>{t.title}</h2>
        <button data-gwen-home="" aria-label={t.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      <GwenBooth
        words={t}
        pos={pos}
        move={travel}
        restore={setPos}
        stamp={stamp}
        finished={done}
      />
      {!done && (
        <>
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
            aria-label={t.flip + ' · ' + (t.pictures[(k - 1) % 4] ?? '')}
            disabled={!done}
            aria-pressed={turned[i]}
            onClick={() => setTurned(turned.map((v, j) => (j === i ? !v : v)))}
          >
            <TicketArt tooth={k} back={turned[i] ?? false} />
          </button>
        ))}
      </div>
      <div className="gwen-status">
        <p role="status">
          {done ? t.end : miss ? t.miss : kept.length ? t.more : t.intro}
        </p>
        {[t.end, t.miss, t.more, t.intro].map((text) => (
          <span key={text} aria-hidden="true">
            {text}
          </span>
        ))}
      </div>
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
