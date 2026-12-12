import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { roundupCopy } from './copy';
import {
  centre,
  flank,
  followFinger,
  home,
  lead,
  local,
  screen,
  start,
  walk,
  type Meadow,
  type P,
  type Screen,
  type Side,
} from './flock';
import { Evening, Pasture } from './MeadowArt';
import { animals } from './animal-paint';
import pasture from './pasture.webp';
import supper from './supper.webp';
import './meadow.css';
type E = PointerEvent<SVGSVGElement>;
function pos(e: E): Screen {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
const paths = {
  map: 'M3 8l8-4 9 4 9-4v21l-9 4-9-4-8 4Zm8-4v21m9-17v21',
  walk: 'M5 22q6-12 21-12m-7-6 7 6-7 6',
  visit: 'M4 23V12l12-8 12 8v14h-8v-9h-8v9H4Z',
  again: 'M6 17a10 10 0 1 1 3 8M3 8l3 9 8-4',
};
function Sign({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
const arrows: Record<Side, number> = { left: 0, up: 90, right: 180, down: -90 };
function FlankIcon({ side }: { side: Side }) {
  const left = side === 'left',
    right = side === 'right',
    up = side === 'up',
    down = side === 'down';
  return (
    <svg viewBox="0 0 48 40" aria-hidden="true">
      <image
        href={animals.cream}
        x={left ? 21 : right ? 0 : 12}
        y={up ? 16 : down ? 0 : 7}
        width="26"
        height="23"
      />
      <image
        href={animals.bram}
        x={left ? 0 : right ? 26 : 14}
        y={up ? -1 : down ? 21 : 10}
        width="22"
        height="19"
      />
      <path
        d="M2 32l6 3-6 3"
        transform={'rotate(' + arrows[side] + ' 24 20)'}
        stroke="currentColor"
        fill="none"
        strokeWidth="1.5"
      />
    </svg>
  );
}
type Grip = {
  id: number;
  piece: 'dog' | 'grass' | 'pen';
  original: Meadow;
  origin: Screen;
  off: P;
  moved: boolean;
  remainder: number;
  pen: 0 | 1;
  last: Screen;
};
export function MeadowRoundup({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    live = useRef(s),
    grip = useRef<Grip | null>(null),
    root = useRef<HTMLElement>(null),
    ui = roundupCopy(locale),
    end = s.phase === 'supper',
    ready = s.sheep.every((l) => l.home);
  const setField = (next: Meadow) => {
    live.current = next;
    set(next);
  };
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-roundup-action="' + (end ? 'first' : 'walk') + '"]',
      )
      ?.focus({ preventScroll: true });
  }, [end, s.lane]);
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current) return;
    const p = pos(e),
      node = e.target as Element,
      pen = node.closest<SVGElement>('[data-roundup-paddock]')?.dataset
        .roundupPaddock;
    const space = local(p, s.lane),
      dog = !!node.closest('[data-roundup-dog]');
    const allowed = space.u >= 4 && space.u <= 357 && Math.abs(space.v) <= 126;
    if (end ? pen === undefined : !dog && !allowed) return;
    grip.current = {
      id: e.pointerId,
      piece: end ? 'pen' : dog ? 'dog' : 'grass',
      original: live.current,
      origin: p,
      off: { u: s.dog.u - space.u, v: s.dog.v - space.v },
      moved: false,
      remainder: 0,
      pen: pen === '1' ? 1 : 0,
      last: p,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    g.last = p;
    g.moved ||= Math.hypot(p.x - g.origin.x, p.y - g.origin.y) > 3.5;
    if (g.piece === 'dog' && g.moved) {
      const dest = local(p, g.original.lane),
        next = followFinger(
          live.current,
          { u: dest.u + g.off.u, v: dest.v + g.off.v },
          g.remainder,
        );
      g.remainder = next.remainder;
      setField(next.field);
    }
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    if (g.moved) setField(g.original);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 375) {
      cancel(e);
      return;
    }
    if (Math.hypot(g.last.x - p.x, g.last.y - p.y) > 0.2) move(e);
    grip.current = null;
    if (g.moved) return;
    if (g.piece === 'dog') setField(walk(live.current));
    if (g.piece === 'grass') setField(lead(live.current, local(p, s.lane)));
    if (g.piece === 'pen') setField({ ...live.current, chosen: g.pen });
  }
  const dog = screen(s.dog, s.lane),
    group = screen(centre(s), s.lane);
  const notes = [
    ui.start,
    ui.near,
    ui.quiet,
    ui.back,
    ui.hedge,
    ui.passed,
    ui.homeward,
    ui.next,
    ui.supper,
  ];
  return (
    <section
      ref={root}
      className="bram-field"
      data-roundup=""
      data-roundup-lane={s.lane}
      data-roundup-phase={s.phase}
      data-roundup-note={s.note}
      data-roundup-ready={String(ready)}
      data-roundup-centre={
        centre(s).u.toFixed(3) + ',' + centre(s).v.toFixed(3)
      }
      data-roundup-position={s.dog.u.toFixed(3) + ',' + s.dog.v.toFixed(3)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (!end) {
          const keySide = (
            {
              ArrowLeft: 'left',
              ArrowUp: 'up',
              ArrowRight: 'right',
              ArrowDown: 'down',
            } as Record<string, Side>
          )[e.key];
          if (keySide) {
            e.preventDefault();
            setField(flank(live.current, keySide));
          }
        }
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        <StoryButton
          data-roundup-action="home"
          press={onHome}
          aria-label={ui.home}
          title={ui.home}
        >
          <Sign name="map" />
        </StoryButton>
      </header>
      <div className="bram-stage">
        <img src={end ? supper : pasture} alt="" draggable={false} />
        <svg
          viewBox="0 0 600 375"
          role="img"
          aria-label={ui.scene}
          data-roundup-scene=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {end ? (
            <Evening s={s} />
          ) : (
            <>
              <Pasture s={s} />
              {(s.note === 'start' || s.note === 'next') && (
                <path
                  d={
                    'M' +
                    (dog.x - 7) +
                    ' ' +
                    (dog.y + 25) +
                    'Q' +
                    (dog.x + group.x) / 2 +
                    ' ' +
                    (dog.y + 46) +
                    ' ' +
                    (group.x - 18) +
                    ' ' +
                    (group.y + 31)
                  }
                  fill="none"
                  stroke="#f4dc9e"
                  strokeWidth="4"
                  strokeDasharray="4 8"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              )}
            </>
          )}
        </svg>
      </div>
      {end ? (
        <div className="bram-row">
          {([0, 1] as const).map((i) => (
            <StoryButton
              key={i}
              data-roundup-action={i === 0 ? 'first' : 'second'}
              title={i === 0 ? ui.first : ui.second}
              aria-label={i === 0 ? ui.first : ui.second}
              aria-pressed={s.chosen === i}
              press={() => setField({ ...s, chosen: i })}
            >
              <img src={i === 0 ? animals.cream : animals.dark} alt="" />
            </StoryButton>
          ))}
          <StoryButton
            data-roundup-action="again"
            press={() => setField(start())}
          >
            <Sign name="again" />
            {ui.replay}
          </StoryButton>
        </div>
      ) : (
        <>
          <div className="bram-row">
            {(['left', 'up', 'down', 'right'] as const).map((side) => (
              <StoryButton
                key={side}
                data-roundup-action={side}
                title={ui[side]}
                aria-label={ui[side]}
                disabled={ready}
                press={() => setField(flank(s, side))}
              >
                <FlankIcon side={side} />
              </StoryButton>
            ))}
          </div>
          <div className="bram-row">
            <StoryButton
              data-roundup-action="walk"
              disabled={ready}
              className={!ready ? 'bram-lead' : undefined}
              press={() => setField(walk(s))}
            >
              <Sign name="walk" />
              {ui.walk}
            </StoryButton>
            <StoryButton
              data-roundup-action="visit"
              disabled={!ready}
              className={ready ? 'bram-lead' : undefined}
              press={() => setField(home(s))}
            >
              <Sign name="visit" />
              {ui.visit}
            </StoryButton>
          </div>
        </>
      )}
      <div className="bram-hint">
        <p aria-live="polite">{s.note === 'home' ? ui.homeward : ui[s.note]}</p>
        {notes.map((note) => (
          <p aria-hidden="true" key={note}>
            {note}
          </p>
        ))}
      </div>
    </section>
  );
}
