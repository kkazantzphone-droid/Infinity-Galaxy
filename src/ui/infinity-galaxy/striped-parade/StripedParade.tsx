import { useLayoutEffect, useRef, useState } from 'react';
import { StoryButton } from '../StoryButton';
import { Print, Proof, Studio } from './ParadeArt';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { bands, period } from './screen';
import { paradeCopy } from './copy';
import './parade.css';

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
  function turn(index: number) {
    setTurns((previous) =>
      previous.map((t, j) => (j === index ? (t + 1) % period : t)),
    );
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
        <h2>{c.title}</h2>
        <StoryButton aria-label={c.home} data-nyla-home="" press={onHome}>
          🗺️
        </StoryButton>
      </header>
      {done ? (
        <div className="nyla-ending">
          {saved.map(([a, b], i) => (
            <div key={i} data-kept={[a, b].join(',')}>
              <StoryButton
                className="nyla-turn-print"
                data-nyla-turn-print={i}
                aria-label={c.turn}
                press={() => turn(i)}
              >
                <Print
                  round={i}
                  offset={(b + (turns[i] ?? 0)) % period}
                  width={1}
                />
              </StoryButton>
              <div className="nyla-pins">
                <Proof round={i} pose={a} />
                <Proof round={i} pose={b} />
                <button
                  data-turn={i}
                  aria-label={c.turn}
                  onClick={() => turn(i)}
                >
                  ▶
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <Studio
            key={round}
            round={round}
            offset={offset}
            width={width}
            first={first}
            onMove={move}
            onCancel={(value) => {
              slide(value);
              say(hint);
            }}
          />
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
            <StoryButton data-pin="" aria-label={c.pin} press={pin}>
              📌
            </StoryButton>
          </div>
        </>
      )}
      <div className="nyla-status">
        {!done &&
          [c.start, c.mix, c.same, c.second].map((text) => (
            <p aria-hidden="true" key={text}>
              {text}
            </p>
          ))}
        <p role="status">{done ? c.end : c[hint]}</p>
      </div>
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
