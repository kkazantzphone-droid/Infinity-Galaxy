import { useState, type MouseEvent } from 'react';
import {
  moonMothMarks,
  placeWingMark,
  reflectedWingSquare,
  wingWidth,
} from '../../domain/infinity-galaxy/moon-moth';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import { moonMothCopy } from '../../presentation/localisation/moon-moth-copy';
import moonGarden from './art/moon-moth-garden.webp';
import bloomingGarden from './art/moon-moth-bloom.webp';
import './moon-moth.css';

const glyphs = { star: '★', moon: '☾', flower: '✿' };
const squares = Array.from({ length: wingWidth * wingWidth }, (_, i) => i);

export function MoonMoth({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const ui = moonMothCopy(locale);
  const [placed, setPlaced] = useState(0);
  const [miss, setMiss] = useState<number | null>(null);
  const current = moonMothMarks[placed];
  const solved = placed === moonMothMarks.length;
  const completed = moonMothMarks.slice(0, placed);

  function choose(square: number, event: MouseEvent<HTMLButtonElement>) {
    const next = placeWingMark(placed, square);
    if (event.detail === 0 && next > placed && next < moonMothMarks.length) {
      // Move before this square becomes disabled. Board order keeps the mirror answer hidden.
      const buttons = Array.from(
        event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
          'button:enabled',
        ) ?? [],
      );
      const neighbor =
        buttons[buttons.indexOf(event.currentTarget) + 1] ?? buttons[0];
      neighbor?.focus();
    }
    setMiss(next === placed ? square : null);
    setPlaced(next);
  }

  return (
    <article className="moth-story" lang={locale} data-moth-placed={placed}>
      <header className="moth-heading">
        <h2>{ui.title}</h2>
        <button
          type="button"
          className="night-home"
          data-night-home
          onClick={onHome}
        >
          <span aria-hidden="true">🗺</span>
          {ui.back}
        </button>
      </header>
      <div className="moth-scene" data-awake={solved}>
        <img
          src={solved ? bloomingGarden : moonGarden}
          alt={solved ? ui.garden : ''}
          draggable={false}
        />
        {solved && (
          <div className="moth-bloom" aria-hidden="true">
            ✿ ✿ ✿
          </div>
        )}
      </div>
      {current ? (
        <>
          <p className="moth-clue" role="status">
            {miss === null ? ui.clue : ui.retry}
            <span className="moth-reader">
              {' '}
              {ui[current.shape]}. {ui.row}{' '}
              {Math.floor(current.square / wingWidth) + 1}, {ui.column}{' '}
              {(current.square % wingWidth) + 1}.
            </span>
          </p>
          <div className="moth-wings" role="group" aria-label={ui.wings}>
            <div className="moth-wing moth-left" aria-hidden="true">
              {squares.map((square) => {
                const mark = moonMothMarks.find(
                  (m, i) => i <= placed && m.square === square,
                );
                return (
                  <span
                    key={square}
                    className="wing-slot"
                    data-source={current.square === square}
                  >
                    {mark ? glyphs[mark.shape] : '·'}
                  </span>
                );
              })}
            </div>
            <div className="moth-body" aria-hidden="true" />
            <div className="moth-wing moth-right">
              {squares.map((square) => {
                const existing = completed.find(
                  (m) => reflectedWingSquare(m.square) === square,
                );
                const guide =
                  !existing &&
                  (placed === 0 || miss !== null) &&
                  square === reflectedWingSquare(current.square);
                const label =
                  ui.row +
                  ' ' +
                  (Math.floor(square / wingWidth) + 1) +
                  ', ' +
                  ui.column +
                  ' ' +
                  ((square % wingWidth) + 1) +
                  ', ' +
                  ui[existing?.shape ?? current.shape];
                return (
                  <button
                    className="wing-slot"
                    key={square}
                    type="button"
                    data-moth-square={square}
                    data-guide={guide}
                    data-miss={miss === square}
                    aria-label={label}
                    autoFocus={placed === 0 && guide}
                    disabled={Boolean(existing)}
                    onClick={(event) => choose(square, event)}
                  >
                    <span aria-hidden="true">
                      {existing
                        ? glyphs[existing.shape]
                        : guide
                          ? glyphs[current.shape]
                          : '·'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="moth-ending" data-moth-complete>
          <p role="status">{ui.finished}</p>
          <button
            type="button"
            className="night-home"
            autoFocus
            onClick={() => {
              setPlaced(0);
              setMiss(null);
            }}
          >
            <span aria-hidden="true">↻</span>
            {ui.replay}
          </button>
        </div>
      )}
      <div className="moth-progress" aria-hidden="true">
        {moonMothMarks.map((mark, i) => (
          <span key={mark.shape} data-lit={i < placed}>
            {glyphs[mark.shape]}
          </span>
        ))}
      </div>
    </article>
  );
}
