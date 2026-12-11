import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { KeyboardEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { choirCopy } from './copy';
import { bells, first, perform, tunes, type Bell } from './performance';
import stage from './choir-stage.webp';
import './firefly-bell-choir.css';

function Mark({ bell }: { bell: Bell }) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
      {bell === 'star' && (
        <path d="m16 2.7 4 8.4 9.3 1.3-6.7 6.6 1.6 9.3-8.2-4.4-8.3 4.4 1.6-9.3-6.7-6.6 9.3-1.3Z" />
      )}
      {bell === 'moon' && (
        <path d="M22.4 3.2A13.3 13.3 0 1 0 29 22.1 12.1 12.1 0 0 1 22.4 3.2Z" />
      )}
      {bell === 'leaf' && (
        <>
          <path d="M26.9 3.9C9.2 4.5 3.4 10.3 5.2 19.1c.3 1.6 1.3 3.1 2.2 4.2l12.2-12c-2.2 4.4-6.5 9.2-10.4 13.5C20.8 30.1 29.4 16.3 26.9 3.9Z" />
          <path d="m4.2 28.5 5.4-7.1 2.3 1.8-5.3 7.1z" />
        </>
      )}
    </svg>
  );
}

function ringTone(context: AudioContext | null, bell: Bell) {
  if (!context || context.state !== 'running') return;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  const start = context.currentTime;
  oscillator.type = 'triangle';
  oscillator.frequency.value = { star: 523.25, moon: 659.25, leaf: 783.99 }[
    bell
  ];
  volume.gain.setValueAtTime(0.001, start);
  volume.gain.exponentialRampToValueAtTime(0.12, start + 0.012);
  volume.gain.exponentialRampToValueAtTime(0.001, start + 0.6);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.62);
}

export function FireflyBellChoir({
  uiLocale,
  instructionLocale = uiLocale,
  onHome,
}: {
  readonly uiLocale: PrototypeLocale;
  readonly instructionLocale?: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const ui = choirCopy(uiLocale);
  const story = choirCopy(instructionLocale);
  const [state, dispatch] = useReducer(perform, first);
  const [sound, setSound] = useState<'on' | 'off' | 'unavailable'>('off');
  const audio = useRef<AudioContext | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = useId();
  const tune = tunes[state.round];
  const finished = tune === undefined;
  const playing = !finished && state.preview !== null;
  const showing = playing ? tune[state.preview ?? 0] : undefined;
  const target = tune?.[state.matched];
  const lit =
    showing ?? (state.round === 0 || state.retry ? target : undefined);

  useLayoutEffect(() => {
    heading.current?.focus();
  }, [finished]);

  useEffect(() => {
    if (!showing) return;
    ringTone(audio.current, showing);
    const timer = window.setTimeout(() => dispatch({ type: 'advance' }), 850);
    return () => window.clearTimeout(timer);
  }, [showing, state]);

  useEffect(
    () => () => {
      if (audio.current) void audio.current.close().catch(() => undefined);
      audio.current = null;
    },
    [],
  );

  async function toggleSound() {
    const active = audio.current;
    if (active) {
      audio.current = null;
      setSound('off');
      await active.close().catch(() => undefined);
      return;
    }
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      audio.current = context;
      setSound('on');
      await context.resume();
      if (audio.current === context) ringTone(context, 'star');
    } catch {
      if (context && audio.current !== context) return;
      audio.current = null;
      if (context) void context.close().catch(() => undefined);
      setSound('unavailable');
    }
  }

  function ring(bell: Bell) {
    ringTone(audio.current, bell);
    dispatch({ type: 'ring', bell });
  }

  function playKey(event: KeyboardEvent<HTMLElement>) {
    if (
      finished ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const bell = bells[['1', '2', '3'].indexOf(event.key)];
    if (bell) {
      event.preventDefault();
      if (!event.repeat) ring(bell);
    }
  }

  const soundLabel =
    sound === 'on' ? ui.soundOff : sound === 'off' ? ui.soundOn : ui.noSound;
  return (
    <section
      className="firefly-choir"
      data-firefly-choir=""
      data-choir-round={Math.min(state.round + 1, tunes.length)}
      data-choir-progress={state.matched}
      data-choir-lanterns={state.round}
      data-choir-finished={finished}
      onKeyDown={playKey}
      aria-labelledby={id}
      lang={uiLocale}
    >
      <header className="choir-heading">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {finished ? ui.ending : ui.title}
        </h2>
        <button
          type="button"
          className="choir-home"
          data-choir-home=""
          onClick={onHome}
        >
          <span aria-hidden="true">🗺️</span> {ui.map}
        </button>
      </header>
      <div className="choir-painting">
        <img src={stage} alt="" draggable={false} />
        <div
          className="choir-lamps"
          role="img"
          aria-label={ui.lamps(state.round)}
        >
          {bells.map((bell, index) => (
            <i key={bell} data-awake={index < state.round} />
          ))}
        </div>
        {!finished &&
          bells.map((bell, index) => (
            <button
              type="button"
              key={bell}
              className="choir-bell"
              data-choir-bell={bell}
              data-cued={bell === lit}
              data-retry={state.retry && bell === lit}
              aria-keyshortcuts={String(index + 1)}
              aria-label={ui.bells[bell]}
              onClick={() => ring(bell)}
            >
              <span className="choir-token" data-note={bell}>
                <Mark bell={bell} />
              </span>
            </button>
          ))}
        {finished && (
          <div className="choir-finale" aria-hidden="true">
            <i />
            <i />
            <i />
            <span>
              ♪ <b>♫</b> ♪
            </span>
          </div>
        )}
      </div>
      {!finished && (
        <div className="choir-music">
          <ol
            className="choir-score"
            lang={instructionLocale}
            aria-label={story.score}
          >
            {tune.map((bell, index) => (
              <li
                key={index}
                data-note={bell}
                data-done={index < state.matched}
                data-current={index === (state.preview ?? state.matched)}
                aria-current={index === state.matched ? 'step' : undefined}
              >
                <Mark bell={bell} />
                <span className="choir-sr">{story.bells[bell]}</span>
                {index < state.matched && <b aria-hidden="true">✓</b>}
              </li>
            ))}
          </ol>
          <button
            className="choir-replay"
            type="button"
            data-choir-replay=""
            onClick={() => dispatch({ type: 'show' })}
            aria-label={ui.replay}
            title={ui.replay}
          >
            <span aria-hidden="true">↻</span>
            <span>{ui.replay}</span>
          </button>
        </div>
      )}
      <div className="choir-foot">
        <p
          role="status"
          aria-atomic="true"
          lang={instructionLocale}
          data-choir-retry={state.retry}
        >
          {finished
            ? story.bow
            : state.retry
              ? story.retry
              : playing
                ? story.listen
                : story.echo}
          {target && (
            <span className="choir-sr"> {story.bells[showing ?? target]}</span>
          )}
        </p>
        {!finished && (
          <button
            className="choir-sound"
            type="button"
            aria-label={soundLabel}
            title={soundLabel}
            aria-pressed={sound === 'on'}
            disabled={sound === 'unavailable'}
            onClick={() => void toggleSound()}
          >
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M4 13h5l7-6v18l-7-6H4z" fill="currentColor" />
              <g
                stroke="currentColor"
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              >
                {sound === 'on' ? (
                  <path d="M20 11q5 5 0 10m4-14q9 9 0 18" />
                ) : (
                  <path d="m21 12 7 8m0-8-7 8" />
                )}
              </g>
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}
