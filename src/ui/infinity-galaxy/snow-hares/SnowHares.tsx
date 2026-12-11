import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { snowHareCopy } from './copy';
import {
  keep,
  nudge,
  radius,
  roll,
  scarf,
  start,
  style,
  type Direction,
  type Ears,
  type Snow,
  type Spot,
} from './snow';
import { PowderField, SnowParty } from './HareArt';
import { paint } from './paint';
import orchard from './orchard.webp';
import birches from './birches.webp';
import './hares.css';
const lines = {
  map: 'M3 8l8-4 9 4 9-4v21l-9 4-9-4-8 4Zm8-4v21m9-17v21',
  scarf: 'M4 13q6-10 21-4 10 5-2 10l4 9-5 1-4-9q-12 2-14-7Zm4 1q8 6 16-2',
  keep: 'm5 17 7 8 15-18',
  roll: 'M4 25a10 10 0 1 1 8 3m-7-8-1 6 7 1',
  again: 'M5 16a11 11 0 1 1 3 10M3 8l2 9 9-3',
  arrow: 'M4 16h23m-9-9 9 9-9 9',
};
const degrees: Record<Direction, number> = {
  left: 180,
  up: -90,
  right: 0,
  down: 90,
};
const arrows: Record<string, Direction | undefined> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
function Sign({
  name,
  angle = 0,
}: {
  name: keyof typeof lines;
  angle?: number;
}) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={lines[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        transform={'rotate(' + angle + ' 16 16)'}
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type Piece = 'ball' | 'snow' | 'scarf' | Ears | 'first' | 'second';
type Grip = {
  id: number;
  piece: Piece;
  origin: Spot;
  before: Snow;
  live: Snow;
  last: Spot;
  moved: boolean;
};
function cursor(e: E): Spot {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
export function SnowHares({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    grip = useRef<Grip | null>(null),
    root = useRef<HTMLElement>(null),
    ui = snowHareCopy(locale);
  const parties = s.phase === 'party',
    earlier = s.phase === 'ears',
    garden = s.garden;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-hare-action="' +
          (parties ? 'first' : earlier ? 'twigs' : 'right') +
          '"]',
      )
      ?.focus({ preventScroll: true });
  }, [earlier, parties, garden]);
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current) return;
    const node = e.target as Element,
      p = cursor(e);
    let piece: Piece;
    if (s.phase === 'party') {
      const guest = node.closest<SVGElement>('[data-hare-guest]');
      if (!guest) return;
      piece = guest.dataset.hareGuest === '0' ? 'first' : 'second';
    } else if (s.phase === 'ears') {
      const choice = node.closest<SVGElement>('[data-hare-choice]');
      if (!choice) return;
      piece = choice.dataset.hareChoice === 'leaves' ? 'leaves' : 'twigs';
    } else if (node.closest('[data-hare-ball]')) piece = 'ball';
    else if (node.closest('[data-hare-scarf]')) piece = 'scarf';
    else {
      if (p.y < 80 || p.y > 353) return;
      piece = 'snow';
    }
    grip.current = {
      id: e.pointerId,
      piece,
      origin: p,
      before: s,
      live: s,
      last: p,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId || g.piece !== 'ball') return;
    const p = cursor(e);
    if (!g.moved && Math.hypot(p.x - g.origin.x, p.y - g.origin.y) <= 4) return;
    g.moved = true;
    g.last = p;
    g.live = roll(g.live, {
      x: g.before.p.x + p.x - g.origin.x,
      y: g.before.p.y + p.y - g.origin.y,
    });
    set(g.live);
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    if (g.moved) set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = cursor(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 375) {
      cancel(e);
      return;
    }
    if (g.piece === 'ball' && Math.hypot(p.x - g.last.x, p.y - g.last.y) > 0.2)
      move(e);
    grip.current = null;
    if (g.moved || Math.hypot(p.x - g.origin.x, p.y - g.origin.y) > 15) return;
    if (g.piece === 'ball')
      set(nudge(g.before, garden === 0 ? 'right' : 'left'));
    else if (g.piece === 'snow') set(roll(g.before, p));
    else if (g.piece === 'scarf') set(scarf(g.before));
    else if (g.piece === 'first' || g.piece === 'second')
      set({ ...g.before, chosen: g.piece === 'first' ? 0 : 1 });
    else set(style(g.before, g.piece));
  }
  const hints = [
    ui.start,
    ui.fresh,
    ui.bare,
    ui.small,
    ui.scarf,
    ui.ears,
    ui.next,
    ui.party,
  ];
  return (
    <section
      className="alma-snow"
      data-snow-hares=""
      data-hare-phase={s.phase}
      data-hare-garden={garden}
      data-hare-snow={s.snow}
      data-hare-turn={s.turn.toFixed(5)}
      data-hare-radius={radius(s.snow).toFixed(4)}
      data-hare-position={s.p.x.toFixed(2) + ',' + s.p.y.toFixed(2)}
      data-hare-harvest={s.harvest.join(',')}
      data-hare-note={s.note}
      data-hare-style={s.ears}
      data-hare-selected={s.chosen}
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (s.phase === 'roll') {
          const d = arrows[e.key];
          if (d) {
            e.preventDefault();
            set(nudge(s, d));
          }
        }
      }}
    >
      <header>
        <h2>{parties ? ui.ending : ui.title}</h2>
        <StoryButton
          data-hare-action="home"
          press={onHome}
          aria-label={ui.home}
          title={ui.home}
        >
          <Sign name="map" />
        </StoryButton>
      </header>
      <div className="alma-stage">
        <img
          src={garden === 0 && !parties ? orchard : birches}
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 600 375"
          role="img"
          aria-label={ui.scene}
          data-hare-scene=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {parties ? <SnowParty s={s} /> : <PowderField s={s} />}
        </svg>
      </div>
      <div className="alma-buttons">
        {s.phase === 'roll' && (
          <>
            {(['left', 'up', 'down', 'right'] as const).map((d) => (
              <StoryButton
                data-hare-action={d}
                key={d}
                press={() => set(nudge(s, d))}
                aria-label={ui[d]}
                title={ui[d]}
              >
                <Sign name="arrow" angle={degrees[d]} />
              </StoryButton>
            ))}
            <StoryButton
              data-hare-action="scarf"
              press={() => set(scarf(s))}
              title={ui.stand}
              aria-label={ui.stand}
            >
              <Sign name="scarf" />
            </StoryButton>
          </>
        )}
        {earlier && (
          <>
            {(['twigs', 'leaves'] as const).map((ears) => (
              <StoryButton
                key={ears}
                data-hare-action={ears}
                press={() => set(style(s, ears))}
                aria-pressed={s.ears === ears}
                title={ui[ears]}
                aria-label={ui[ears]}
              >
                <img src={paint[ears]} alt="" />
              </StoryButton>
            ))}
            <StoryButton
              data-hare-action="more"
              press={() => set({ ...s, phase: 'roll', note: 'fresh' })}
              title={ui.more}
              aria-label={ui.more}
            >
              <Sign name="roll" />
            </StoryButton>
            <StoryButton data-hare-action="keep" press={() => set(keep(s))}>
              <Sign name="keep" />
              {ui.keep}
            </StoryButton>
          </>
        )}
        {parties && (
          <>
            {([0, 1] as const).map((i) => (
              <StoryButton
                key={i}
                data-hare-action={i === 0 ? 'first' : 'second'}
                aria-pressed={s.chosen === i}
                aria-label={i === 0 ? ui.first : ui.second}
                title={i === 0 ? ui.first : ui.second}
                press={() => set({ ...s, chosen: i })}
              >
                <img src={paint[s.hares[i]?.ears ?? 'twigs']} alt="" />
              </StoryButton>
            ))}
            <StoryButton data-hare-action="again" press={() => set(start())}>
              <Sign name="again" />
              {ui.again}
            </StoryButton>
          </>
        )}
      </div>
      <div className="alma-hint">
        <p role="status">{ui[s.note]}</p>
        {hints.map((h) => (
          <p aria-hidden="true" key={h}>
            {h}
          </p>
        ))}
      </div>
    </section>
  );
}
