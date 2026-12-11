import { useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { clearings, canMarkView, project } from './view';
import { perchCopy } from './copy';
import art from './perch.webp';
import './perch.css';

function View({ round, eye }: { round: number; eye: number }) {
  const clearing = clearings[round === 0 ? 0 : 1];
  const friend = project(clearing.friend, eye),
    flag = project(clearing.flag, eye);
  return (
    <svg aria-hidden="true" viewBox="0 0 100 48" data-view={eye}>
      <rect width="100" height="48" fill="#c8e7d4" />
      <image
        href={art}
        x={-264 - eye * 2}
        y="-107"
        width="500"
        height="326"
        preserveAspectRatio="none"
      />
      <g
        transform={`translate(${friend.left} 23) scale(${(friend.right - friend.left) / 20})`}
      >
        {round === 0 ? (
          <g fill="#f3d9aa" stroke="#674a39" strokeWidth=".7">
            <ellipse cx="9" cy="12" rx="8" ry="5" />
            <circle cx="14" cy="8" r="4.3" />
            <ellipse cx="13" cy="3" rx="1.5" ry="5" />
            <ellipse cx="16" cy="3" rx="1.4" ry="4" />
            <circle cx="16" cy="7.6" r=".6" fill="#282b32" />
            <circle cx="2" cy="11" r="2" fill="#fff5df" />
          </g>
        ) : (
          <g fill="#c86430" stroke="#733b27" strokeWidth=".7">
            <path d="M1 7 Q2 15 8 15 Q15 19 18 12 L18 7 L19 2 L15 5 L11 2 L12 8 Q9 8 7 12 Z" />
            <path d="M1 7 L6 11 L4 12 Z" fill="ivory" />
            <path d="M12 9 L18 9 L16 12 Z" fill="ivory" />
            <circle cx="16" cy="8" r=".7" fill="#24150d" />
          </g>
        )}
      </g>
      <g
        transform={`translate(${flag.left} 18) scale(${(flag.right - flag.left) / 10})`}
      >
        <path d="M.8 1V23" stroke="#764524" strokeWidth="1.6" />
        <path
          d="M1 1L10 4L1 9Z"
          fill={round ? '#f7bc44' : '#e86a68'}
          stroke="#70401c"
          strokeWidth=".6"
        />
      </g>
      {[...clearing.posts].reverse().map((post) => {
        const p = project(post, eye),
          w = p.right - p.left;
        return (
          <g
            key={post.x}
            transform={`translate(${p.left} 0) scale(${w / 10} 1)`}
          >
            <rect width="10" height="48" fill="#79502e" />
            <path
              d="M1 0Q5 9 2 22T3 48 M7 0Q4 14 7 22T7 48"
              stroke="#ac8050"
              fill="none"
              strokeWidth="1.2"
            />
            <ellipse cx="5" cy="19" rx="1.3" ry="3" fill="#634023" />
          </g>
        );
      })}
    </svg>
  );
}
export function BirdwatchingPerch({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = perchCopy(locale),
    [eye, setEye] = useState(0),
    [marks, setMarks] = useState<number[]>([]),
    [miss, setMiss] = useState(false);
  const first = useRef<HTMLButtonElement>(null),
    replay = useRef<HTMLButtonElement>(null);
  const round = marks.length,
    done = round === 2,
    ready = !done && canMarkView(clearings[round === 0 ? 0 : 1], eye);
  useLayoutEffect(() => {
    (done ? replay : first).current?.focus({ preventScroll: true });
  }, [done, round]);
  function move(value: number) {
    setEye(Math.max(-3, Math.min(3, value)));
    setMiss(false);
  }
  function mark() {
    if (!ready) {
      setMiss(true);
      return;
    }
    setMarks([...marks, eye]);
    move(0);
  }
  return (
    <section
      className="vera"
      data-parallax-perch=""
      data-stage={round}
      lang={locale}
    >
      <header>
        <img alt="" src={art} />
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-vera-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {done ? (
        <div className="vera-views">
          {marks.map((pos, i) => (
            <View key={i} round={i} eye={pos} />
          ))}
        </div>
      ) : (
        <>
          <div className="vera-target" aria-hidden="true">
            {round ? '🦊' : '🐇'} + 🚩
          </div>
          <View round={round} eye={eye} />
          <div className="vera-controls">
            <button
              data-left=""
              ref={first}
              aria-label={c.left}
              onClick={() => move(eye - 0.25)}
            >
              ◀
            </button>
            <input
              aria-label={c.eye}
              type="range"
              min="-3"
              max="3"
              step=".25"
              value={eye}
              onChange={(e) => move(Number(e.target.value))}
            />
            <button
              data-right=""
              aria-label={c.right}
              onClick={() => move(eye + 0.25)}
            >
              ▶
            </button>
            <button data-mark="" aria-label={c.mark} onClick={mark}>
              🪑{ready ? ' ✓' : ''}
            </button>
          </div>
        </>
      )}
      <p role="status">
        {done ? c.end : ready ? c.ready : miss ? c.miss : c.start}
      </p>
      {done && (
        <button
          ref={replay}
          data-vera-replay=""
          aria-label={c.again}
          onClick={() => {
            setMarks([]);
            move(0);
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
