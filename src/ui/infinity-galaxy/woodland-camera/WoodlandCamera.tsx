import { useEffect, useId, useLayoutEffect, useReducer, useRef } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import clearing from './clearing.webp';
import portrait from './portrait.webp';
import { animals, friendInFrame, opening, sight, takePicture } from './camera';
import type { Crop, Direction, Friend } from './camera';
import { cameraCopy } from './copy';
import './woodland-camera.css';

type IconName =
  Direction | 'shutter' | 'home' | 'move' | 'replay' | 'photo' | 'miss';
const directions = ['left', 'up', 'down', 'right'] as const;
const rotation = { left: 180, up: 270, down: 90, right: 0 };
const arrowKeys: Readonly<Record<string, Direction | undefined>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 36 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {directions.some((direction) => name === direction) && (
        <path
          transform={`rotate(${rotation[name as Direction]} 18 16)`}
          d="M5 16h24m-9-9 9 9-9 9"
        />
      )}
      {name === 'home' && (
        <>
          <path
            d="m2 8 10-5 12 5 10-5v21l-10 5-12-5-10 5Z"
            fill="#f3ddb0"
            stroke="#514333"
            strokeWidth="2"
          />
          <path d="M12 4v19m12-14v19" stroke="#b48b60" strokeWidth="1.5" />
          <path
            d="m6 19 5-6 7 3 10-5"
            stroke="#497b61"
            strokeDasharray="3 3"
            strokeWidth="2"
          />
        </>
      )}
      {name === 'shutter' && (
        <>
          <path
            d="M3 9h7l3-5h9l3 5h8v19H3Z"
            fill="#e1ae63"
            stroke="#493a29"
            strokeWidth="2.4"
          />
          <circle
            cx="18"
            cy="18"
            r="7"
            fill="#45646a"
            stroke="#fff1ce"
            strokeWidth="2"
          />
          <circle cx="16" cy="16" r="1.6" fill="#fff1ce" stroke="none" />
          <path d="M27 12h3" stroke="#fff1ce" />
        </>
      )}
      {name === 'move' && (
        <path d="M18 3v26M5 16h26M13 8l5-5 5 5M13 24l5 5 5-5M10 11l-5 5 5 5m16-10 5 5-5 5" />
      )}
      {name === 'replay' && (
        <path d="M30 11C24-1 6 4 7 17s18 18 24 6m0-20v9h-10" />
      )}
      {name === 'photo' && <path d="m6 16 8 8L30 7" />}
      {name === 'miss' && <path d="M12 10c0-7 14-8 14 0 0 5-8 6-8 11m0 5v.1" />}
    </svg>
  );
}

