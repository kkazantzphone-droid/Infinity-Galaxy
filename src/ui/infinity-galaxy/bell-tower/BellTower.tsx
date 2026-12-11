import { useLayoutEffect, useRef, useState } from 'react';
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
  const done = atFestival(bells);
  const cue = nextCarry(bells);
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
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
    const moved = carry(bells, source, id);
    setRetry(moved === bells);
    if (moved !== bells) {
      if (id === 2) {
        const stamps: [Stand, Stand, Stand] = [...arrivals];
        stamps[bells.indexOf(source)] = source;
        setArrivals(stamps);
      }
      setBells(moved);
      pick(null);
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
      <div className="mallow-scene">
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
                onClick={() => tap(id)}
              >
                <span aria-hidden="true" className="mallow-pile">
                  {stands
                    .filter((size) => bells[size] === id)
                    .map((size) => (
                      <i
                        key={size}
                        data-size={size}
                        data-lifted={source === id && top === size}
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
      <p role="status">
        {done ? c.end : retry ? c.retry : source === null ? c.pick : c.set}
      </p>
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
