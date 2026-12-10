import { useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import stage from './stage.webp';
import applause from './applause.webp';
import { theatreCopy } from './copy';
import {
  acts,
  nextCue,
  opening,
  stageAction,
  type Distance,
  type Puppet,
} from './performance';
import './shadow-theatre.css';

const silhouettes: Record<Puppet, string> = {
  rabbit:
    'M15 68C11 63 5 64 5 70c0 6 6 9 11 8 3 8 11 11 22 11h20c5 0 7-3 3-6l-9-3c4-3 7-5 10-10 4 5 7 11 7 16 0 3 6 3 10 3h7c4 0 4-4 0-5l-7-3c0-7-1-14-4-20 8-1 16-4 18-9 1-2-1-5-5-5-1-5-5-9-15-11 0-10-2-27-7-30-5-3-7 12-4 27-6-12-14-25-20-25-6 2 3 19 13 32-5 3-8 7-9 11-13-7-28-3-35 6-3 4-5 8-6 13Z',
  leaf: 'M45 95l2-15c-10 3-18 1-23-4-5-5-3-10 4-9-9-4-21-9-20-16 0-6 7-6 15-3-8-7-16-16-12-22 4-4 11-1 18 5-6-10-8-18-3-21 6-3 12 4 16 13-1-11 3-21 9-22 7 1 11 12 9 24 6-10 14-14 18-10 4 4 0 13-6 21 9-6 17-8 20-3 3 7-6 14-15 20 9-2 17 0 16 6-1 7-12 13-23 15 7 1 8 6 2 10-5 4-12 5-19 2l-2 13Z',
  bird: 'M5 70l21-20c4-11 14-18 26-18 1-12 10-19 21-18 9 1 16 7 17 15l9 5-11 4c-4 14-12 23-25 28l-3 11 9 2-1 3-16-2 4-13-5 1-7 10 7 3-2 3-14-5 10-11c-8 0-15-3-19-6L7 75l3-7Z',
};
const shadowWidth = { 1: 160, 2: 112, 3: 74 } as const;
const lampX = { 1: 386, 2: 291, 3: 196 } as const;
const sizeWord = { 1: 'large', 2: 'medium', 3: 'small' } as const;

function Lamp() {
  return (
    <g stroke="#402a20" strokeWidth="2.4" strokeLinejoin="round">
      <path d="M11 13V9a8 8 0 0 1 16 0v4" fill="none" />
      <path d="m9 12 3 19h14l4-19z" fill="#ffe781" />
      <path d="m11 10 16 .3 4.5 4.2h-25zM11 31h16l3 4H8z" fill="#c3873e" />
      <path
        d="M19 18c0 4-6 6-3 10 1.8 2.8 7 1.8 7-1.6 0-2.7-2.3-5-4-8.4Z"
        fill="#ff9a39"
        stroke="none"
      />
    </g>
  );
}

function Projection({
  puppet,
  distance,
  target,
}: {
  puppet: Puppet;
  distance: Distance;
  target: Distance;
}) {
  const lamp = lampX[distance];
  const path = silhouettes[puppet];
  const shadow = shadowWidth[distance];
  const outline = shadowWidth[target];
  return (
    <svg
      className="theatre-projection"
      viewBox="0 0 600 400"
      aria-hidden="true"
    >
      <svg
        data-theatre-shadow=""
        x={354 - shadow / 2}
        y={164 - shadow / 2}
        width={shadow}
        height={shadow}
        viewBox="0 0 100 100"
      >
        <path d={path} fill="#3c2d34" />
      </svg>
      <svg
        data-theatre-outline=""
        x={354 - outline / 2}
        y={164 - outline / 2}
        width={outline}
        height={outline}
        viewBox="0 0 100 100"
        overflow="visible"
      >
        <path
          d={path}
          fill="none"
          stroke="#fff0b0"
          strokeWidth="4"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d={path}
          fill="none"
          stroke={target === distance ? '#29765b' : '#9a552d'}
          strokeWidth="2"
          strokeDasharray={target === distance ? undefined : '5 4'}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <path d={`M${lamp} 306 490 274v47Z`} fill="#fff09f" opacity=".34" />
      <path
        d="M169 331h334"
        stroke="#442e29"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {Object.values(lampX).map((x) => (
        <circle key={x} cx={x} cy="331" r="3" fill="#f3c878" />
      ))}
      <path d="M474 330v-28" stroke="#342e30" strokeWidth="3" />
      <svg x="451" y="270" width="46" height="46" viewBox="0 0 100 100">
        <path d={path} fill="#453345" stroke="#ffe0a2" strokeWidth="2" />
      </svg>
      <svg
        data-theatre-lantern=""
        x={lamp - 21}
        y="291"
        width="42"
        height="40"
        viewBox="0 0 38 36"
      >
        <Lamp />
      </svg>
    </svg>
  );
}

function FoldedMap() {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true">
      <path
        d="m3 9 10-4 10 4 10-4v24l-10 4-10-4-10 4z"
        fill="#f7dfb2"
        stroke="#44303e"
        strokeWidth="2"
      />
      <path
        d="M13 6v22m10-18v21"
        fill="none"
        stroke="#ac7d56"
        strokeWidth="2"
      />
      <path
        d="m7 21 4-5 5 3 9-5 4 2"
        fill="none"
        stroke="#4d806a"
        strokeWidth="2.5"
        strokeDasharray="3 2"
      />
    </svg>
  );
}

