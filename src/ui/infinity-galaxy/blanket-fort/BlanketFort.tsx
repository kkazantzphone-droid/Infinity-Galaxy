import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { fortCopy } from './copy';
import {
  bed,
  chooseDoor,
  cloth,
  invite,
  keep,
  putBed,
  sagFor,
  slide,
  start,
  walkToward,
  type Fort,
  type Side,
} from './drape';
import { RoomSet, FortParty } from './RoomArt';
import { furniture } from './props';
import attic from './attic.webp';
import evening from './evening.webp';
import './fort.css';
const line = {
  map: 'M3 8l8-4 9 4 9-4v21l-9 4-9-4-8 4Zm8-4v21m9-17v21',
  left: 'M28 16H5m9-8-9 8 9 8',
  right: 'M4 16h23m-9-8 9 8-9 8',
  cushion: 'M3 13q1-5 5-2 9-3 17 0 6-4 4 2l-1 8q2 5-4 2-8 3-17 0-5 3-4-2Z',
  door: 'M8 28V5h15v23m-8-10h13m-5-4 5 4-5 4',
  lamp: 'M5 17 10 5h12l5 12zm11 1v9m-8 1h16',
  zoom: 'M21 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 9 9',
  again: 'M5 16a11 11 0 1 1 3 10M3 8l2 9 9-3',
};
function Sign({ name }: { name: keyof typeof line }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={line[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type P = { x: number; y: number };
const other = (s: Side): Side => (s === 'left' ? 'right' : 'left');
function where(e: E): P {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
type Grip = {
  id: number;
  piece: Side | 'guest' | 'cushion' | 'first' | 'second';
  origin: P;
  before: Fort;
  moved: boolean;
};
export function BlanketFort({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [close, setClose] = useState(false),
    grip = useRef<Grip | null>(null),
    root = useRef<HTMLElement>(null),
    w = fortCopy(locale),
    party = s.phase === 'party',
    cosy = s.phase === 'cosy';
  const toy = s.room === 0 ? furniture.bear : furniture.rabbit;
  const moveChair = (d: number) => set(slide(s, s.chair, s[s.chair] + d));
  function adjustSeat() {
    const f = s.seat < 0.43 ? 0.5 : s.seat < 0.59 ? 0.68 : 0.32;
    set(putBed(s, bed(s, f)));
  }
  useLayoutEffect(() => {
    const el = root.current?.querySelector<HTMLButtonElement>(
      '[data-fort-action="' +
        (party
          ? 'first'
          : cosy
            ? 'keep'
            : s.room === 0
              ? 'left-chair'
              : 'right-chair') +
        '"]',
    );
    el?.focus({ preventScroll: true });
  }, [party, cosy, s.room]);
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current) return;
    const node = e.target as Element,
      p = where(e);
    let piece: Grip['piece'];
    if (party) {
      const kept = node.closest<SVGElement>('[data-fort-kept]');
      if (!kept) return;
      piece = kept.dataset.fortKept === '0' ? 'first' : 'second';
    } else {
      const chair = node.closest<SVGElement>('[data-fort-chair]');
      if (chair) piece = chair.dataset.fortChair === 'left' ? 'left' : 'right';
      else if (node.closest('[data-fort-guest]') && !cosy) piece = 'guest';
      else if (node.closest('[data-fort-cushion]') && !cosy) piece = 'cushion';
      else return;
    }
    grip.current = {
      id: e.pointerId,
      piece,
      origin: p,
      before: s,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (piece === 'left' || piece === 'right') set({ ...s, chair: piece });
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = where(e),
      dx = p.x - g.origin.x;
    if (!g.moved && Math.abs(dx) < 4) return;
    g.moved = true;
    if (g.piece === 'left' || g.piece === 'right')
      set(slide(g.before, g.piece, g.before[g.piece] + dx));
    else if (g.piece === 'cushion')
      set(putBed(g.before, bed(g.before, g.before.seat) + dx));
    else if (g.piece === 'guest')
      set(
        walkToward(g.before, Math.min(583, Math.max(17, g.before.guest + dx))),
      );
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = where(e),
      dx = p.x - g.origin.x;
    if (p.x < 0 || p.x > 600 || p.y < 0 || p.y > 375) {
      cancel(e);
      return;
    }
    if (Math.abs(dx) >= 4 || g.moved) move(e);
    grip.current = null;
    if (g.piece === 'guest') {
      if (!g.moved) {
        set(invite(g.before));
        return;
      }
      const x = g.before.guest + dx,
        t = (x - g.before.left) / (g.before.right - g.before.left);
      if (t >= 0.27 && t <= 0.73) set(invite(putBed(g.before, x)));
    } else if (!g.moved) {
      if (g.piece === 'cushion') adjustSeat();
      if (g.piece === 'first' || g.piece === 'second')
        set({ ...g.before, chosen: g.piece === 'first' ? 0 : 1 });
    }
  }
  const notes = [
    w.intro,
    w.chair,
    w.tight,
    w.seat,
    w.door,
    w.brush,
    w.cosy,
    w.next,
    w.party,
  ];
  return (
    <section
      ref={root}
      className="penny-den"
      data-fort=""
      data-fort-room={s.room}
      data-fort-phase={s.phase}
      data-fort-note={s.note}
      data-fort-left={s.left.toFixed(3)}
      data-fort-right={s.right.toFixed(3)}
      data-fort-length={cloth(s.room)}
      data-fort-sag={sagFor(s).toFixed(4)}
      data-fort-guest-x={s.guest.toFixed(3)}
      data-fort-bed-x={bed(s, s.seat).toFixed(3)}
      data-fort-door={s.door}
      data-fort-selected={s.chair}
      data-fort-lit={s.chosen}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !party &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          e.preventDefault();
          moveChair(e.key === 'ArrowLeft' ? -23 : 23);
        }
      }}
    >
      <header>
        <h2>{party ? w.ending : w.title}</h2>
        <StoryButton
          data-fort-action="home"
          press={onHome}
          aria-label={w.home}
          title={w.home}
        >
          <Sign name="map" />
        </StoryButton>
      </header>
      <div className="penny-stage">
        <img
          src={party || s.room === 1 ? evening : attic}
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 600 375"
          role="img"
          aria-label={w.scene}
          data-fort-scene=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {party ? <FortParty s={s} close={close} /> : <RoomSet s={s} />}
        </svg>
      </div>
      <div className="penny-controls">
        {!party && (
          <>
            <div className="penny-row">
              {(['left', 'right'] as const).map((side) => (
                <StoryButton
                  key={side}
                  data-fort-action={side + '-chair'}
                  aria-pressed={s.chair === side}
                  aria-label={side === 'left' ? w.leftChair : w.rightChair}
                  title={side === 'left' ? w.leftChair : w.rightChair}
                  press={() => set({ ...s, chair: side })}
                >
                  <img
                    src={furniture.chair}
                    alt=""
                    className={side === 'left' ? 'penny-flip' : ''}
                  />
                </StoryButton>
              ))}
              {(['left', 'right'] as const).map((side) => (
                <StoryButton
                  key={side}
                  data-fort-action={side}
                  title={w[side]}
                  aria-label={w[side]}
                  press={() => moveChair(side === 'left' ? -23 : 23)}
                >
                  <Sign name={side} />
                </StoryButton>
              ))}
            </div>
            <div className="penny-row">
              <StoryButton
                data-fort-action="cushion"
                title={w.cushion}
                aria-label={w.cushion}
                press={adjustSeat}
              >
                <Sign name="cushion" />
              </StoryButton>
              <StoryButton
                data-fort-action="door"
                title={w.doorway}
                aria-label={w.doorway}
                press={() => set(chooseDoor(s, other(s.door)))}
              >
                <Sign name="door" />
              </StoryButton>
              {cosy ? (
                <StoryButton data-fort-action="keep" press={() => set(keep(s))}>
                  <Sign name="lamp" />
                  {w.keep}
                </StoryButton>
              ) : (
                <StoryButton
                  data-fort-action="invite"
                  press={() => set(invite(s))}
                >
                  <img src={toy} alt="" />
                  {w.invite}
                </StoryButton>
              )}
            </div>
          </>
        )}
        {party && (
          <div className="penny-row">
            {([0, 1] as const).map((i) => (
              <StoryButton
                key={i}
                data-fort-action={i === 0 ? 'first' : 'second'}
                aria-pressed={s.chosen === i}
                title={i === 0 ? w.bear : w.rabbit}
                aria-label={i === 0 ? w.bear : w.rabbit}
                press={() => set({ ...s, chosen: i })}
              >
                <img src={i === 0 ? furniture.bear : furniture.rabbit} alt="" />
              </StoryButton>
            ))}
            <StoryButton
              data-fort-action="zoom"
              aria-pressed={close}
              aria-label={close ? w.both : w.visit}
              title={close ? w.both : w.visit}
              press={() => setClose(!close)}
            >
              <Sign name="zoom" />
            </StoryButton>
            <StoryButton
              data-fort-action="again"
              press={() => {
                setClose(false);
                set(start());
              }}
            >
              <Sign name="again" />
              {w.again}
            </StoryButton>
          </div>
        )}
      </div>
      <div className="penny-hint">
        <p role="status">{w[s.note]}</p>
        {notes.map((n) => (
          <p aria-hidden="true" key={n}>
            {n}
          </p>
        ))}
      </div>
    </section>
  );
}
