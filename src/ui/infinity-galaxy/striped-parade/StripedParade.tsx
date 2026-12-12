import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { bands, period } from './screen';
import { paradeCopy } from './copy';
import art from './studio.webp';
import './parade.css';

function Animal({ bird, pose }: { bird: boolean; pose: number }) {
  const lift = [0, 5, 10, 5][pose] ?? 0;
  if (bird)
    return (
      <g transform={`translate(${pose * 4} ${-lift / 2})`}>
        <path
          d="M22 30 Q28 21 38 24 Q42 13 48 19 Q52 25 46 28 Q39 38 29 32 L18 36Z"
          fill="#ffda75"
        />
        <path
          d="M32 27 Q20 23 19 10 Q28 10 38 25Z"
          transform={`rotate(${[-32, 15, 62, 20][pose]} 35 26)`}
          fill="#85d4d8"
        />
        <path d="M49 22l6 2-6 2Z" fill="#ef9961" />
        <circle cx="46" cy="21" r="1" fill="#302b3e" />
      </g>
    );
  return (
    <g transform={`translate(${pose * 3} ${-lift})`} fill="#ffe5b1">
      <ellipse
        cx="34"
        cy="31"
        rx={pose === 2 ? 13 : 10}
        ry={pose === 2 ? 5 : 7}
      />
      <circle cx="43" cy="25" r="5.6" />
      <path d="M40 23Q30 8 34 8Q39 9 44 22 M44 22Q40 7 44 8Q49 12 47 23Z" />
      <circle cx="24" cy="29" r="3.3" />
      <path
        d={
          pose === 2
            ? 'M28 31l-13 9q-1 2 4 1l14-7 M39 32l14 3q4 2-2 2l-15-2'
            : 'M29 33q-6 7 3 7l5-.6q2-1-3-2 M40 32l4 5 5 .4q2 2-7 2l-5-5'
        }
      />
      <circle cx="45" cy="24" r="1" fill="#36283a" />
    </g>
  );
}
function Print({
  round,
  offset,
  width,
}: {
  round: number;
  offset: number;
  width: number;
}) {
  const id = useId(),
    visible = bands(offset, width);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 84 46"
      data-offset={offset}
      data-width={width}
    >
      <defs>
        {[0, 1, 2, 3].map((p) => (
          <mask
            id={id + p}
            key={p}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="84"
            height="46"
          >
            {visible
              .filter((b) => b.pose === p)
              .flatMap((b) =>
                Array.from({ length: 42 }, (_, i) => (
                  <rect
                    key={i + '-' + b.left}
                    x={i * 2 + b.left / 2}
                    y="0"
                    width={(b.right - b.left) / 2}
                    height="46"
                    fill="white"
                  />
                )),
              )}
          </mask>
        ))}
      </defs>
      <rect width="84" height="46" fill="#54384e" />
      {[0, 1, 2, 3].map((p) => (
        <g key={p} mask={`url(#${id + p})`}>
          <rect width="84" height="46" fill="#a16b85" />
          <Animal bird={round === 1} pose={p} />
          <path
            d="M0 43Q14 39 28 43T55 42T84 43"
            stroke="#bce0c4"
            fill="none"
          />
        </g>
      ))}
    </svg>
  );
}
function Proof({ round, pose }: { round: number; pose: number }) {
  return (
    <svg aria-hidden="true" viewBox="12 0 60 43">
      <Animal bird={round === 1} pose={pose} />
    </svg>
  );
}
export function StripedParade({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = paradeCopy(locale),
    [offset, slide] = useState(0),
    [width, open] = useState(2),
    [first, pinFirst] = useState<number | null>(null),
    [saved, save] = useState<[number, number][]>([]),
    [turns, setTurns] = useState([0, 0]),
    [hint, say] = useState<'start' | 'mix' | 'same' | 'second'>('start');
  const focus = useRef<HTMLButtonElement>(null),
    again = useRef<HTMLButtonElement>(null),
    round = saved.length,
    done = round === 2;
  useLayoutEffect(() => {
    (done ? again : focus).current?.focus({ preventScroll: true });
  }, [round, done]);
  function move(x: number) {
    slide(x);
    say(first === null ? 'start' : 'second');
  }
  function reset() {
    slide(0);
    open(2);
    pinFirst(null);
    say('start');
  }
  function pin() {
    const view = bands(offset, width);
    if (view.length !== 1 || !view[0]) {
      say('mix');
      return;
    }
    const pose = view[0].pose;
    if (first === null) {
      pinFirst(pose);
      say('second');
      return;
    }
    if (pose === first) {
      say('same');
      return;
    }
    save([...saved, [first, pose]]);
    reset();
  }
  return (
    <section
      className="nyla"
      data-striped-parade=""
      data-stage={round}
      lang={locale}
    >
      <header>
        <span>
          <img src={art} alt="" />
        </span>
        <h2>{c.title}</h2>
        <button aria-label={c.home} data-nyla-home="" onClick={onHome}>
          🗺️
        </button>
      </header>
      {done ? (
        <div className="nyla-ending">
          {saved.map(([a, b], i) => (
            <div key={i} data-kept={[a, b].join(',')}>
              <Print
                round={i}
                offset={(b + (turns[i] ?? 0)) % period}
                width={1}
              />
              <div className="nyla-pins">
                <Proof round={i} pose={a} />
                <Proof round={i} pose={b} />
                <button
                  data-turn={i}
                  aria-label={c.turn}
                  onClick={() =>
                    setTurns(
                      turns.map((t, j) => (i === j ? (t + 1) % period : t)),
                    )
                  }
                >
                  ▶
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <Print round={round} offset={offset} width={width} />
          <div className="nyla-rail">
            <button
              ref={focus}
              data-left=""
              aria-label={c.left}
              onClick={() => move((offset + 3.5) % 4)}
            >
              ◀
            </button>
            <input
              type="range"
              min="0"
              max="4"
              step=".25"
              value={offset}
              aria-label={c.screen}
              onChange={(e) => move(Number(e.target.value))}
            />
            <button
              data-right=""
              aria-label={c.right}
              onClick={() => move((offset + 0.5) % 4)}
            >
              ▶
            </button>
          </div>
          <div className="nyla-pins">
            <button
              data-slit=""
              aria-label={c.slit}
              onClick={() => {
                open(width === 1 ? 2 : 1);
                say(first === null ? 'start' : 'second');
              }}
            >
              {width === 1 ? '▏▏▏' : '▌▌▌'}
            </button>
            {first === null ? (
              <span aria-hidden="true">◇</span>
            ) : (
              <Proof round={round} pose={first} />
            )}
            <span aria-hidden="true">◇</span>
            <button data-pin="" aria-label={c.pin} onClick={pin}>
              📌
            </button>
          </div>
        </>
      )}
      <p role="status">{done ? c.end : c[hint]}</p>
      {done && (
        <button
          ref={again}
          data-nyla-replay=""
          aria-label={c.again}
          onClick={() => {
            save([]);
            setTurns([0, 0]);
            reset();
          }}
        >
          ↻
        </button>
      )}
    </section>
  );
}
