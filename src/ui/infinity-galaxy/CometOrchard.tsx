import { useState } from 'react';
import {
  availableOrchardActions,
  orchardStage,
  orchardTools,
  applyOrchardTool,
  type OrchardAction,
  type OrchardHistory,
} from '../../domain/infinity-galaxy/comet-orchard';
import { cometOrchardCopy } from '../../presentation/localisation/comet-orchard-copy';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import empty from './art/comet-orchard-empty.webp';
import planted from './art/comet-orchard-planted.webp';
import sprout from './art/comet-orchard-sprout.webp';
import bloom from './art/comet-orchard-bloom.webp';
import fruit from './art/comet-orchard-fruit.webp';
import harbour from './art/comet-orchard-harbour.webp';
import './comet-orchard.css';

const pictures = { empty, planted, sprout, bloom, fruit, harbour };
type SymbolName = OrchardAction | 'map' | 'undo' | 'replay';

function OrchardSymbol({ name }: { readonly name: SymbolName }) {
  const marks = {
    seed: (
      <>
        <path fill="#f3bd58" d="M7 25C8 13 19 6 29 5c1 10-6 22-18 22z" />
        <path d="M9 26c5-7 11-12 17-17" />
      </>
    ),
    water: (
      <>
        <path
          fill="#85dce7"
          d="M18 3c-2 6-10 14-10 19a10 10 0 0 0 20 0c0-5-8-13-10-19z"
        />
        <path d="M13 21c-1 3 0 5 3 6" />
      </>
    ),
    sun: (
      <>
        <circle fill="#ffd46a" cx="18" cy="18" r="7" />
        <path
          stroke="#ffd46a"
          d="M18 2v5m0 22v5M2 18h5m22 0h5M7 7l4 4m14 14 4 4M7 29l4-4M25 11l4-4"
        />
      </>
    ),
    bee: (
      <>
        <path
          fill="#bceff2"
          d="M17 16C6 13 9 2 15 7c2 2 3 5 3 9 2-9 7-13 10-10 3 4-2 9-9 12"
        />
        <ellipse fill="#78bbf4" cx="18" cy="22" rx="11" ry="7" />
        <path d="M14 16c3 4 3 8 1 12m6-12c3 4 3 8 1 12M6 22H3m24-4 3-4" />
      </>
    ),
    pick: (
      <>
        <path fill="#dfab68" d="m5 17 4 14h18l4-14z" />
        <path
          fill="none"
          stroke="#f6db9b"
          d="M10 19c0-16 16-16 16 0M14 21l1 7m7-7-1 7"
        />
        <path fill="#ffd36d" d="m18 11 2 3 4 1-3 3v3l-3-1-3 1v-3l-3-3 4-1z" />
      </>
    ),
    map: (
      <>
        <path fill="#ead6a1" d="m3 9 10-4 10 4 10-4v24l-10 4-10-4-10 4z" />
        <path d="M13 6v22m10-18v21" />
        <path stroke="#476657" d="m7 21 3-6m7 5 3-3m6 3 4-5" />
      </>
    ),
    undo: (
      <path
        fill="none"
        stroke="#f9dda2"
        d="m13 7-8 8 8 8m-7-8h14c11 0 12 13 3 15"
      />
    ),
    replay: (
      <path
        fill="none"
        stroke="#f9dda2"
        d="M28 11a13 13 0 1 0 2 13M29 4v9h-9"
      />
    ),
  };
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="#493a46"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {marks[name]}
    </svg>
  );
}

export function CometOrchard({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [history, setHistory] = useState<OrchardHistory>([]);
  const [miss, setMiss] = useState<OrchardAction | null>(null);
  const ui = cometOrchardCopy(locale);
  const stage = orchardStage(history);
  const available = availableOrchardActions(history);
  const finished = stage === 'harbour';
  const scene =
    stage === 'sprout' && history.includes('sun')
      ? ui.sproutWithSun
      : ui.scenes[stage];

  function choose(action: OrchardAction) {
    if (history.includes(action)) return;
    const next = applyOrchardTool(history, action);
    setMiss(next === history ? action : null);
    setHistory(next);
  }

  return (
    <article className="orchard-story" lang={locale} data-orchard-stage={stage}>
      <header className="orchard-heading">
        <h2>{ui.title}</h2>
        <button
          className="orchard-map"
          type="button"
          onClick={onHome}
          data-night-home
        >
          <OrchardSymbol name="map" />
          {ui.home}
        </button>
      </header>
      <div className="orchard-board">
        <figure className="orchard-window">
          <img
            key={stage}
            src={pictures[stage]}
            alt={scene}
            draggable={false}
          />
          {available.length > 0 && (
            <div
              className="orchard-wish"
              role="img"
              aria-label={
                ui.next +
                ': ' +
                available.map((tool) => ui.actions[tool]).join(', ')
              }
            >
              {available.map((tool) => (
                <OrchardSymbol key={tool} name={tool} />
              ))}
            </div>
          )}
        </figure>
        <div className="orchard-desk">
          <p className="orchard-story-line" role="status">
            {miss ? ui.retry[miss] + ' ' + scene : scene}
          </p>
          {!finished && (
            <div className="orchard-tools" role="group" aria-label={ui.tools}>
              {orchardTools.map((tool) => (
                <button
                  type="button"
                  key={tool}
                  data-orchard-action={tool}
                  data-cue={
                    available.includes(tool) &&
                    (stage === 'empty' || miss !== null)
                  }
                  aria-disabled={history.includes(tool)}
                  onClick={() => choose(tool)}
                >
                  <OrchardSymbol name={tool} />
                  <span>{ui.actions[tool]}</span>
                </button>
              ))}
            </div>
          )}
          {history.length > 0 && (
            <ol className="orchard-history" aria-label={ui.history}>
              {history.map((tool) => (
                <li
                  key={tool}
                  aria-label={ui.actions[tool]}
                  title={ui.actions[tool]}
                >
                  <OrchardSymbol name={tool} />
                </li>
              ))}
            </ol>
          )}
          <div className="orchard-nav">
            {finished && (
              <button
                type="button"
                data-orchard-replay
                ref={(button) => button?.focus({ preventScroll: true })}
                onClick={() => {
                  setHistory([]);
                  setMiss(null);
                }}
              >
                <OrchardSymbol name="replay" />
                {ui.replay}
              </button>
            )}
            <button
              type="button"
              data-orchard-undo
              disabled={history.length === 0}
              onClick={() => {
                setHistory(history.slice(0, -1));
                setMiss(null);
              }}
            >
              <OrchardSymbol name="undo" />
              {ui.undo}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
