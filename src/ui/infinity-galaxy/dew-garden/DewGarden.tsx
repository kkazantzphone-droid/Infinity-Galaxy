import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { capacity, hint, initial, pour, thirst, vessels } from './water';
import type { Amounts, Vessel } from './water';
import { dewCopy } from './copy';
import greenhouse from './greenhouse.webp';
import flowers from './flowers.webp';
import './dew.css';

function Glass({ id, amount }: { id: Vessel; amount: number }) {
  return (
    <span aria-hidden="true" className={'dew-glass vessel-' + id}>
      <span
        className="dew-fill"
        style={{ height: (100 * amount) / capacity[id] + '%' }}
      />
      {Array.from({ length: capacity[id] }, (_, i) => (
        <i key={i} style={{ bottom: (100 * i) / capacity[id] + '%' }} />
      ))}
    </span>
  );
}
export function DewGarden({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const c = dewCopy(locale);
  const [amounts, setAmounts] = useState<Amounts>(initial);
  const [watered, setWatered] = useState(0);
  const [source, select] = useState<Vessel | null>(null);
  const [retry, setRetry] = useState(false);
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
  const done = watered === 7;
  useLayoutEffect(() => {
    (done ? replay : first).current?.focus({ preventScroll: true });
  }, [done]);
  const guide = hint(amounts, watered);
  function vessel(id: Vessel) {
    setRetry(false);
    if (source === null) {
      if (amounts[id] > 0) select(id);
      else setRetry(true);
      return;
    }
    if (source === id) {
      select(null);
      return;
    }
    const next = pour(amounts, source, id);
    if (next === amounts) {
      setRetry(true);
      return;
    }
    setAmounts(next);
    select(null);
  }
  function water(id: Vessel) {
    if (source === null || source === 0 || amounts[source] !== thirst[id]) {
      setRetry(true);
      return;
    }
    const next: [number, number, number] = [...amounts];
    next[source] = 0;
    setAmounts(next);
    setWatered(watered | (1 << id));
    select(null);
    setRetry(false);
  }
  function reset() {
    setAmounts(initial);
    setWatered(0);
    select(null);
    setRetry(false);
  }
  return (
    <section
      className="dew-garden"
      data-dew-garden=""
      data-watered={watered}
      data-amounts={amounts.join(',')}
      lang={locale}
    >
      <header>
        <h2>{c.title}</h2>
        <button
          aria-label={c.home}
          title={c.home}
          data-dew-home=""
          onClick={onHome}
        >
          🗺️
        </button>
      </header>
      <div className="dew-scene">
        <img src={greenhouse} alt="" draggable={false} />
        {vessels
          .filter((id) => (watered & (1 << id)) !== 0)
          .map((id) => (
            <img
              key={id}
              className={'dew-flower flower-' + id}
              src={flowers}
              alt=""
              draggable={false}
            />
          ))}
      </div>
      <div className="dew-beds">
        {vessels.map((id) => (
          <button
            key={id}
            data-bed={id}
            data-cue={guide?.bed && source === guide.from && guide.to === id}
            aria-label={c.beds[id] + ' · ' + thirst[id] + ' ' + c.drops}
            disabled={Boolean(watered & (1 << id))}
            onClick={() => water(id)}
          >
            <span aria-hidden="true">
              {['🌼', '🌻', '🪻'][id]}{' '}
              {watered & (1 << id) ? '✓' : '💧'.repeat(thirst[id])}
            </span>
          </button>
        ))}
      </div>
      <p role="status">
        {done ? c.end : retry ? c.retry : source === null ? c.pick : c.pour}
      </p>
      {done ? (
        <button ref={replay} data-dew-replay="" onClick={reset}>
          ↻ {c.replay}
        </button>
      ) : (
        <div className="dew-vessels">
          {vessels.map((id) => (
            <button
              key={id}
              ref={id === 0 ? first : undefined}
              data-vessel={id}
              aria-pressed={source === id}
              data-cue={
                source === null
                  ? guide?.from === id
                  : guide?.from === source
                    ? !guide.bed && guide.to === id
                    : id === source
              }
              aria-label={
                c.vessels[id] +
                ' · ' +
                amounts[id] +
                '/' +
                capacity[id] +
                ' ' +
                c.drops
              }
              onClick={() => vessel(id)}
            >
              <Glass id={id} amount={amounts[id]} />
              <span className="dew-drops" aria-hidden="true">
                {'●'.repeat(amounts[id])}
                {'○'.repeat(capacity[id] - amounts[id])}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