function StageCord() {
  return (
    <svg viewBox="0 0 70 122" aria-hidden="true">
      <path d="M35 0v55" stroke="#573024" strokeWidth="8" />
      <path
        d="M35 0v55"
        stroke="#ffd574"
        strokeWidth="5"
        strokeDasharray="5 2"
      />
      <ellipse
        cx="35"
        cy="68"
        rx="14"
        ry="17"
        fill="#64352c"
        stroke="#512e26"
        strokeWidth="9"
      />
      <ellipse
        cx="35"
        cy="68"
        rx="14"
        ry="17"
        fill="none"
        stroke="#ffda79"
        strokeWidth="5"
      />
      <path
        d="M35 89v19m-11-8 11 12 11-12"
        fill="none"
        stroke="#412d31"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M35 89v19m-11-8 11 12 11-12"
        fill="none"
        stroke="#fff4af"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShadowTheatre({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(stageAction, opening);
  const copy = theatreCopy(locale);
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const cord = useRef<HTMLButtonElement>(null);
  const { scene, distance, retry } = state;
  const puppet = scene === 'curtain' || scene === 'applause' ? null : scene;
  const target = puppet ? acts[puppet].target : undefined;
  const cue = nextCue(state);

  useLayoutEffect(() => {
    if (scene === 'curtain') cord.current?.focus();
    else heading.current?.focus();
  }, [scene]);

  function keyboard(event: KeyboardEvent<HTMLElement>) {
    if (
      !puppet ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.metaKey
    )
      return;
    const direction =
      event.key === 'ArrowLeft'
        ? 'farther'
        : event.key === 'ArrowRight'
          ? 'nearer'
          : null;
    if (direction) {
      event.preventDefault();
      if (!event.repeat) act(direction);
    } else if (
      event.target === heading.current &&
      (event.key === 'Enter' || event.key === ' ')
    ) {
      event.preventDefault();
      if (!event.repeat) act('match');
    }
  }

  return (
    <section
      className="shadow-theatre"
      lang={locale}
      aria-labelledby={id}
      onKeyDown={keyboard}
      data-shadow-theatre=""
      data-theatre-scene={scene}
      data-theatre-distance={distance}
      data-theatre-target={target}
      data-theatre-retry={retry}
    >
      <header className="theatre-head">
        <h2 id={id} tabIndex={-1} ref={heading}>
          {scene === 'applause' ? copy.finale : copy.title}
        </h2>
        <button
          type="button"
          className="theatre-home"
          data-theatre-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <FoldedMap />
          <span>{copy.home}</span>
        </button>
      </header>
      <figure className="theatre-stage">
        <img
          data-theatre-art=""
          alt={copy.scenes[scene]}
          src={scene === 'applause' ? applause : stage}
          draggable={false}
        />
        {puppet && target && (
          <Projection puppet={puppet} distance={distance} target={target} />
        )}
        {scene === 'curtain' && (
          <>
            <div className="theatre-curtains" aria-hidden="true" />
            <button
              type="button"
              className="theatre-cord"
              ref={cord}
              onClick={() => act('pull')}
              aria-label={copy.pull}
              data-theatre-action="pull"
              data-theatre-cue="true"
            >
              <StageCord />
              <span>{copy.pull}</span>
            </button>
          </>
        )}
      </figure>
      <div className="theatre-caption">
        <p>{copy.scenes[scene]}</p>
        <ol className="theatre-tickets" aria-label={copy.title}>
          {(['rabbit', 'leaf', 'bird'] as const).map((animal) => (
            <li
              key={animal}
              aria-label={copy.puppets[animal]}
              aria-current={scene === animal ? 'step' : undefined}
            >
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <path fill="currentColor" d={silhouettes[animal]} />
              </svg>
            </li>
          ))}
        </ol>
      </div>
      {puppet && target && cue && cue !== 'pull' && (
        <>
          <div className="theatre-controls">
            {(['farther', 'nearer', 'match'] as const).map((action) => (
              <button
                type="button"
                key={action}
                data-theatre-action={action}
                data-theatre-cue={cue === action}
                aria-keyshortcuts={
                  action === 'farther'
                    ? 'ArrowLeft'
                    : action === 'nearer'
                      ? 'ArrowRight'
                      : undefined
                }
                aria-disabled={
                  (action === 'nearer' && distance === 1) ||
                  (action === 'farther' && distance === 3) ||
                  undefined
                }
                onClick={() => act(action)}
              >
                <svg viewBox="0 0 70 36" aria-hidden="true">
                  {action === 'match' ? (
                    <path
                      d="m20 18 11 10 20-22"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ) : (
                    <>
                      <svg
                        x={action === 'nearer' ? 0 : 35}
                        width="35"
                        height="36"
                        viewBox="0 0 38 36"
                      >
                        <Lamp />
                      </svg>
                      <path
                        d={
                          action === 'nearer'
                            ? 'M37 18h25m-9-9 9 9-9 9'
                            : 'M33 18H8m9-9-9 9 9 9'
                        }
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </>
                  )}
                </svg>
                <span>{copy[action]}</span>
              </button>
            ))}
          </div>
          <p className="theatre-hint" role="status" aria-atomic="true">
            {retry && <strong>{copy.retry} </strong>}
            {copy.hints[cue]}
            <span className="theatre-sr">
              {' '}
              {copy.sizes(
                copy[sizeWord[distance]],
                copy[sizeWord[target]],
              )}{' '}
              {copy.keyboard}
            </span>
          </p>
        </>
      )}
    </section>
  );
}
