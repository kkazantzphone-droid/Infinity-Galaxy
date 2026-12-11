import {
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { Animal, LanternArt } from './LanternArt';
import { lensCopy } from './copy';
import { axis, objectX, opening, play, projection, type Slide } from './optics';
import workshop from './workshop.webp';
import nursery from './nursery.webp';
import './lantern.css';
const icons = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  left: 'M28 16H5m8-8-8 8 8 8',
  right: 'M4 16h23m-8-8 8 8-8 8',
  turn: 'M7 17a10 10 0 1 1 4 7M5 8v10h10',
  light: 'M4 11h10v13H4Zm10 3 12-6v19l-12-6',
  hint: 'M12 5q-8 11 0 20 8-9 0-20Zm0 20v3m-7 0h13M19 11l9-4m-9 13 9 3',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 5h26v23l-9-5 5-15H7l5 15-9 5Z',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
};
type Id = keyof typeof icons;
type E = PointerEvent<SVGSVGElement>;
type Grip = { id: number; kind: 'glass' | 'slide'; start: number; u: number };
export function MagicLantern({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(play, opening),
    [favourite, setFavourite] = useState<Slide | null>(null);
  const scene = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    wallTap = useRef<{ id: number; slide: Slide } | null>(null);
  const ui = lensCopy(locale),
    setup = s.setups[s.slide],
    edit = s.phase === 'bench',
    end = s.phase === 'nursery';
  const both = !!s.earned.turtle && !!s.earned.seahorse,
    next = end
      ? 'watch-turtle'
      : s.phase === 'lit'
        ? both
          ? 'show'
          : 'next'
        : null;
  useLayoutEffect(() => {
    if (next)
      root.current
        ?.querySelector<HTMLButtonElement>('[data-lens-action="' + next + '"]')
        ?.focus({ preventScroll: true });
    else scene.current?.focus({ preventScroll: true });
  }, [next, s.phase]);
  const point = (e: E) => {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  };
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current || wallTap.current)
      return;
    if (end) {
      const picture = wallPicture(e);
      if (picture) {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        wallTap.current = { id: e.pointerId, slide: picture };
      }
      return;
    }
    if (!edit) return;
    const p = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!p || !scale) return;
    const obj = objectX[s.slide];
    const dg = Math.hypot(
      p.x - (obj + setup.u),
      Math.max(0, axis - 44 - p.y, p.y - axis - 87),
    );
    const ds = Math.hypot(
      p.x - obj,
      Math.max(0, axis - 56 - p.y, p.y - axis - 25),
    );
    if (Math.min(ds, dg) > Math.max(24, 22 / scale)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = {
      id: e.pointerId,
      kind: ds < dg ? 'slide' : 'glass',
      start: p.x,
      u: setup.u,
    };
  }
  function wallPicture(e: E): Slide | null {
    const pane = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest('[data-lens-keepsake]');
    if (!pane || !e.currentTarget.contains(pane)) return null;
    const slide = pane.getAttribute('data-lens-keepsake');
    return slide === 'turtle' || slide === 'seahorse' ? slide : null;
  }
  function move(e: E, finish: boolean) {
    const tap = wallTap.current;
    if (tap && tap.id === e.pointerId) {
      if (finish) {
        wallTap.current = null;
        if (wallPicture(e) === tap.slide) setFavourite(tap.slide);
      }
      return;
    }
    const g = grip.current,
      p = point(e);
    if (!g || g.id !== e.pointerId || !p) return;
    if (g.kind === 'glass') act({ type: 'place', u: g.u + p.x - g.start });
    else if (finish) {
      const scale = e.currentTarget.getScreenCTM()?.a ?? 1,
        pad = Math.max(22, 22 / scale);
      if (
        Math.abs(p.x - objectX[s.slide]) <= pad &&
        p.y > axis - 56 - pad &&
        p.y < axis + 25 + pad
      )
        act({ type: 'turn' });
    }
    if (finish) grip.current = null;
  }
  function cancel(e: E) {
    if (wallTap.current?.id === e.pointerId) wallTap.current = null;
    const g = grip.current;
    if (g && g.id === e.pointerId) {
      grip.current = null;
      if (g.kind === 'glass') act({ type: 'place', u: g.u });
    }
  }
  const status = end
    ? ui.nursery
    : s.phase === 'lit'
      ? both
        ? ui.ready
        : s.slide === 'turtle'
          ? ui.litTurtle
          : ui.litSeahorse
      : s.result === 'blur'
        ? ui.blur
        : s.result === 'upside-down'
          ? ui.invert
          : projection(s.slide, setup).sharp
            ? ui.clear
            : ui.start;
  const action = (id: Id, press: () => void, text = false, lead = false) => (
    <StoryButton
      key={id}
      data-lens-action={id}
      press={press}
      className={lead ? 'lens-lead' : undefined}
      title={ui[id]}
      aria-label={ui[id]}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{ui[id]}</span>}
    </StoryButton>
  );
  const nudge = (delta: number) => act({ type: 'place', u: setup.u + delta });
  return (
    <section
      ref={root}
      className="pru-lantern"
      data-magic-lantern=""
      data-lens-phase={s.phase}
      data-lens-slide={s.slide}
      data-lens-result={s.result}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        {action('home', onHome)}
      </header>
      <div className="pru-bench">
        <img src={end ? nursery : workshop} alt="" draggable={false} />
        <svg
          viewBox="0 0 620 365"
          data-lens-scene=""
          tabIndex={edit ? 0 : -1}
          ref={scene}
          role="group"
          aria-label={end ? ui.nursery : ui.bench}
          onPointerDown={down}
          onPointerMove={(e) => move(e, false)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!edit) return;
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              nudge(e.key === 'ArrowLeft' ? -8 : 8);
            }
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: 'light' });
            }
          }}
        >
          <LanternArt s={s} favourite={favourite} />
        </svg>
      </div>
      <p className="pru-status" role="status">
        {status}
      </p>
      {edit && (
        <div className="pru-tools">
          <div>
            {(['turtle', 'seahorse'] as const).map((slide) => (
              <StoryButton
                key={slide}
                data-lens-action={slide}
                press={() => act({ type: 'choose', slide })}
                aria-pressed={slide === s.slide}
                disabled={!!s.earned[slide]}
                aria-label={ui[slide]}
                title={ui[slide]}
              >
                <Animal slide={slide} />
              </StoryButton>
            ))}
          </div>
          <div>
            {action('left', () => nudge(-8))}
            {action('right', () => nudge(8))}
          </div>
          {action('turn', () => act({ type: 'turn' }))}
          {action('hint', () => act({ type: 'hint' }))}
        </div>
      )}
      <div className="pru-actions">
        {edit ? (
          action('light', () => act({ type: 'light' }), true, true)
        ) : s.phase === 'lit' ? (
          both ? (
            action('show', () => act({ type: 'show' }), true, true)
          ) : (
            action('next', () => act({ type: 'next' }), true, true)
          )
        ) : (
          <>
            {(['turtle', 'seahorse'] as const).map((slide) => (
              <StoryButton
                key={slide}
                data-lens-action={'watch-' + slide}
                press={() => setFavourite(slide)}
                aria-pressed={favourite === slide}
                aria-label={
                  slide === 'turtle' ? ui.watchTurtle : ui.watchSeahorse
                }
                title={slide === 'turtle' ? ui.watchTurtle : ui.watchSeahorse}
              >
                <Animal slide={slide} />
              </StoryButton>
            ))}
            {action(
              'replay',
              () => {
                setFavourite(null);
                act({ type: 'replay' });
              },
              true,
            )}
          </>
        )}
      </div>
    </section>
  );
}
