import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { firstLayout, guide, openSpace, slide } from './panes';
import { windowCopy } from './copy';
import art from './window.webp';
import './window.css';
const arrows: Readonly<Record<number, string>> = {
  [-1]: '←',
  1: '→',
  [-3]: '↑',
  3: '↓',
};
const lights = ['☀️', '🌙', '🌸'];
export function StarlightWindow({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const c = windowCopy(locale);
  const [layout, setLayout] = useState<readonly number[]>(firstLayout);
  const [light, setLight] = useState<number | null>(null);
  const [retry, setRetry] = useState(false);
  const cue = guide.get(layout.join(''));
  const aligned = cue === -1;
  const gap = layout.indexOf(openSpace);
  const grip = useRef<{ x: number; y: number } | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  const lantern = useRef<HTMLButtonElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    (light !== null ? replay : aligned ? lantern : first).current?.focus({
      preventScroll: true,
    });
  }, [aligned, light]);
  function move(place: number) {
    const next = slide(layout, place);
    setRetry(next === layout);
    setLayout(next);
  }
  function reset() {
    setLayout(firstLayout);
    setLight(null);
    setRetry(false);
  }
  return (
    <section
      className="starlight-window"
      data-starlight-window=""
      data-layout={layout.join('')}
      data-light={light ?? ''}
      lang={locale}
    >
      <header>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-window-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      <div className="window-table">
        <div className="window-panes" data-lit={light ?? ''}>
          {aligned ? (
            <img className="window-whole" src={art} alt={c.title} />
          ) : (
            layout.map((tile, place) =>
              tile === openSpace ? (
                <div key={tile} className="window-gap" aria-hidden="true">
                  ✧
                </div>
              ) : (
                <button
                  key={tile}
                  ref={tile === firstLayout[0] ? first : undefined}
                  data-pane={place}
                  aria-label={c.pieces[tile]}
                  onPointerDown={(event) => {
                    grip.current = { x: event.clientX, y: event.clientY };
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onPointerCancel={() => {
                    grip.current = null;
                  }}
                  onClick={(event) => {
                    const start = grip.current;
                    grip.current = null;
                    if (start && event.detail > 0) {
                      const dx = event.clientX - start.x,
                        dy = event.clientY - start.y;
                      if (Math.max(Math.abs(dx), Math.abs(dy)) > 16) {
                        const step =
                          Math.abs(dx) > Math.abs(dy)
                            ? Math.sign(dx)
                            : 3 * Math.sign(dy);
                        if (place + step !== gap) {
                          setRetry(true);
                          return;
                        }
                      }
                    }
                    move(place);
                  }}
                  style={{
                    backgroundImage: 'url(' + art + ')',
                    backgroundPosition:
                      (tile % 3) * 50 + '% ' + Math.floor(tile / 3) * 100 + '%',
                  }}
                >
                  {cue === place && (
                    <span className="window-arrow" aria-hidden="true">
                      {arrows[gap - place]}
                    </span>
                  )}
                </button>
              ),
            )
          )}
        </div>
        {!aligned && <img className="window-plan" src={art} alt={c.title} />}
      </div>
      <p role="status">
        {light !== null ? c.end : aligned ? c.lamp : retry ? c.retry : c.play}
      </p>
      {aligned &&
        (light === null ? (
          <div className="window-lights">
            {lights.map((symbol, id) => (
              <button
                key={symbol}
                ref={id === 0 ? lantern : undefined}
                data-lamp={id}
                aria-label={c.lights[id]}
                onClick={() => setLight(id)}
              >
                {symbol}
              </button>
            ))}
          </div>
        ) : (
          <button ref={replay} data-window-replay="" onClick={reset}>
            ↻ {c.again}
          </button>
        ))}
    </section>
  );
}
