import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  dockAtIsland,
  gullChart,
  moveOnGullChart,
  type GullCrossingState,
  type GullDirection,
} from '../../domain/infinity-galaxy/gull-crossing';
import { expeditionCopy } from '../../presentation/localisation/expedition-copy';
import { gullCrossingCopy } from '../../presentation/localisation/gull-crossing-copy';
import type { PrototypeLocale } from '../../presentation/localisation/locales';
import gullBoat from './art/gull-boat.webp';
import scout from './art/scout-ship.webp';
import './gull-crossing.css';

type Props = {
  readonly state: GullCrossingState;
  readonly uiLocale: PrototypeLocale;
  readonly instructionLocale: PrototypeLocale;
  readonly onChange: (state: GullCrossingState) => void;
} & (
  | { readonly onHome: () => void; readonly onExplore?: never }
  | { readonly onHome?: never; readonly onExplore: () => void }
);

const controls = [
  ['north', 'ArrowUp', '↑'],
  ['west', 'ArrowLeft', '←'],
  ['east', 'ArrowRight', '→'],
  ['south', 'ArrowDown', '↓'],
] as const;

const opposite = {
  north: 'south',
  west: 'east',
  south: 'north',
  east: 'west',
} as const;
const arrows = { north: '↑', south: '↓', east: '→', west: '←' } as const;
type Notice =
  { kind: 'drift'; back: GullDirection } | { kind: 'edge' | 'early' | 'away' };

const axes = Array.from({ length: gullChart.width }, (_, index) => index);
const goals = [
  gullChart.firstBuoy,
  gullChart.secondBuoy,
  gullChart.island,
] as const;
const landmarks: Partial<
  Record<number, 'start' | 'buoy1' | 'buoy2' | 'island'>
> = {
  [gullChart.start]: 'start',
  [gullChart.firstBuoy]: 'buoy1',
  [gullChart.secondBuoy]: 'buoy2',
  [gullChart.island]: 'island',
};

function rowOf(square: number) {
  return Math.floor(square / gullChart.width);
}

function columnOf(square: number) {
  return square % gullChart.width;
}

function distance(from: number, to: number) {
  return (
    Math.abs(rowOf(from) - rowOf(to)) + Math.abs(columnOf(from) - columnOf(to))
  );
}

function SideTripChart({
  state,
  story,
  ui,
  uiLocale,
  notice,
  steer,
  dock,
}: {
  readonly state: GullCrossingState;
  readonly story: ReturnType<typeof gullCrossingCopy>;
  readonly ui: ReturnType<typeof gullCrossingCopy>;
  readonly uiLocale: PrototypeLocale;
  readonly notice: Notice | null;
  readonly steer: (direction: GullDirection) => void;
  readonly dock: () => void;
}) {
  if (state.landed) {
    return (
      <div className="gull-arrival" data-gulls-arrival aria-hidden="true">
        <img src={gullBoat} alt="" draggable={false} />
        <i className="gull-lantern-light" />
        <i className="gull-island-light" />
      </div>
    );
  }
  const goal = goals[state.buoys];
  const row = rowOf(state.position);
  const column = columnOf(state.position);
  let cue: GullDirection | 'dock' = 'dock';
  if (notice?.kind === 'drift') cue = notice.back;
  else if (row !== rowOf(goal)) cue = row > rowOf(goal) ? 'north' : 'south';
  else if (column !== columnOf(goal))
    cue = column > columnOf(goal) ? 'west' : 'east';
  const next =
    cue === 'dock' ? state.position : moveOnGullChart(state, cue).position;

  return (
    <div className="gull-sea-map" role="group" aria-label={story.chart}>
      {axes.flatMap((y) =>
        axes.map((x) => {
          const square = y * gullChart.width + x;
          const here = square === state.position;
          const passed =
            (square === gullChart.firstBuoy && state.buoys >= 1) ||
            (square === gullChart.secondBuoy && state.buoys === 2);
          return (
            <div
              className="gull-sea-square"
              key={square}
              aria-hidden="true"
              style={{ gridColumn: x + 1, gridRow: y + 1 }}
              data-boat={here || undefined}
            >
              {passed && <span className="gull-spar" />}
              {here && (
                <img
                  className="gull-map-scout"
                  src={scout}
                  alt=""
                  draggable={false}
                />
              )}
            </div>
          );
        }),
      )}
      <button
        type="button"
        className="gull-step"
        lang={uiLocale}
        data-gulls-cue={cue}
        data-gulls-action={cue === 'dock' ? 'dock' : undefined}
        style={{ gridColumn: columnOf(next) + 1, gridRow: rowOf(next) + 1 }}
        data-island={
          (next === gullChart.island && state.buoys === 2) || undefined
        }
        data-gulls-recover={notice?.kind === 'drift' || undefined}
        aria-label={cue === 'dock' ? ui.dock : ui.follow(ui.directions[cue])}
        onClick={() => (cue === 'dock' ? dock() : steer(cue))}
      >
        {cue === 'dock' ? (
          <span className="gull-anchor" aria-hidden="true">
            ⚓
          </span>
        ) : (
          <>
            {(next === gullChart.firstBuoy ||
              next === gullChart.secondBuoy) && (
              <span className="gull-spar" aria-hidden="true" />
            )}
            <span className="gull-guide" aria-hidden="true">
              <i className="gull-wing" />
              <i className="gull-body" />
            </span>
            <b className="gull-course-arrow" aria-hidden="true">
              {arrows[cue]}
            </b>
          </>
        )}
      </button>
    </div>
  );
}

