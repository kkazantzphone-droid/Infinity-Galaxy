import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  aim,
  beds,
  bloom,
  grow,
  keep,
  start,
  undo,
  type Garden,
  type Page,
} from './growth';
import { Growing, FlowerWindow } from './WindowArt';
import { sproutsCopy } from './copy';
import { flowers } from './paint';
import daylight from './window.webp';
import evening from './evening.webp';
import './sprouts.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  left: 'M28 16H5m9-8-9 8 9 8',
  right: 'M4 16h23m-9-8 9 8-9 8',
  shine: 'M8 28Q8 15 24 6M8 22Q1 8 27 3 28 24 8 22Z',
  back: 'M4 15h13a8 8 0 0 1 0 16M12 7l-8 8 8 8',
  put: 'M6 17h20l-3 12H9Zm10 0V7m0 8q-8 0-8-8 8 0 8 8Zm0-3q1-9 8-9-1 8-8 9Z',
  zoom: 'M21 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 9 9',
  again: 'M5 18a11 11 0 1 1 3 8M3 9l2 9 9-3',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type Part = 'sun' | 'rail' | 'tip' | 'hoop' | 'blossom' | Page;
type Grab = {
  id: number;
  piece: Part;
  origin: { x: number; y: number };
  before: Garden;
  moved: boolean;
};
function pos(e: E) {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: -1, y: -1 };
}
export function WindowSprouts({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [close, zoom] = useState(false),
    grip = useRef<Grab | null>(null),
    root = useRef<HTMLElement>(null),
    w = sproutsCopy(locale);
  const final = s.phase === 'window',
    bud = s.phase === 'bud';
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-sprout-action="' +
          (final ? 'first' : bud ? 'put' : s.page === 0 ? 'left' : 'right') +
          '"]',
      )
      ?.focus({ preventScroll: true });
  }, [final, bud, s.page]);
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const n = e.target as Element,
      kept = n.closest<SVGElement>('[data-sprout-kept]');
    let piece: Part;
    if (kept && final) piece = kept.dataset.sproutKept === '0' ? 0 : 1;
    else if (!final && n.closest('[data-sprout-sun]')) piece = 'sun';
    else if (!final && n.closest('[data-sprout-rail]')) piece = 'rail';
    else if (!final && n.closest('[data-sprout-tip]')) piece = 'tip';
    else if (!final && n.closest('[data-sprout-hoop]')) piece = 'hoop';
    else if (bud && n.closest('[data-sprout-blossom]')) piece = 'blossom';
    else return;
    const p = pos(e);
    grip.current = {
      id: e.pointerId,
      piece,
      origin: p,
      before: s,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (piece === 'rail') set(aim(s, p.x));
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e),
      d = p.x - g.origin.x;
    if (Math.hypot(d, p.y - g.origin.y) > 4) g.moved = true;
    if (g.moved && (g.piece === 'sun' || g.piece === 'rail'))
      set(aim(g.before, g.piece === 'sun' ? g.before.sun + d : p.x));
  }
  function cancel(e: E) {
    const g = grip.current;
    if (g?.id !== e.pointerId) return;
    grip.current = null;
    set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 375) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    if (g.moved) return;
    if (g.piece === 'tip' || g.piece === 'sun') set(grow(g.before));
    if (g.piece === 'hoop') set(aim(g.before, beds[g.before.page].hoop.x));
    if (g.piece === 'blossom')
      set(bloom(g.before, g.before.flower === 'gold' ? 'poppy' : 'gold'));
    if (typeof g.piece === 'number') set({ ...g.before, selected: g.piece });
  }
  const button = (
    key: keyof typeof paths,
    label: string,
    press: () => void,
    text = false,
    disabled = false,
  ) => (
    <StoryButton
      data-sprout-action={key}
      aria-label={label}
      title={label}
      press={press}
      disabled={disabled}
    >
      <Icon name={key} />
      {text && label}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="lotte-story"
      data-sprouts=""
      data-sprout-page={s.page}
      data-sprout-phase={s.phase}
      data-sprout-note={s.note}
      data-sprout-light={s.sun}
      data-sprout-count={s.nodes.length}
      data-sprout-selected={s.selected}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          s.phase === 'grow' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          e.preventDefault();
          set(aim(s, s.sun + (e.key === 'ArrowLeft' ? -45 : 45)));
        }
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {button('home', w.home, onHome)}
      </header>
      <div className="lotte-stage">
        <img src={final ? evening : daylight} alt="" draggable={false} />
        <svg
          viewBox="0 0 600 375"
          role="img"
          aria-label={w.scene}
          data-sprout-scene=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerCancel={cancel}
          onPointerUp={up}
          onLostPointerCapture={cancel}
        >
          {final ? <FlowerWindow s={s} close={close} /> : <Growing s={s} />}
        </svg>
      </div>
      <div className="lotte-controls">
        <div className="lotte-row">
          {s.phase === 'grow' && (
            <>
              {button('left', w.left, () => set(aim(s, s.sun - 45)))}
              {button('right', w.right, () => set(aim(s, s.sun + 45)))}
              {button('shine', w.shine, () => set(grow(s)), true)}
            </>
          )}
          {!final &&
            button(
              'back',
              w.back,
              () => set(undo(s)),
              false,
              s.nodes.length === 1,
            )}
          {bud && (
            <>
              {(['poppy', 'gold'] as const).map((f) => (
                <StoryButton
                  key={f}
                  data-sprout-action={f}
                  aria-label={w[f]}
                  title={w[f]}
                  aria-pressed={s.flower === f}
                  press={() => set(bloom(s, f))}
                >
                  <img src={flowers[f]} alt="" />
                </StoryButton>
              ))}
              {button('put', w.put, () => set(keep(s)), true)}
            </>
          )}
          {final && (
            <>
              {s.plants.map(({ page: i, flower }) => (
                <StoryButton
                  key={i}
                  data-sprout-action={i === 0 ? 'first' : 'second'}
                  aria-label={i === 0 ? w.firstPot : w.secondPot}
                  title={i === 0 ? w.firstPot : w.secondPot}
                  aria-pressed={s.selected === i}
                  press={() => set({ ...s, selected: i })}
                >
                  <img src={flowers[flower]} alt="" />
                </StoryButton>
              ))}
              {button('zoom', close ? w.both : w.close, () => zoom(!close))}
              {button(
                'again',
                w.again,
                () => {
                  zoom(false);
                  set(start());
                },
                true,
              )}
            </>
          )}
        </div>
      </div>
      <div className="lotte-hint">
        <p role="status">{w[s.note]}</p>
        {(
          [
            'first',
            'aim',
            'leaf',
            'shelf',
            'edge',
            'undo',
            'seed',
            'bud',
            'flower',
            'second',
            'window',
          ] as const
        ).map((k) => (
          <p key={k} aria-hidden="true">
            {w[k]}
          </p>
        ))}
      </div>
    </section>
  );
}
