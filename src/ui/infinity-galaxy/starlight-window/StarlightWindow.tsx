import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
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
type PaneGesture = {
  id: number;
  x: number;
  y: number;
  column: number;
  row: number;
  extent: number;
  dragged: boolean;
};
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
  const grip = useRef<PaneGesture | null>(null);
  const ignorePointerClick = useRef(false);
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
  function startPane(event: PointerEvent<HTMLButtonElement>, place: number) {
    if (!event.isPrimary || event.button !== 0 || grip.current) return;
    const column = (gap % 3) - (place % 3);
    const row = Math.floor(gap / 3) - Math.floor(place / 3);
    const pane = event.currentTarget;
    grip.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      column,
      row,
      extent: column ? pane.offsetWidth : pane.offsetHeight,
      dragged: false,
    };
    pane.setPointerCapture(event.pointerId);
  }
  function dragPane(event: PointerEvent<HTMLButtonElement>) {
    const g = grip.current;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX - g.x,
      dy = event.clientY - g.y;
    g.dragged ||= Math.max(Math.abs(dx), Math.abs(dy)) > 16;
    if (Math.abs(g.column) + Math.abs(g.row) !== 1) return;
    const travel = Math.max(0, Math.min(g.extent, dx * g.column + dy * g.row));
    event.currentTarget.style.translate = `${travel * g.column}px ${travel * g.row}px`;
    event.currentTarget.style.zIndex = '1';
  }
  function clearPane(event: PointerEvent<HTMLButtonElement>) {
    if (grip.current?.id !== event.pointerId) return;
    grip.current = null;
    event.currentTarget.style.translate = '';
    event.currentTarget.style.zIndex = '';
    ignorePointerClick.current = true;
  }
  function releasePane(event: PointerEvent<HTMLButtonElement>, place: number) {
    const g = grip.current;
    if (!g || g.id !== event.pointerId) return;
    const dx = event.clientX - g.x,
      dy = event.clientY - g.y;
    clearPane(event);
    const area = event.currentTarget.parentElement?.getBoundingClientRect();
    if (
      !area ||
      event.clientX < area.left ||
      event.clientX > area.right ||
      event.clientY < area.top ||
      event.clientY > area.bottom
    )
      return;
    if (g.dragged || Math.max(Math.abs(dx), Math.abs(dy)) > 16) {
      const along = dx * g.column + dy * g.row;
      const across = Math.abs(dx * g.row - dy * g.column);
      if (
        Math.abs(g.column) + Math.abs(g.row) !== 1 ||
        along <= 16 ||
        along < across
      ) {
        setRetry(true);
        return;
      }
    }
    move(place);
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
      onPointerDownCapture={() => {
        ignorePointerClick.current = false;
      }}
      onClickCapture={(event) => {
        // A completed pointer gesture may also produce a compatibility click,
        // including after the last pane is replaced by the lantern choices.
        if (event.detail > 0 && ignorePointerClick.current) {
          ignorePointerClick.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
    >
      <header>
        <h2>{c.title}</h2>
        <StoryButton aria-label={c.home} data-window-home="" press={onHome}>
          🗺️
        </StoryButton>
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
                  onPointerDown={(event) => startPane(event, place)}
                  onPointerMove={dragPane}
                  onPointerUp={(event) => releasePane(event, place)}
                  onPointerCancel={clearPane}
                  onLostPointerCapture={clearPane}
                  onClick={() => move(place)}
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
