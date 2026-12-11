import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { windCopy } from './copy';
import balloon from './puffin.webp';
import './wind-post.css';

const stops = [2, 0, 1] as const;
const symbols = ['●', '◆', '★'] as const;
const positions = [14, 50, 86] as const;

export function WindPost({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const copy = windCopy(locale);
  const [column, setColumn] = useState(1);
  const [high, setHigh] = useState(false);
  const [delivered, setDelivered] = useState(0);
  const [notice, setNotice] = useState<'edge' | 'retry' | null>(null);
  const target = stops[delivered];
  const finished = target === undefined;
  const nextControl = useRef<HTMLButtonElement>(null);
  const restoreKeyboardFocus = useRef(false);
  useLayoutEffect(() => {
    if (restoreKeyboardFocus.current) {
      restoreKeyboardFocus.current = false;
      nextControl.current?.focus();
    }
  }, [finished]);
  const cue = finished
    ? 'replay'
    : target === column
      ? 'drop'
      : target > column === high
        ? 'drift'
        : high
          ? 'down'
          : 'up';
  function move(action: 'up' | 'down' | 'drift' | 'drop' | 'replay') {
    setNotice(null);
    if (action === 'replay') {
      setColumn(1);
      setHigh(false);
      setDelivered(0);
    } else if (action === 'drift') {
      const next = Math.max(0, Math.min(2, column + (high ? 1 : -1)));
      if (next === column) setNotice('edge');
      setColumn(next);
    } else if (action === 'drop') {
      if (column === target) setDelivered(delivered + 1);
      else setNotice('retry');
    } else setHigh(action === 'up');
  }
  const message = finished
    ? copy.end
    : notice
      ? copy[notice]
      : target === column
        ? copy.arrived
        : copy.fly;
  const controls = finished
    ? (['replay'] as const)
    : (['up', 'down', 'drift', 'drop'] as const);
  const icons = {
    up: '↑',
    down: '↓',
    drift: high ? '➜' : '⬅',
    drop: '⚑↓',
    replay: '↻',
  };
  return (
    <section
      className="wind-post"
      lang={locale}
      data-delivered={delivered}
      data-column={column}
      data-high={high}
    >
      <header>
        <h2>{copy.title}</h2>
        <button
          type="button"
          aria-label={copy.home}
          title={copy.home}
          data-wind="home"
          onClick={onHome}
        >
          🗺️
        </button>
      </header>
      <div className="wind-sky" aria-hidden="true">
        <span className="wind-current upper">→ → →</span>
        <span className="wind-current lower">← ← ←</span>
        {positions.map((left, index) => (
          <span
            key={left}
            className="wind-pole"
            style={{ left: left + '%' }}
            data-target={target === index}
            data-flying={stops
              .slice(0, delivered)
              .some((stop) => stop === index)}
          >
            <i data-pattern={index}>{symbols[index]}</i>
          </span>
        ))}
        <span
          className="wind-balloon"
          style={{ left: positions[column] + '%', top: high ? '23%' : '52%' }}
        >
          <img src={balloon} alt="" draggable={false} />
          {target !== undefined && (
            <i data-pattern={target}>{symbols[target]}</i>
          )}
        </span>
      </div>
      <p role="status">{message}</p>
      <div className="wind-controls">
        {controls.map((action) => (
          <button
            key={action}
            type="button"
            data-wind={action}
            data-cue={action === cue}
            ref={action === cue ? nextControl : undefined}
            aria-label={copy[action]}
            title={copy[action]}
            onClick={(event) => {
              restoreKeyboardFocus.current =
                event.detail === 0 &&
                (action === 'replay' ||
                  (action === 'drop' &&
                    column === target &&
                    delivered === stops.length - 1));
              move(action);
            }}
          >
            {icons[action]}
          </button>
        ))}
      </div>
    </section>
  );
}
