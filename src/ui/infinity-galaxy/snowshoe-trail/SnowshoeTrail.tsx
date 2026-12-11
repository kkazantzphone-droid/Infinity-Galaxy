import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { snowshoeCopy } from './copy';
import { TrailArt } from './TrailArt';
import { friendPictures } from './friend-pictures';
import {
  clamp,
  distance,
  finish,
  follow,
  lace,
  nextStep,
  start,
  step,
  strideEnd,
  type Friend,
  type Point,
  type Trail,
} from './trail';
import clearing from './clearing.webp';
import sunset from './sunset.webp';
import willow from './willow.webp';
import './trail.css';

type Grip = {
  id: number;
  part: string;
  at: Point;
  initial: number;
  note: Trail['note'];
  moved: boolean;
};
type Event = PointerEvent<SVGSVGElement>;
const symbols = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  show: 'M3 5q8-2 13 3 6-5 13-3v20q-6-2-13 3-6-5-13-3ZM16 8v20',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  back: 'm21 5-11 11 11 11',
  forward: 'm11 5 11 11-11 11',
  narrow: 'm2 16 8 0-5-5m5 5-5 5m25-5h-8l5-5m-5 5 5 5',
  widen: 'M12 16H2l6-6m-6 6 6 6m12-6h10l-6-6m6 6-6 6',
};
const notes = [
  'start',
  'sunk',
  'trunks',
  'loose',
  'wide',
  'stepped',
  'friend',
  'both',
  'fireside',
  'together',
] as const;
function Icon({ name }: { name: keyof typeof symbols }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={symbols[name]}
        stroke="currentColor"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.6"
      />
    </svg>
  );
}
function point(e: Event) {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: local.x, y: local.y };
}
function part(el: Element | null) {
  const d = el?.closest<SVGElement>(
    '[data-trail-lace],[data-trail-hint],[data-trail-friend],[data-trail-hare]',
  )?.dataset;
  if (d?.trailLace !== undefined) return 'lace';
  return (
    d?.trailHint ??
    d?.trailFriend ??
    (d?.trailHare !== undefined ? 'hare' : 'snow')
  );
}
export function SnowshoeTrail({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [ghost, setGhost] = useState<Point | null>(null);
  const ui = snowshoeCopy(locale),
    end = s.phase === 'fireside',
    section = useRef<HTMLElement>(null),
    g = useRef<Grip | null>(null);
  useLayoutEffect(() => {
    section.current
      ?.querySelector<HTMLButtonElement>(
        '[data-trail-action="' + (end ? 'forward' : 'mouse') + '"]',
      )
      ?.focus({ preventScroll: true });
  }, [end]);
  function walk(f: Friend) {
    set((old) => step(old, nextStep(old, f)));
  }
  function down(e: Event) {
    if (end || g.current || !e.isPrimary || e.button !== 0) return;
    g.current = {
      id: e.pointerId,
      part: part(e.target as Element),
      at: point(e),
      initial: s.spread,
      note: s.note,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function track(e: Event) {
    const grip = g.current;
    if (!grip || grip.id !== e.pointerId) return;
    const q = point(e);
    grip.moved ||= distance(q, grip.at) > 3;
    if (!grip.moved) return;
    if (grip.part === 'lace') {
      set((old) =>
        lace(old, clamp(grip.initial + (q.x - grip.at.x) / 115, 0, 1)),
      );
      return;
    }
    if (grip.part === 'hare')
      setGhost(
        strideEnd(s.at, {
          x: s.at.x + q.x - grip.at.x,
          y: s.at.y + q.y - grip.at.y,
        }),
      );
  }
  function cancel(e: Event) {
    const grip = g.current;
    if (!grip || grip.id !== e.pointerId) return;
    g.current = null;
    setGhost(null);
    if (grip.part === 'lace')
      set((old) => ({ ...old, spread: grip.initial, note: grip.note }));
  }
  function up(e: Event) {
    const grip = g.current;
    if (!grip || grip.id !== e.pointerId) return;
    const q = point(e);
    if (q.x < 0 || q.x > 620 || q.y < 0 || q.y > 365) {
      cancel(e);
      return;
    }
    track(e);
    g.current = null;
    setGhost(null);
    if (grip.part === 'lace') {
      if (!grip.moved) set((old) => lace(old, clamp((q.x - 280) / 115, 0, 1)));
      return;
    }
    if (grip.part === 'hare' && grip.moved) {
      set((old) =>
        step(old, {
          x: old.at.x + q.x - grip.at.x,
          y: old.at.y + q.y - grip.at.y,
        }),
      );
      return;
    }
    if (
      grip.moved ||
      part(document.elementFromPoint(e.clientX, e.clientY)) !== grip.part
    )
      return;
    if (grip.part === 'dormouse' || grip.part === 'robin') {
      walk(grip.part);
      return;
    }
    if (grip.part === 'hare') {
      walk(s.delivered.includes('dormouse') ? 'robin' : 'dormouse');
      return;
    }
    if (q.y < 304) set((old) => step(old, q));
  }
  const button = (
    id: keyof typeof symbols,
    press: () => void,
    withText = false,
    lead = false,
  ) => (
    <StoryButton
      data-trail-action={id}
      press={press}
      className={lead ? 'trail-lead' : undefined}
      aria-label={ui[id]}
      title={ui[id]}
    >
      {(id === 'narrow' || id === 'widen') && (
        <img src={willow} alt="" className={'trail-shoe-' + id} />
      )}
      <Icon name={id} />
      {withText && <span>{ui[id]}</span>}
    </StoryButton>
  );
  const ready = s.delivered.length === 2;
  return (
    <section
      ref={section}
      className="lio-trail"
      data-snowshoe-trail=""
      data-trail-phase={s.phase}
      data-trail-note={s.note}
      data-trail-spread={s.spread}
      data-trail-x={s.at.x}
      data-trail-y={s.at.y}
      data-trail-delivered={s.delivered.join(' ')}
      data-trail-marked={s.marked}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
          return;
        }
        if (
          end ||
          !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        )
          return;
        e.preventDefault();
        const dx =
            e.key === 'ArrowLeft' ? -32 : e.key === 'ArrowRight' ? 32 : 0,
          dy = e.key === 'ArrowUp' ? -32 : e.key === 'ArrowDown' ? 32 : 0;
        set((old) => step(old, { x: old.at.x + dx, y: old.at.y + dy }));
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        {button('home', onHome)}
      </header>
      <div className="lio-stage">
        <img src={end ? sunset : clearing} alt="" draggable={false} />
        <svg
          data-trail-scene=""
          viewBox="0 0 620 365"
          role="img"
          aria-label={ui.scene}
          onPointerDown={down}
          onPointerMove={track}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <TrailArt s={s} ghost={ghost} />
        </svg>
      </div>
      <div className="lio-controls">
        {end ? (
          <>
            {button('back', () => set((old) => follow(old, -1)))}
            {button('forward', () => set((old) => follow(old, 1)), true, true)}
            {button('replay', () => set(start()))}
          </>
        ) : (
          <>
            {(['dormouse', 'robin'] as const).map((f) => {
              const id = f === 'robin' ? 'bird' : 'mouse';
              return (
                <StoryButton
                  key={f}
                  data-trail-action={id}
                  press={() => walk(f)}
                  aria-label={ui[id]}
                  title={ui[id]}
                >
                  <img src={friendPictures[f]} alt="" />
                  <span aria-hidden="true">➜</span>
                </StoryButton>
              );
            })}
            {button(
              'narrow',
              () => set((old) => lace(old, 0)),
              false,
              s.note === 'trunks',
            )}
            {button(
              'widen',
              () => set((old) => lace(old, 1)),
              false,
              s.note === 'sunk',
            )}
            {button('show', () => set(finish), ready, ready)}
          </>
        )}
      </div>
      <div className="lio-hint">
        <p aria-live="polite">{ui[s.note]}</p>
        <p aria-hidden="true">
          {notes.reduce(
            (long, n) => (ui[n].length > long.length ? ui[n] : long),
            '',
          )}
        </p>
      </div>
    </section>
  );
}