function CropPhoto({
  crop,
  label,
  clue,
  photo,
  outtake,
}: {
  crop: Crop;
  label: string;
  clue?: Friend;
  photo?: Friend;
  outtake?: boolean;
}) {
  // The clearing fills a 600 × 400 artboard. Re-use that exact exposure in the album.
  return (
    <svg
      className="camera-crop"
      role="img"
      aria-label={label}
      data-camera-clue={clue}
      data-camera-photo={photo}
      data-camera-outtake={outtake ? '' : undefined}
      viewBox={`${crop.left * 6} ${crop.top * 4} ${crop.width * 6} ${crop.height * 4}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <image href={clearing} width="600" height="400" />
    </svg>
  );
}

export function WoodlandCamera({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [state, act] = useReducer(takePicture, opening);
  const copy = cameraCopy(locale);
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const animal = animals[state.subject];
  const view = sight(state.aim);
  const seen = friendInFrame(state.aim);
  const complete = state.phase === 'portrait';
  const developing = state.phase === 'photo';
  const canAim = !complete && !developing;
  const moveCue = canAim && (!state.moved || state.phase === 'miss');
  useEffect(() => {
    if (!developing) return;
    const timer = window.setTimeout(() => act({ type: 'develop' }), 1650);
    return () => window.clearTimeout(timer);
  }, [developing]);
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [complete]);

  function pointAtScene(event: MouseEvent<HTMLButtonElement>) {
    if (!canAim) return;
    if (event.detail === 0) {
      act({ type: 'shutter' });
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    act({
      type: 'point',
      point: {
        x: ((event.clientX - rect.left) * 100) / rect.width,
        y: ((event.clientY - rect.top) * 100) / rect.height,
      },
    });
  }
  function nudge(event: KeyboardEvent<HTMLElement>) {
    const direction = arrowKeys[event.key];
    if (
      !direction ||
      !canAim ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    if ((event.target as HTMLElement).closest('[data-camera-action="home"]'))
      return;
    event.preventDefault();
    event.stopPropagation();
    act({ type: 'nudge', direction });
  }

  const note = complete
    ? copy.portrait
    : developing
      ? copy.photo
      : state.phase === 'miss'
        ? copy.miss
        : state.moved
          ? copy.ready
          : copy.aim;
  return (
    <section
      className="woodland-camera"
      data-woodland-camera=""
      data-camera-phase={state.phase}
      data-camera-subject={animal.name}
      data-camera-count={state.photos.length}
      data-camera-x={state.aim.x}
      data-camera-y={state.aim.y}
      aria-labelledby={titleId}
      lang={locale}
      onKeyDown={nudge}
    >
      <header className="camera-head">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {complete ? copy.ending : copy.title}
        </h2>
        <button
          type="button"
          className="camera-home"
          data-camera-action="home"
          aria-label={copy.home}
          onClick={onHome}
        >
          <Icon name="home" />
          <span>{copy.home}</span>
        </button>
      </header>
      <div className="camera-desk">
        {!complete && (
          <div className="camera-assignment">
            <div className="camera-paper">
              <CropPhoto
                crop={animal.clue}
                clue={animal.name}
                label={copy[animal.name]}
              />
            </div>
            <div>
              <small>{copy.find}</small>
              <strong>{copy[animal.name]}</strong>
            </div>
          </div>
        )}
        <div className="camera-album" role="group" aria-label={copy.album}>
          {animals.map(({ name }, index) => {
            const print = state.photos[index];
            return (
              <span
                key={name}
                className={print ? 'camera-print' : 'camera-empty'}
              >
                {print ? (
                  <CropPhoto
                    crop={print.crop}
                    photo={print.friend}
                    label={copy[print.friend]}
                  />
                ) : (
                  <Icon name="shutter" />
                )}
              </span>
            );
          })}
        </div>
      </div>
      <div className="camera-body">
        {complete ? (
          <img
            className="camera-art"
            data-camera-art=""
            src={portrait}
            alt={copy.portrait}
            draggable={false}
          />
        ) : (
          <button
            type="button"
            className="camera-scene"
            data-camera-scene=""
            aria-label={copy.scene}
            aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Enter Space"
            aria-disabled={!canAim}
            onClick={pointAtScene}
          >
            <img
              className="camera-art"
              data-camera-art=""
              src={clearing}
              alt=""
              draggable={false}
            />
            <span
              className="camera-sight"
              data-camera-sight=""
              data-camera-cue={moveCue}
              style={{
                left: view.left + '%',
                top: view.top + '%',
                width: view.width + '%',
                height: view.height + '%',
              }}
              aria-hidden="true"
            >
              {state.phase === 'miss' && (
                <CropPhoto crop={view} label={copy.miss} outtake />
              )}
              <i />
              <i />
              <i />
              <i />
              {(moveCue || developing) && (
                <span className="camera-in-frame">
                  <Icon
                    name={
                      developing
                        ? 'photo'
                        : state.phase === 'miss'
                          ? 'miss'
                          : 'move'
                    }
                  />
                </span>
              )}
            </span>
          </button>
        )}
      </div>
      {!complete && (
        <div className="camera-controls">
          <div className="camera-directions">
            {directions.map((direction) => (
              <button
                key={direction}
                type="button"
                data-camera-action={direction}
                aria-label={copy[direction]}
                aria-disabled={!canAim}
                onClick={() => act({ type: 'nudge', direction })}
              >
                <Icon name={direction} />
              </button>
            ))}
          </div>
          <button
            className="camera-shutter"
            type="button"
            aria-label={copy.shutter}
            data-camera-action="shutter"
            data-camera-cue={canAim && !moveCue}
            aria-disabled={!canAim}
            onClick={() => act({ type: 'shutter' })}
          >
            <Icon name="shutter" />
            <span>{copy.shutter}</span>
          </button>
        </div>
      )}
      <div className="camera-foot">
        <p role="status" aria-atomic="true">
          {note}
          {canAim && (
            <span className="camera-spoken">
              {' '}
              {copy.frame(seen ? copy[seen] : copy.trees)}
            </span>
          )}
        </p>
        {complete && (
          <button
            type="button"
            data-camera-action="replay"
            onClick={() => act({ type: 'replay' })}
          >
            <Icon name="replay" />
            {copy.replay}
          </button>
        )}
      </div>
    </section>
  );
}
