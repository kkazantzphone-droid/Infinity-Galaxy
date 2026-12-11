import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { peekabooCopy } from './copy';
import {
  hide,
  lift,
  lookBack,
  nextGuest,
  pull,
  retrace,
  slotX,
  slots,
  start,
  type Cup,
  type Pair,
  type Picnic,
  type Spot,
} from './picnic';
import { Table, Tea, type Piece } from './PicnicArt';
import { toys } from './toys';
import blanket from './blanket.webp';
import party from './tea.webp';
import cup from './cup.webp';
import './peekaboo.css';

const signs = {
  map: 'M3 8l8-4 9 4 9-4v21l-9 4-9-4-8 4Zm8-4v21m9-17v21',
  eye: 'M2 16q14-18 28 0-14 18-28 0Zm19 0a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
  forward: 'm6 22 17-11m-9-3 12 1-3 12',
  replay: 'M6 17a10 10 0 1 1 3 8M3 8l3 9 8-4',
  tea: 'M4 13h19v6q0 8-10 8t-9-8Zm19 1h3a4 4 0 0 1 0 8h-4M2 29h25',
};
function Sign({ name }: { name: keyof typeof signs }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={signs[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Pairs({ pair }: { pair: Pair }) {
  return (
    <svg viewBox="0 0 66 40" aria-hidden="true">
      {slots.map((slot) => (
        <image
          key={slot}
          href={cup}
          x={slot * 20 + 1}
          y={5}
          width="24"
          height="22"
          opacity={slot === pair || slot === pair + 1 ? 1 : 0.36}
        />
      ))}
      <path
        d={'M' + (pair * 20 + 6) + ' 32q11 6 30-2m-5-3 6 3-4 5'}
        fill="none"
        stroke={pair === 0 ? '#ffa28f' : '#a7d8ac'}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
function spot(e: E): Spot {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
function picked(node: Element): Piece | null {
  const el = node.closest<SVGElement>(
    '[data-peek-toy],[data-peek-cup],[data-peek-ribbon],[data-peek-review],[data-peek-tray]',
  );
  if (!el) return null;
  if (el.hasAttribute('data-peek-toy')) return { kind: 'toy' };
  if (el.hasAttribute('data-peek-ribbon'))
    return { kind: 'ribbon', pair: Number(el.dataset.peekRibbon) as Pair };
  if (el.hasAttribute('data-peek-review')) return { kind: 'review' };
  if (el.hasAttribute('data-peek-tray'))
    return { kind: 'tray', tray: Number(el.dataset.peekTray) as Pair };
  return { kind: 'cup', slot: Number(el.dataset.peekCup) as Cup };
}
type Grip = {
  id: number;
  piece: Piece;
  origin: Spot;
  before: Picnic;
  time: number;
  originalToy: Spot | null;
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function PeekabooPicnic({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, setPicnic] = useState(start),
    [toyAt, setToy] = useState<Spot | null>(null),
    [partyTime, setTime] = useState(1);
  const grip = useRef<Grip | null>(null),
    root = useRef<HTMLElement>(null),
    w = peekabooCopy(locale);
  function selectTray(i: Pair) {
    const prior = s;
    setTime(
      i === prior.chosen && partyTime < 1 ? Math.min(1, partyTime + 0.25) : 0,
    );
    setPicnic({ ...prior, chosen: i });
  }
  const openSlot = (slot: Cup) => {
    setToy(null);
    setPicnic(s.phase === 'hide' ? hide(s, slot) : lift(s, slot));
  };
  const tug = (pair: Pair) => setPicnic(pull(s, pair, s.progress + 0.5));
  const stepReview = () => setPicnic(retrace(s, s.review + 0.25));
  const advance = () => {
    setTime(1);
    setPicnic(nextGuest(s));
  };
  useLayoutEffect(() => {
    const focus =
      s.phase === 'hide' || s.phase === 'guess'
        ? '[data-peek-slot="0"]'
        : s.phase === 'swap'
          ? '[data-peek-pull="0"]'
          : s.phase === 'found'
            ? '[data-peek-action="next"]'
            : s.phase === 'review'
              ? '[data-peek-action="forward"]'
              : '[data-peek-seat="0"]';
    root.current
      ?.querySelector<HTMLButtonElement>(focus)
      ?.focus({ preventScroll: true });
  }, [s.phase, s.round]);
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current) return;
    const piece = picked(e.target as Element),
      before = s;
    if (!piece) return;
    if (
      (piece.kind === 'toy' && before.phase !== 'hide') ||
      (piece.kind === 'cup' && !['hide', 'guess'].includes(before.phase)) ||
      (piece.kind === 'ribbon' &&
        (before.phase !== 'swap' ||
          (before.pair !== null && before.pair !== piece.pair))) ||
      (piece.kind === 'tray' && before.phase !== 'tea') ||
      (piece.kind === 'review' && before.phase !== 'review')
    )
      return;
    grip.current = {
      id: e.pointerId,
      piece,
      origin: spot(e),
      before,
      time: partyTime,
      originalToy: toyAt,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: E, release = false) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = spot(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y,
      dragged = Math.hypot(dx, dy) > 6;
    if (release && (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 375)) {
      cancel(e);
      return;
    }
    if (!dragged && !release) return;
    const c = g.piece;
    if (c.kind === 'toy') {
      const centre = {
        x: (g.originalToy?.x ?? 300) + dx,
        y: (g.originalToy?.y ?? 303) + dy,
      };
      if (!release) {
        setToy(centre);
        return;
      }
      if (!dragged) {
        setToy(g.originalToy ? null : { x: 300, y: 279 });
      } else {
        const slot = slots.find(
          (i) =>
            Math.abs(centre.x - slotX(i)) < 80 &&
            centre.y > 85 &&
            centre.y < 244,
        );
        setToy(null);
        if (slot !== undefined) setPicnic(hide(g.before, slot));
      }
    } else if (c.kind === 'cup') {
      if (release && !dragged) openSlot(c.slot);
    } else if (c.kind === 'ribbon' || c.kind === 'review') {
      const reviewing = c.kind === 'review',
        old = reviewing ? g.before.review : g.before.progress;
      const amount = dragged
        ? old + dx / (reviewing ? 430 : 166)
        : old + (reviewing ? 0.25 : 0.5);
      const v =
        release && amount >= 0.985 ? 1 : Math.min(0.99999, clamp(amount));
      setPicnic(
        c.kind === 'review' ? retrace(g.before, v) : pull(g.before, c.pair, v),
      );
    } else if (c.kind === 'tray') {
      if (dragged) {
        setTime(clamp((p.x - (c.tray === 0 ? 37 : 327)) / 238));
        setPicnic({ ...g.before, chosen: c.tray });
      } else if (release) selectTray(c.tray);
    }
    if (release) grip.current = null;
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    setToy(g.originalToy);
    setTime(g.time);
    setPicnic(g.before);
  }
  const message =
    s.phase === 'hide'
      ? s.round === 0
        ? w.hideBug
        : w.hideBee
      : s.phase === 'swap'
        ? w.swap
        : s.phase === 'guess'
          ? s.shown === null
            ? w.guess
            : w.wrong
          : s.phase === 'review'
            ? w.review
            : s.phase === 'found'
              ? w.found
              : w.tea;
  const hints = [
    w.hideBug,
    w.hideBee,
    w.swap,
    w.guess,
    w.wrong,
    w.review,
    w.found,
    w.tea,
  ];
  return (
    <section
      className="peekaboo-picnic"
      data-peek=""
      data-peek-phase={s.phase}
      data-peek-round={s.round}
      data-peek-carrier={s.carrier ?? ''}
      data-peek-order={s.order.join(',')}
      data-peek-swaps={s.exchanges.join(',')}
      data-peek-progress={s.progress.toFixed(5)}
      data-peek-review-at={s.review.toFixed(5)}
      data-peek-shown={s.shown ?? ''}
      data-peek-seat-at={s.chosen}
      data-peek-party-at={partyTime}
      ref={root}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{s.phase === 'tea' ? w.ending : w.title}</h2>
        <StoryButton
          data-peek-action="home"
          aria-label={w.home}
          title={w.home}
          press={onHome}
        >
          <Sign name="map" />
        </StoryButton>
      </header>
      <div className="peekaboo-stage">
        <img
          src={s.phase === 'tea' ? party : blanket}
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 600 375"
          role="img"
          aria-label={w.scene}
          data-peek-scene=""
          onPointerDown={down}
          onPointerMove={(e) => move(e)}
          onPointerUp={(e) => move(e, true)}
          onLostPointerCapture={cancel}
          onPointerCancel={cancel}
        >
          {s.phase === 'tea' ? (
            <Tea s={s} time={partyTime} />
          ) : (
            <Table s={s} toyAt={toyAt} />
          )}
        </svg>
      </div>
      <div className="peekaboo-actions">
        {(s.phase === 'hide' || s.phase === 'guess') &&
          slots.map((slot) => (
            <StoryButton
              key={slot}
              data-peek-slot={slot}
              title={w.cups[slot]}
              aria-label={w.cups[slot]}
              press={() => openSlot(slot)}
            >
              <img src={cup} alt="" />
            </StoryButton>
          ))}
        {s.phase === 'swap' &&
          ([0, 1] as const).map((pair) => (
            <StoryButton
              key={pair}
              data-peek-pull={pair}
              title={pair === 0 ? w.left : w.right}
              aria-label={pair === 0 ? w.left : w.right}
              disabled={s.pair !== null && s.pair !== pair}
              press={() => tug(pair)}
            >
              <Pairs pair={pair} />
            </StoryButton>
          ))}
        {s.phase === 'review' && (
          <StoryButton data-peek-action="forward" press={stepReview}>
            <Sign name="forward" />
            {w.forward}
          </StoryButton>
        )}
        {s.phase === 'found' && (
          <StoryButton data-peek-action="next" press={advance}>
            <img src={s.round === 0 ? toys[1] : toys[0]} alt="" />
            <Sign name="tea" />
            {s.round === 0 ? w.next : w.party}
          </StoryButton>
        )}
        {s.phase === 'tea' && (
          <>
            {([0, 1] as const).map((i) => (
              <StoryButton
                key={i}
                data-peek-seat={i}
                aria-pressed={i === s.chosen}
                aria-label={w.toys[i]}
                title={w.toys[i]}
                press={() => selectTray(i)}
              >
                <img src={toys[i]} alt="" />
              </StoryButton>
            ))}
            <StoryButton
              data-peek-action="again"
              press={() => {
                setTime(1);
                setPicnic(start());
              }}
            >
              <Sign name="replay" />
              {w.again}
            </StoryButton>
          </>
        )}
        {s.phase === 'guess' && (
          <StoryButton
            data-peek-action="look"
            aria-label={w.look}
            title={w.look}
            press={() => setPicnic(lookBack(s))}
          >
            <Sign name="eye" />
          </StoryButton>
        )}
      </div>
      <div className="peekaboo-hint">
        <p role="status">{message}</p>
        {hints.map((h) => (
          <p aria-hidden="true" key={h}>
            {h}
          </p>
        ))}
      </div>
    </section>
  );
}
