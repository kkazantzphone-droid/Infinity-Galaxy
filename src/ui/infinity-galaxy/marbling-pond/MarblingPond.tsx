import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  clean,
  drop,
  comb,
  outline,
  printable,
  type Bath,
  type Colour,
  type Direction,
} from './ink';
import { marbleCopy } from './copy';
import art from './studio.webp';
import './marble.css';
const colours = ['#ca4d70', '#e9a62d', '#337aaf'];
const inks = [0, 1, 2] as const;
const icons = ['🌹', '🌞', '🫐'];
const directions: readonly Direction[] = ['right', 'left', 'down', 'up'];
export function MarblingPond({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const c = marbleCopy(locale);
  const [history, setHistory] = useState<readonly Bath[]>([clean]);
  const bath = history.at(-1) ?? clean;
  const [colour, setColour] = useState<Colour>(0);
  const [done, setDone] = useState(false),
    [message, say] = useState<'need' | 'full' | null>(null);
  const stroke = useRef<{ id: number; x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    (done ? replay : first).current?.focus({ preventScroll: true });
  }, [done]);
  function record(next: Bath) {
    if (next !== bath) setHistory([...history.slice(-39), next]);
    say(null);
  }
  function dab(cell: number) {
    const next = drop(bath, colour, {
      x: 24 + (cell % 3) * 36,
      y: 19 + Math.floor(cell / 3) * 26,
    });
    if (next === bath) {
      say('full');
      return;
    }
    record(next);
  }
  // Chromium may suppress a compatibility click immediately after a swipe.
  // Activate a toolbar tap on release, only when it ends on the same button.
  function releaseTool(event: React.TouchEvent<HTMLDivElement>) {
    const touch = event.changedTouches[0];
    const button =
      event.target instanceof Element ? event.target.closest('button') : null;
    if (
      !touch ||
      !button ||
      !button.contains(document.elementFromPoint(touch.clientX, touch.clientY))
    )
      return;
    event.preventDefault();
    button.click();
  }
  function reset() {
    setHistory([clean]);
    setColour(0);
    setDone(false);
    say(null);
  }
  const palette = new Set(bath.pools.map((p) => p.colour));
  return (
    <section
      className="petra"
      data-marbling-pond=""
      data-pools={bath.pools.length}
      data-printed={done}
      lang={locale}
    >
      <header>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-marble-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      <div
        className="petra-studio"
        style={{ backgroundImage: 'url(' + art + ')' }}
      >
        <div className={'petra-tray' + (done ? ' petra-print' : '')}>
          <svg
            viewBox="0 0 120 90"
            role="img"
            aria-label={done ? c.end : c.title}
          >
            <g transform={done ? 'translate(120 0) scale(-1 1)' : undefined}>
              {bath.pools.map((p, i) => (
                <path key={i} fill={colours[p.colour]} d={outline(p.edge)} />
              ))}
            </g>
          </svg>
          {!done && (
            <div className="petra-places">
              {Array.from({ length: 9 }, (_, i) => (
                <button
                  key={i}
                  ref={i === 4 ? first : undefined}
                  data-drop={i}
                  aria-label={c.place + ' ' + (i + 1)}
                  data-cue={bath.pools.length === 0 && i === 4}
                  onPointerDown={(e) => {
                    if (!e.isPrimary) return;
                    stroke.current = {
                      id: e.pointerId,
                      x: e.clientX,
                      y: e.clientY,
                    };
                    swiped.current = false;
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerCancel={() => {
                    stroke.current = null;
                    swiped.current = false;
                  }}
                  onPointerUp={(e) => {
                    const start = stroke.current;
                    if (!start || start.id !== e.pointerId) return;
                    stroke.current = null;
                    const dx = e.clientX - start.x,
                      dy = e.clientY - start.y;
                    if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
                    swiped.current = true;
                    if (!bath.pools.length) {
                      say('need');
                      return;
                    }
                    const dir =
                      Math.abs(dx) > Math.abs(dy)
                        ? dx > 0
                          ? 'right'
                          : 'left'
                        : dy > 0
                          ? 'down'
                          : 'up';
                    record(comb(bath, dir));
                  }}
                  onClick={(e) => {
                    if (e.detail === 0 || !swiped.current) dab(i);
                    swiped.current = false;
                  }}
                >
                  <span aria-hidden="true">
                    {bath.pools.length === 0 && i === 4 ? '💧' : '·'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {done ? (
        <button ref={replay} data-marble-replay="" onClick={reset}>
          ↻ {c.again}
        </button>
      ) : (
        <>
          <div className="petra-tools" onTouchEnd={releaseTool}>
            {inks.map((i) => (
              <button
                key={i}
                data-ink={i}
                aria-pressed={i === colour}
                aria-label={c.ink[i]}
                style={{ borderBottomColor: colours[i] }}
                data-cue={
                  palette.size === 1 &&
                  i === (bath.pools[0]?.colour === 0 ? 1 : 0) &&
                  palette.has(colour)
                }
                onClick={() => {
                  setColour(i);
                  say(null);
                }}
              >
                {icons[i]}
              </button>
            ))}
            <button
              data-undo=""
              disabled={history.length < 2}
              aria-label={c.undo}
              onClick={() => {
                setHistory(history.slice(0, -1));
                say(null);
              }}
            >
              ↶
            </button>
          </div>
          <div className="petra-tools" onTouchEnd={releaseTool}>
            {directions.map((d, i) => (
              <button
                key={d}
                data-comb={d}
                aria-label={c.directions[i]}
                data-cue={palette.size > 1 && !bath.combed && i === 0}
                onClick={() => {
                  if (!bath.pools.length) say('need');
                  else record(comb(bath, d));
                }}
              >
                <span aria-hidden="true">▥{['→', '←', '↓', '↑'][i]}</span>
              </button>
            ))}
            <button
              data-lift=""
              aria-label={c.paper}
              data-cue={printable(bath)}
              onClick={() => {
                if (printable(bath)) setDone(true);
                else say('need');
              }}
            >
              📜↑
            </button>
          </div>
        </>
      )}
      <p role="status">
        {done
          ? c.end
          : message
            ? c[message]
            : palette.size < 2
              ? c.drop
              : printable(bath)
                ? c.paper
                : c.comb}
      </p>
    </section>
  );
}