export function GullCrossing({
  state,
  uiLocale,
  instructionLocale,
  onChange,
  onExplore,
  onHome,
}: Props) {
  const story = gullCrossingCopy(instructionLocale);
  const ui = gullCrossingCopy(uiLocale);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const [notice, setNotice] = useState<Notice | null>(null);

  useLayoutEffect(() => {
    // Both editions first focus their outer game title when reopening a flight.
    const frame = requestAnimationFrame(() => heading.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [state.landed]);

  function steer(direction: GullDirection) {
    const next = moveOnGullChart(state, direction);
    if (next === state) {
      setNotice({ kind: 'edge' });
      return;
    }
    const goal = goals[state.buoys];
    setNotice(
      distance(next.position, goal) > distance(state.position, goal)
        ? { kind: 'drift', back: opposite[direction] }
        : null,
    );
    onChange(next);
  }

  function useArrow(event: KeyboardEvent<HTMLElement>) {
    if (
      state.landed ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const control = controls.find(([, key]) => key === event.key);
    if (!control) return;
    event.preventDefault();
    steer(control[0]);
  }

  function dock() {
    const next = dockAtIsland(state);
    if (next === state) {
      setNotice({ kind: state.buoys < 2 ? 'early' : 'away' });
      return;
    }
    setNotice(null);
    onChange(next);
  }

  return (
    <section
      className="gull-crossing"
      lang={instructionLocale}
      aria-labelledby={titleId}
      onKeyDown={useArrow}
      data-gulls-position={state.position}
      data-gulls-buoys={state.buoys}
      data-gulls-landed={state.landed}
      data-gulls-side-trip={onHome ? true : undefined}
    >
      <header className="gull-log">
        <h2 id={titleId} ref={heading} tabIndex={-1} data-gulls-heading>
          {state.landed ? story.landingTitle : story.title}
        </h2>
        {onHome ? (
          <button
            type="button"
            className="gull-home"
            lang={uiLocale}
            onClick={onHome}
            aria-label={ui.home}
            data-gulls-home
          >
            <span className="gull-folded-map" aria-hidden="true">
              <i />
            </span>
            {ui.map}
          </button>
        ) : (
          <p>{state.landed ? story.arrival : story.departure}</p>
        )}
      </header>
      <div className="gull-deck">
        {onHome ? (
          <SideTripChart
            state={state}
            story={story}
            ui={ui}
            uiLocale={uiLocale}
            notice={notice}
            steer={steer}
            dock={dock}
          />
        ) : (
          <table className="gull-chart">
            <caption>
              {story.chart} <span>↑ {story.northUp}</span>
            </caption>
            <thead>
              <tr>
                <td />
                {axes.map((column) => (
                  <th key={column} scope="col">
                    {column + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {axes.map((row) => (
                <tr key={row}>
                  <th scope="row">{row + 1}</th>
                  {axes.map((column) => {
                    const square = row * gullChart.width + column;
                    const landmark = landmarks[square];
                    const here = square === state.position;
                    return (
                      <td
                        key={column}
                        className="gull-square"
                        data-landmark={landmark}
                        aria-current={here ? 'location' : undefined}
                      >
                        {here ? (
                          <img
                            src={scout}
                            alt={story.scout}
                            draggable={false}
                          />
                        ) : (
                          <span className="gull-symbol" aria-hidden="true">
                            {landmark === 'buoy1' || landmark === 'buoy2' ? (
                              <>
                                <i className="gull-bird" />
                                {landmark === 'buoy2' && (
                                  <i className="gull-bird" />
                                )}
                              </>
                            ) : landmark === 'island' ? (
                              '✦'
                            ) : landmark === 'start' ? (
                              '⚓'
                            ) : (
                              '∿'
                            )}
                          </span>
                        )}
                        {landmark ? (
                          <span>{story[landmark]}</span>
                        ) : (
                          <span className="gull-hidden">{story.sea}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="gull-pilot">
          <div
            className={onHome ? 'gull-status gull-hidden' : 'gull-status'}
            role="status"
            aria-atomic="true"
          >
            <p>
              {story.position(
                rowOf(state.position) + 1,
                columnOf(state.position) + 1,
              )}{' '}
              {story.credit(state.buoys)}
            </p>
            {!state.landed && (
              <p className="gull-clue">{story.clues[state.buoys]}</p>
            )}
            {notice && <p className="gull-notice">{story[notice.kind]}</p>}
          </div>
          {state.landed ? (
            onHome ? (
              <p className="gull-welcome">{story.welcome}</p>
            ) : (
              <button
                type="button"
                lang={uiLocale}
                data-gulls-explore
                onClick={onExplore}
              >
                {expeditionCopy(uiLocale).replay}
              </button>
            )
          ) : (
            <fieldset lang={uiLocale}>
              <legend className={onHome ? 'gull-hidden' : undefined}>
                {ui.pilot}
              </legend>
              {!onHome && <p>{ui.keyboard}</p>}
              <div className="gull-helm">
                {controls.map(([direction, , arrow]) => (
                  <button
                    type="button"
                    key={direction}
                    data-gulls-action={direction}
                    aria-label={ui.directions[direction]}
                    onClick={() => steer(direction)}
                  >
                    <span aria-hidden="true">{arrow}</span>{' '}
                    {!onHome && ui.directions[direction]}
                  </button>
                ))}
              </div>
              {!onHome && (
                <button type="button" data-gulls-action="dock" onClick={dock}>
                  {ui.dock}
                </button>
              )}
            </fieldset>
          )}
        </div>
      </div>
    </section>
  );
}
