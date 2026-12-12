import { useLayoutEffect, useReducer, useRef } from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  course,
  empty,
  roots,
  shower,
  showGarden,
  soil,
  startingLand,
} from './terrain';
import type { Garden } from './terrain';
import { GardenArt } from './GardenArt';
import { rainCopy } from './copy';
import './garden.css';

type Action =
  | { type: 'move'; from: number; to: number }
  | { type: 'rain' | 'undo' | 'finish' | 'replay' };
interface Trip {
  now: Garden;
  previous: Garden[];
  showerNo: number;
}
const start = (): Trip => ({ now: empty(), previous: [], showerNo: 0 });
function act(trip: Trip, action: Action): Trip {
  const { now } = trip;
  if (action.type === 'replay') return start();
  if (action.type === 'undo') {
    const last = trip.previous.at(-1);
    return last
      ? { ...trip, now: last, previous: trip.previous.slice(0, -1) }
      : trip;
  }
  if (action.type === 'finish') return { ...trip, now: showGarden(now) };
  if (action.type === 'rain')
    return {
      ...trip,
      now: shower(now),
      showerNo: trip.showerNo + 1,
      previous: [...trip.previous.slice(-59), now],
    };
  if (action.type !== 'move') return trip;
  let next = soil(now, now.heldFrom === null ? action.from : action.to);
  if (
    action.from !== action.to &&
    now.heldFrom === null &&
    next.heldFrom !== null
  )
    next = soil(next, action.to);
  const changed = next.land !== now.land;
  return {
    ...trip,
    now: next,
    previous: changed ? [...trip.previous.slice(-59), now] : trip.previous,
  };
}
function suggestions(s: Garden) {
  if (s.finished || s.watered.length === 2) return [];
  if (s.heldFrom !== null) {
    const outside = [0, 4, 1, 3].find(
      (i) => i !== s.heldFrom && (s.land[i] ?? 7) < 7,
    );
    return outside === undefined ? [] : [outside];
  }
  const missed = roots.filter((id) => !s.watered.includes(id));
  if (
    [false, true].some((side) =>
      missed.some((id) => course(s.land, side).sink === id),
    )
  )
    return [];
  return missed.map((id) => (id === 10 ? 6 : 8));
}
const paths = {
  rain: 'M4 17q-3-7 4-9 3-10 12-4 5-2 7 4 7 5 1 11H7ZM9 23l-2 5m10-5-2 5m10-5-2 5',
  undo: 'M3 16 11 8m-8 8 8 7m-8-7h14q9 0 11 9',
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  finish:
    'M16 28V15m0 7q-6-9-11-7 2 8 11 7Zm0 1q8-10 13-7-2 7-13 7Zm-3-13Q5 7 9 3q4-3 7 3 2-7 7-4 5 4-2 8 7 1 4 6-4 4-9-2-3 7-8 3-3-4 5-7Z',
  replay: 'M4 18a11 11 0 1 1 5 8M3 9v11h10',
};
function Icon({ kind }: { kind: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path
        d={paths[kind]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function RainGarden({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = rainCopy(locale),
    motion = useStoryMotion();
  const [trip, dispatch] = useReducer(act, undefined, start);
  const s = trip.now,
    marks = suggestions(s),
    head = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [s.finished]);
  function button(id: keyof typeof paths, press: () => void, disabled = false) {
    return (
      <StoryButton
        data-garden-action={id}
        title={c[id]}
        aria-label={c[id]}
        press={press}
        disabled={disabled}
      >
        <Icon kind={id} />
      </StoryButton>
    );
  }
  return (
    <section
      className="rain-garden"
      data-rain-garden=""
      data-garden-phase={s.finished ? 'bloom' : 'dig'}
      data-garden-land={s.land.join(',')}
      data-garden-held={s.heldFrom ?? ''}
      data-garden-watered={s.watered.join(',')}
      data-garden-feedback={s.feedback}
    >
      <header>
        <h2 ref={head} tabIndex={-1}>
          {s.finished ? c.ending : c.title}
        </h2>
        {button('home', onHome)}
      </header>
      <GardenArt
        s={s}
        c={c}
        motion={motion}
        showerNo={trip.showerNo}
        initial={startingLand}
        marks={marks}
        moveSoil={(from, to) => dispatch({ type: 'move', from, to })}
      />
      <div className="garden-hint">
        <p aria-live="polite">{s.finished ? c.line : c[s.feedback]}</p>
        {[
          c.ready,
          c.carry,
          c.tipped,
          c.protected,
          c.full,
          c.bare,
          c.pond,
          c.one,
          c.both,
          c.line,
        ].map((label) => (
          <p aria-hidden="true" key={label}>
            {label}
          </p>
        ))}
      </div>
      <div className="garden-actions">
        {s.finished ? (
          button('replay', () => dispatch({ type: 'replay' }))
        ) : (
          <>
            {button(
              'undo',
              () => dispatch({ type: 'undo' }),
              !trip.previous.length,
            )}
            {button(
              'rain',
              () => dispatch({ type: 'rain' }),
              s.heldFrom !== null,
            )}
            {s.watered.length === 2 &&
              button(
                'finish',
                () => dispatch({ type: 'finish' }),
                s.heldFrom !== null,
              )}
          </>
        )}
      </div>
    </section>
  );
}
