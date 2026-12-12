import {
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import {
  canDress,
  matches,
  nextPiece,
  offers,
  opening,
  proposal,
  sorted,
  trade,
  type Good,
} from './barter';
import { marketCopy } from './copy';
import { GoodPicture, MarketArt, type Hold } from './MarketArt';
import {
  lapel,
  onCard,
  onCloth,
  onOffer,
  onTradingCloth,
  shelf,
  type Point,
} from './layout';
import market from './market.webp';
import show from './show.webp';
import './button-market.css';

type IconName =
  | 'home'
  | 'accept'
  | 'reverse'
  | 'undo'
  | 'withdraw'
  | 'dress'
  | 'pin'
  | 'replay'
  | 'back';
const glyph: Record<IconName, string> = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  accept: 'M3 11h23m-6-6 7 6-7 6M29 22H6m6-6-7 6 7 6',
  reverse: 'M4 13q0 -8 10-8h8l6 5-6 5m6 5q0 7-10 7h-8l-6-5 6-5',
  undo: 'M3 14 12 6M3 14l9 8m-9-8h13q11 0 12 11',
  withdraw: 'M4 18v9h24v-9M16 3v17m-6-6 6 6 6-6',
  dress: 'M6 4h6q4 5 8 0h6l2 11-5 3v11H9V18l-5-3Zm6 1 4 9 4-9',
  pin: 'M17 5q8-5 11 2q2 5-5 7l-4 4-5-5Zm-4 10-9 13 13-9Z',
  replay: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
  back: 'M27 16H5m9-9-9 9 9 9',
};
function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={glyph[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Chip({ id }: { id: Good }) {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true">
      <GoodPicture id={id} size={39} />
    </svg>
  );
}
const motionAllowed = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observe(callback: () => void) {
  const q = window.matchMedia('(prefers-reduced-motion: reduce)'),
    host = document.querySelector('.infinity-galaxy[data-motion]'),
    o = new MutationObserver(callback);
  q.addEventListener('change', callback);
  if (host)
    o.observe(host, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    q.removeEventListener('change', callback);
    o.disconnect();
  };
}
type Gesture = { pid: number; id: Good | null; start: Point; placed: boolean };
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function ButtonMarket({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, dispatch] = useReducer(trade, opening),
    [pull, setPull] = useState<Hold | null>(null),
    [arrived, setArrived] = useState<readonly Good[]>([]);
  const root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    touch = useRef<Gesture | null>(null);
  const ui = marketCopy(locale),
    motion = useSyncExternalStore(observe, motionAllowed, () => false);
  const trading = s.phase === 'trade',
    finished = s.phase === 'show',
    recipe = proposal(s),
    available = sorted([...s.bag, ...s.cloth]);
  const message = finished
    ? ui.finished
    : s.result === 'pin'
      ? ui.pinNote
      : ui[s.result];
  const wanted =
    s.result === 'missing' && !nextPiece(s)
      ? recipe.want.find((id) => !available.includes(id))
      : undefined;
  useLayoutEffect(() => {
    heading.current?.focus();
  }, [s.phase]);
  useLayoutEffect(() => {
    if (
      document.activeElement !== document.body &&
      !document.activeElement?.matches('button:disabled')
    )
      return;
    root.current
      ?.querySelector<HTMLButtonElement>(
        trading
          ? 'button[data-market-offer="' + s.offer + '"]'
          : '[data-market-action="pin"]',
      )
      ?.focus();
  }, [s, trading]);
  function coords(e: PointerEvent<SVGSVGElement>): Point | null {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function item(id: Good) {
    if (!trading) {
      dispatch({ type: 'choose', id });
      return;
    }
    dispatch({ type: s.cloth.includes(id) ? 'take' : 'put', id });
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (finished || e.button !== 0 || !e.isPrimary || touch.current) return;
    const p = coords(e),
      m = e.currentTarget.getScreenCTM();
    if (!p || !m) return;
    const centres = available
      .map((id) => ({
        id,
        placed: s.cloth.includes(id),
        d: dist(p, s.cloth.includes(id) ? onCloth(s, id) : shelf(s, id)),
      }))
      .sort((a, b) => a.d - b.d);
    const nearest = centres[0],
      hit = nearest && nearest.d <= Math.max(33, 22 / m.a) ? nearest : null;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    touch.current = {
      pid: e.pointerId,
      id: hit?.id ?? null,
      start: p,
      placed: hit?.placed ?? false,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = touch.current,
      p = coords(e);
    if (!p || !g || g.pid !== e.pointerId || !g.id || dist(g.start, p) < 4)
      return;
    setPull({ id: g.id, p });
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = touch.current,
      p = coords(e);
    touch.current = null;
    setPull(null);
    if (!p || !g || g.pid !== e.pointerId) return;
    const click = dist(g.start, p) < 10;
    if (g.id) {
      if (click) {
        item(g.id);
        return;
      }
      if (trading) {
        if (g.placed && p.y > 270) dispatch({ type: 'take', id: g.id });
        else if (!g.placed && onTradingCloth(p))
          dispatch({ type: 'put', id: g.id });
      } else if (dist(p, lapel) <= 47) dispatch({ type: 'pin', id: g.id });
      return;
    }
    if (!click) return;
    if (!trading && s.selected && dist(p, lapel) <= 47) {
      dispatch({ type: 'pin', id: s.selected });
      return;
    }
    if (trading) {
      if (
        recipe.give.some(
          (_, i) => dist(p, onOffer(i, recipe.give.length)) <= 33,
        )
      ) {
        accept();
        return;
      }
      const needed = recipe.want.find(
        (id, i) =>
          !available.includes(id) &&
          dist(p, onCard(i, recipe.want.length)) < 30,
      );
      const next = offers.find((id) => id === needed);
      if (next) dispatch({ type: 'offer', id: next });
    }
  }
  function accept() {
    setArrived(matches(s) ? recipe.give : []);
    dispatch({ type: 'accept' });
  }
  return (
    <section
      ref={root}
      className="button-market"
      data-button-market=""
      data-market-phase={s.phase}
      data-market-result={s.result}
      data-market-offer={s.offer}
      data-market-reverse={s.reverse}
    >
      <header className="market-head">
        <h2 ref={heading} tabIndex={-1}>
          {trading ? ui.title : finished ? ui.ending : ui.dressTitle}
        </h2>
        <StoryButton
          data-market-action="home"
          aria-label={ui.home}
          title={ui.home}
          press={onHome}
        >
          <Icon name="home" />
        </StoryButton>
      </header>
      <div className="market-picture">
        <img
          data-market-art=""
          data-market-friend={trading ? undefined : ''}
          src={trading ? market : show}
          alt=""
          draggable={false}
        />
        <svg
          data-market-scene=""
          viewBox="0 0 600 400"
          role="group"
          aria-label={ui.field}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            touch.current = null;
            setPull(null);
          }}
          onLostPointerCapture={() => {
            touch.current = null;
            setPull(null);
          }}
        >
          <MarketArt s={s} pull={pull} motion={motion} arrived={arrived} />
        </svg>
      </div>
      <div className="market-message">
        <p aria-live="polite">{message}</p>
        {(trading
          ? [
              ui.start,
              ui.offered,
              ui.removed,
              ui.missing,
              ui.swapped,
              ui.withdrawn,
              ui.reversed,
              ui.undone,
              ui.changed,
            ]
          : finished
            ? [ui.finished]
            : [ui.pinNote, ui.pinned]
        ).map((m) => (
          <p aria-hidden="true" key={m}>
            {m}
          </p>
        ))}
      </div>
      {trading && (
        <div className="market-offers">
          {offers.map((id) => (
            <StoryButton
              key={id}
              data-market-offer={id}
              aria-label={ui[id]}
              title={ui[id]}
              aria-pressed={s.offer === id}
              className={wanted === id ? 'market-find' : undefined}
              press={() => dispatch({ type: 'offer', id })}
            >
              <Chip id={id} />
            </StoryButton>
          ))}
        </div>
      )}
      {!finished && (
        <div className="market-controls">
          <div className="market-inventory">
            {available.map((id) => (
              <StoryButton
                key={id}
                data-market-item={id}
                aria-label={ui[id]}
                title={ui[id]}
                aria-pressed={
                  trading ? s.cloth.includes(id) : s.selected === id
                }
                press={() => item(id)}
              >
                <Chip id={id} />
              </StoryButton>
            ))}
          </div>
          {trading ? (
            <>
              <StoryButton
                className={matches(s) ? 'market-primary' : undefined}
                data-market-action="accept"
                press={accept}
              >
                <Icon name="accept" />
                {ui.accept}
              </StoryButton>
              <StoryButton
                data-market-action="withdraw"
                aria-label={ui.withdraw}
                title={ui.withdraw}
                disabled={!s.cloth.length}
                press={() => dispatch({ type: 'withdraw' })}
              >
                <Icon name="withdraw" />
              </StoryButton>
              <StoryButton
                data-market-action="reverse"
                aria-label={ui.reverse}
                title={ui.reverse}
                aria-pressed={s.reverse}
                press={() => dispatch({ type: 'reverse' })}
              >
                <Icon name="reverse" />
              </StoryButton>
              <StoryButton
                data-market-action="undo"
                aria-label={ui.undo}
                title={ui.undo}
                disabled={!s.history.length}
                press={() => dispatch({ type: 'undo' })}
              >
                <Icon name="undo" />
              </StoryButton>
              {canDress(s) && (
                <StoryButton
                  data-market-action="dress"
                  className="market-primary"
                  press={() => dispatch({ type: 'dress' })}
                >
                  <Icon name="dress" />
                  {ui.dress}
                </StoryButton>
              )}
            </>
          ) : (
            <>
              <StoryButton
                className="market-primary"
                data-market-action="pin"
                disabled={!s.selected}
                press={() => {
                  if (s.selected) dispatch({ type: 'pin', id: s.selected });
                }}
              >
                <Icon name="pin" />
                {ui.pin}
              </StoryButton>
              <StoryButton
                data-market-action="back"
                aria-label={ui.back}
                title={ui.back}
                press={() => dispatch({ type: 'back' })}
              >
                <Icon name="back" />
              </StoryButton>
            </>
          )}
        </div>
      )}
      {finished && (
        <div className="market-controls">
          <StoryButton
            data-market-action="replay"
            className="market-primary"
            press={() => dispatch({ type: 'replay' })}
          >
            <Icon name="replay" />
            {ui.replay}
          </StoryButton>
        </div>
      )}
    </section>
  );
}
