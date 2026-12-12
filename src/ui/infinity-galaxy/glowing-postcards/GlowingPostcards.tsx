import {
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { postcardCopy } from './copy';
import { Art, Display, Mark } from './CardArt';
import { circuit } from './circuit';
import {
  closestPad,
  distance,
  layout,
  pads,
  type Card,
  type Pad,
  type Point,
} from './foil';
import { desk, initial } from './workshop';
import cottage from './fireflies.webp';
import den from './reading-den.webp';
import windowArt from './window.webp';
import './postcards.css';
type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  part: string;
  at: Point;
  moved: boolean;
  bends: Point[];
};
const hintKeys = [
  'start',
  'choose',
  'taped',
  'long',
  'gap',
  'backwards',
  'lit',
  'ready',
  'storefront',
] as const;
const paths = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  flip: 'M6 17a10 10 0 0 1 17-8l3 3m-8 0h9V4M26 17A10 10 0 0 1 9 24l-3-3m8 0H5v8',
  flap: 'M3 24l8-16 17 7-10 12Z M20 3v8m-4-4 4 4 4-4',
  undo: 'M6 13h12a8 8 0 0 1 0 16m-7-22-6 6 6 6',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 6h26v21H3ZM3 12h26M16 12v15',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  lightFireflies: 'M2 17 16 4l14 13m-5-3v14H7V14m5 7h8v7',
  lightDen: 'M3 26v-5a13 13 0 0 1 26 0v5Zm6-4 7-4 7 4v5l-7-3-7 3Z',
};
type Tool = keyof typeof paths;
function padName(value: string): value is Pad {
  return pads.some((p) => p === value);
}
export function GlowingPostcards({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(desk, undefined, () => initial()),
    [loose, setLoose] = useState<Point[] | null>(null);
  const root = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    ui = postcardCopy(locale);
  const net = useMemo(() => circuit(s.card, s.strips), [s.card, s.strips]),
    geo = layout(s.card),
    shop = s.stage === 'shop';
  const lit = !shop && s.closed && s.forward && net.connected;
  const focus = shop
    ? 'light-fireflies'
    : s.earned
      ? s.card === 'fireflies'
        ? 'next'
        : 'show'
      : 'seed';
  useLayoutEffect(() => {
    const btn = root.current?.querySelector<HTMLButtonElement>(
      '[data-post-action="' + focus + '"]',
    );
    btn?.focus({ preventScroll: true });
  }, [focus, s.card]);
  function pos(e: E) {
    const basis = e.currentTarget.getScreenCTM();
    if (!basis) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      basis.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function pick(el: Element | null) {
    const d = el?.closest<SVGElement>(
      '[data-foil-pad],[data-post-part],[data-post-keepsake]',
    )?.dataset;
    return d?.foilPad ?? d?.postPart ?? d?.postKeepsake ?? '';
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const part = pick(e.target as Element);
    if (!part) return;
    grip.current = {
      id: e.pointerId,
      at: pos(e),
      part,
      moved: false,
      bends: [],
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    if (part === 'flap') act({ type: 'flap', closed: true });
    if (part === 'fireflies' || part === 'den')
      act({ type: 'window', card: part, closed: true });
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId || !padName(g.part)) return;
    const p = pos(e);
    if (distance(p, g.at) > 5) g.moved = true;
    if (!g.moved) return;
    const last = g.bends.at(-1) ?? geo[g.part];
    if (distance(last, p) >= 4) g.bends.push(p);
    setLoose([geo[g.part], ...g.bends, p]);
  }
  function liftPart(part: string) {
    if (part === 'flap') act({ type: 'flap', closed: false });
    else if (part === 'fireflies' || part === 'den')
      act({ type: 'window', card: part, closed: false });
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    grip.current = null;
    setLoose(null);
    liftPart(g.part);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    const p = pos(e),
      inside = p.x >= 0 && p.x <= 620 && p.y >= 0 && p.y <= 365;
    const release = pick(document.elementFromPoint(e.clientX, e.clientY));
    grip.current = null;
    setLoose(null);
    liftPart(g.part);
    if (!inside) return;
    if (g.part === 'plug' && release === g.part && distance(p, g.at) < 14) {
      act({ type: 'flip' });
      return;
    }
    if (!padName(g.part)) return;
    if (!g.moved && distance(p, g.at) < 6) {
      if (release === g.part) act({ type: 'pad', pad: g.part });
      return;
    }
    const to = padName(release) ? release : closestPad(s.card, p);
    if (!to || to === g.part) {
      act({ type: 'miss' });
      return;
    }
    // The copper snaps to the metal stud; discard the pointer samples in the
    // starting and finishing studs so a thumb can start from either edge.
    const bends = g.bends.filter(
      (v) => distance(v, geo[g.part as Pad]) > 17 && distance(v, geo[to]) > 17,
    );
    act({ type: 'lay', from: g.part, to, bends });
  }
  function button(
    id: Tool,
    fn: () => void,
    text = false,
    lead = false,
    pressed?: boolean,
  ) {
    const label =
      id === 'flap'
        ? s.closed
          ? ui.open
          : ui.flap
        : id === 'lightFireflies'
          ? ui.viewFireflies
          : id === 'lightDen'
            ? ui.viewDen
            : ui[id];
    const key =
      id === 'lightFireflies'
        ? 'light-fireflies'
        : id === 'lightDen'
          ? 'light-den'
          : id;
    return (
      <StoryButton
        key={id}
        data-post-action={key}
        aria-label={label}
        aria-pressed={pressed}
        disabled={(id === 'next' || id === 'show') && !s.earned}
        title={label}
        className={lead ? 'post-lead' : undefined}
        press={fn}
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d={paths[id]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {text &&
          (id === 'flap' ? (
            <span className="post-switch-label">
              <span aria-hidden="true">{ui.flap}</span>
              <span aria-hidden="true">{ui.open}</span>
              <span>{label}</span>
            </span>
          ) : (
            <span>{label}</span>
          ))}
      </StoryButton>
    );
  }
  return (
    <section
      className="kiko-postcards"
      ref={root}
      data-glowing-postcards=""
      data-post-card={s.card}
      data-post-stage={s.stage}
      data-post-forward={s.forward}
      data-post-closed={s.closed}
      data-post-lit={lit}
      data-post-connected={net.connected}
      data-post-earned={s.earned}
      data-post-count={s.strips.length}
      data-post-note={s.note}
      data-post-selected={s.selected ?? ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{shop ? ui.ending : ui.title}</h2>
        {button('home', onHome)}
      </header>
      <div className="post-stage">
        <img
          src={shop ? windowArt : s.card === 'fireflies' ? cottage : den}
          alt=""
          draggable={false}
        />
        <svg
          data-post-scene=""
          viewBox="0 0 620 365"
          role="group"
          aria-label={shop ? ui.storefront : ui.scene}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {shop ? (
            (['fireflies', 'den'] as Card[]).map((card) => {
              const print = s.prints[card];
              return print ? (
                <Display
                  key={card}
                  card={card}
                  print={print}
                  lit={s.windows[card]}
                />
              ) : null;
            })
          ) : (
            <Art s={s} net={net} loose={loose} />
          )}
        </svg>
        {!shop && <span className="post-name">{ui[s.card]}</span>}
      </div>
      <div className="post-status">
        {hintKeys.map((n) => (
          <span key={n} aria-hidden="true">
            {ui[n]}
          </span>
        ))}
        <p role="status">{ui[s.note]}</p>
      </div>
      {!shop && (
        <>
          <div className="post-row">
            {pads.map((pad) => (
              <StoryButton
                key={pad}
                data-post-action={pad}
                aria-label={ui[pad]}
                title={ui[pad]}
                aria-pressed={s.selected === pad}
                press={() => act({ type: 'pad', pad })}
              >
                <svg aria-hidden="true" viewBox="-16 -16 32 32">
                  <Mark pad={pad} />
                </svg>
              </StoryButton>
            ))}
          </div>
          <div className="post-row">
            {button('undo', () => act({ type: 'undo' }))}
            {button(
              'flip',
              () => act({ type: 'flip' }),
              true,
              s.note === 'backwards',
            )}
            {button(
              'flap',
              () => act({ type: 'flap', closed: !s.closed }),
              true,
              net.connected,
              s.closed,
            )}
            {button(
              s.card === 'fireflies' ? 'next' : 'show',
              () => act({ type: 'keep' }),
              true,
              s.earned,
            )}
          </div>
        </>
      )}
      {shop && (
        <div className="post-row">
          {button(
            'lightFireflies',
            () =>
              act({
                type: 'window',
                card: 'fireflies',
                closed: !s.windows.fireflies,
              }),
            true,
            s.windows.fireflies,
            s.windows.fireflies,
          )}
          {button(
            'lightDen',
            () => act({ type: 'window', card: 'den', closed: !s.windows.den }),
            true,
            s.windows.den,
            s.windows.den,
          )}
          {button('replay', () => act({ type: 'replay' }), true)}
        </div>
      )}
    </section>
  );
}
