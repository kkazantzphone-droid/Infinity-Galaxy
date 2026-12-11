import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { blank, punch, unfolded, type Paper, type Cut } from './paper';
import { snowCopy } from './copy';
import art from './studio.webp';
import './studio.css';

function Flake({ paper }: { paper: Paper }) {
  const mask = useId();
  const openings = unfolded(paper);
  return (
    <svg
      className="wren-flake"
      viewBox="-100 -104 200 208"
      aria-hidden="true"
      data-openings={openings.length}
    >
      <defs>
        <mask id={mask}>
          <circle r="95" fill="white" />
          {openings.map(({ radius, angle, shape }) => (
            <g
              key={radius + '-' + angle}
              transform={'rotate(' + angle + ') translate(0 -' + radius + ')'}
            >
              {shape === 'circle' ? (
                <circle r="5" />
              ) : (
                <path d="M0 -7L5 0 0 7 -5 0Z" />
              )}
            </g>
          ))}
        </mask>
      </defs>
      <g mask={'url(#' + mask + ')'}>
        <path
          fill="#fff1ce"
          d={
            Array.from({ length: 12 }, (_, i) => {
              const a = (i * Math.PI) / 6;
              const r = i % 2 ? 90 : 95;
              return (i ? 'L' : 'M') + r * Math.sin(a) + ' ' + -r * Math.cos(a);
            }).join(' ') + 'Z'
          }
        />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={'M0 0V-' + (i % 2 ? 90 : 95)}
            transform={'rotate(' + i * 30 + ')'}
            stroke="#c5af89"
            strokeWidth=".8"
          />
        ))}
      </g>
    </svg>
  );
}

export function SnowflakeStudio({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = snowCopy(locale);
  const [paper, setPaper] = useState<Paper>(blank),
    [stage, setStage] = useState<'folded' | 'open' | 'hung'>('folded'),
    [hint, setHint] = useState(false);
  const [shape, setShape] = useState<Cut['shape']>('circle');
  const firstPunch = useRef<HTMLButtonElement>(null);
  const refold = useRef<HTMLButtonElement>(null);
  const replay = useRef<HTMLButtonElement>(null);
  const previousStage = useRef(stage);

  useLayoutEffect(() => {
    if (previousStage.current === stage) return;
    previousStage.current = stage;
    const next = { folded: firstPunch, open: refold, hung: replay }[stage];
    next.current?.focus({ preventScroll: true });
  }, [stage]);
  return (
    <section
      className="wren"
      data-snowflake-studio=""
      data-stage={stage}
      lang={locale}
      style={{ backgroundImage: 'url(' + art + ')' }}
    >
      <header>
        <h2>{c.title}</h2>
        <button data-wren-home="" aria-label={c.home} onClick={onHome}>
          🗺️
        </button>
      </header>
      {stage === 'folded' ? (
        <div className="wren-work">
          <div className="wren-packet">
            {[80, 55, 30].map((radius, row) => (
              <div key={radius} className="wren-row">
                {[0, 15, 30].map((angle, col) => {
                  const hole = paper.find(
                    (p) => p.radius === radius && p.angle === angle,
                  );
                  return (
                    <button
                      key={angle}
                      ref={row === 0 && col === 0 ? firstPunch : undefined}
                      data-punch={radius + '-' + angle}
                      aria-label={c.cut + ' ' + (row * 3 + col + 1)}
                      aria-pressed={!!hole}
                      onClick={() => {
                        setPaper(punch(paper, { radius, angle, shape }));
                        setHint(false);
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="wren-punch-mark"
                        data-shape={hole?.shape}
                        data-guide={
                          !paper.length && radius === 55 && angle === 0
                            ? ''
                            : undefined
                        }
                      />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={'wren-display ' + stage}>
          <Flake paper={paper} />
        </div>
      )}
      <footer>
        <p role="status">
          {stage === 'hung'
            ? c.end
            : stage === 'open'
              ? c.hang
              : hint
                ? c.empty
                : c.cut}
        </p>
        {stage === 'folded' ? (
          <>
            <button
              aria-label={c.cut + ' ●'}
              aria-pressed={shape === 'circle'}
              onClick={() => setShape('circle')}
            >
              ●
            </button>
            <button
              data-diamond=""
              aria-label={c.cut + ' ◆'}
              aria-pressed={shape === 'diamond'}
              onClick={() => setShape('diamond')}
            >
              ◆
            </button>
            <button
              aria-label={c.undo}
              data-undo=""
              disabled={!paper.length}
              onClick={() => setPaper(paper.slice(0, -1))}
            >
              ↶
            </button>
            <button
              data-unfold=""
              aria-label={c.open}
              onClick={() => (paper.length ? setStage('open') : setHint(true))}
            >
              ◢ ➜ ❄
            </button>
          </>
        ) : stage === 'open' ? (
          <>
            <button
              ref={refold}
              data-refold=""
              aria-label={c.fold}
              onClick={() => setStage('folded')}
            >
              ❄ ➜ ◢
            </button>
            <button
              data-hang=""
              aria-label={c.hang}
              onClick={() => setStage('hung')}
            >
              ❄ ➜ 🪟
            </button>
          </>
        ) : (
          <button
            ref={replay}
            aria-label={c.again}
            data-wren-replay=""
            onClick={() => {
              setPaper(blank);
              setHint(false);
              setShape('circle');
              setStage('folded');
            }}
          >
            ↻
          </button>
        )}
      </footer>
    </section>
  );
}
