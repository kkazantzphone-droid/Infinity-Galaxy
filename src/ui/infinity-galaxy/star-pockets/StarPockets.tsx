import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { PocketArt } from './PocketArt';
import {
  available,
  display,
  position,
  tray,
  choose,
  finish,
  inspect,
  nearest,
  pack,
  pull,
  put,
  seam,
  start,
  tuck,
  type Bag,
  type P,
  type Toy,
} from './seam';
import { pocketsCopy } from './copy';
import { toys, patches } from './paint';
import canvas from './canvas.webp';
import lookout from './lookout.webp';
import './pockets.css';

const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  spot: 'M3 16h26m-20-5-6 5 6 5m14-10 6 5-6 5M16 9v14',
  put: 'M4 23q12 11 24 0m-12-19v17m-7-7 7 7 7-7',
  close: 'M3 16h25m-9-9 9 9-9 9',
  unzip: 'M29 16H4m9-9-9 9 9 9',
  lining: 'M3 21q0-15 9-10l11 9q-5 7-13 3m10-14 7-5m-1 7 2-7-7 1',
  keep: 'M4 14v13h24V14M10 14v-3a6 6 0 0 1 12 0v3M5 18q11 6 22 0',
  both: 'M2 9h12v17H2Zm16 0h12v17H18Z',
  again: 'M5 18a11 11 0 1 1 3 8M3 9l2 9 9-3',
};
function Sign({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type Piece = Toy | 'slider' | 'fold' | 'mouth' | 'first' | 'second';
type Grip = {
  id: number;
  piece: Piece;
  origin: P;
  offset: P;
  before: Bag;
  live: Bag;
  moved: boolean;
};
function where(e: E): P {
  const m = e.currentTarget.getScreenCTM();
  if (!m) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
export function StarPockets({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [floating, float] = useState<{ toy: Toy; p: P } | null>(null),
    root = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null);
  const w = pocketsCopy(locale),
    scene = s.phase === 'lookout',
    overview = scene && s.view === null,
    packing = s.phase === 'pack',
    page = display(s);
  const step = (d: number) => set(pull(s, position(s) + d));
  useLayoutEffect(() => {
    const action =
      s.phase === 'lookout'
        ? s.view === null
          ? 'first'
          : 'unzip'
        : s.phase === 'pack'
          ? s.chosen
          : 'close';
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-pocket-action="' + action + '"]',
      )
      ?.focus({ preventScroll: true });
  }, [s.phase, s.page, s.view, s.chosen]);
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current) return;
    const n = e.target as Element,
      p = where(e),
      patch = n.closest<SVGElement>('[data-pocket-case]'),
      toy = n.closest<SVGElement>('[data-pocket-toy]');
    let piece: Piece,
      anchor = p;
    if (overview && patch)
      piece = patch.dataset.pocketCase === '0' ? 'first' : 'second';
    else if (packing && toy) {
      piece = toy.dataset.pocketToy === 'moon' ? 'moon' : 'star';
      anchor = tray(piece);
    } else if (packing && n.closest('[data-pocket-target]')) piece = 'mouth';
    else if (!packing && !overview && n.closest('[data-pocket-slider]')) {
      piece = 'slider';
      const a = seam(page, position(s));
      anchor = { x: a.x, y: a.y + (scene ? 54 : 0) };
    } else if (s.phase === 'zip' && n.closest('[data-pocket-fold]'))
      piece = 'fold';
    else return;
    const g = {
      id: e.pointerId,
      piece,
      origin: p,
      offset: { x: p.x - anchor.x, y: p.y - anchor.y },
      before: s,
      live: s,
      moved: false,
    };
    grip.current = g;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (piece === 'moon' || piece === 'star') {
      g.live = choose(s, piece);
      set(g.live);
    }
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = where(e);
    if (!g.moved && Math.hypot(p.x - g.origin.x, p.y - g.origin.y) < 4) return;
    g.moved = true;
    const a = { x: p.x - g.offset.x, y: p.y - g.offset.y };
    if (g.piece === 'star' || g.piece === 'moon') float({ toy: g.piece, p: a });
    if (g.piece === 'slider') {
      const v = nearest(display(g.before), {
        x: a.x,
        y: a.y - (g.before.phase === 'lookout' ? 54 : 0),
      });
      if (v.away <= 50) {
        g.live = pull(g.live, v.at);
        set(g.live);
      }
    }
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    float(null);
    set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = where(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 375) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    float(null);
    if ((g.piece === 'star' || g.piece === 'moon') && g.moved)
      set(put(g.live, g.piece, { x: p.x - g.offset.x, y: p.y - g.offset.y }));
    if (g.piece === 'mouth' && !g.moved) set(put(g.before, g.before.chosen, p));
    if (g.piece === 'fold')
      set(tuck(g.before, p.y <= g.origin.y ? 'up' : 'down'));
    if (!g.moved && (g.piece === 'first' || g.piece === 'second'))
      set(inspect(g.before, g.piece === 'first' ? 0 : 1));
  }
  const icon = (
    name: keyof typeof paths,
    title: string,
    act: () => void,
    withText = false,
    disabled = false,
  ) => (
    <StoryButton
      data-pocket-action={name}
      title={title}
      aria-label={title}
      disabled={disabled}
      press={act}
    >
      <Sign name={name} />
      {withText && title}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="leni-story"
      data-pockets=""
      data-pocket-phase={s.phase}
      data-pocket-page={page}
      data-pocket-view={s.view ?? 'both'}
      data-pocket-note={s.note}
      data-pocket-position={position(s)}
      data-pocket-tucked={s.tucked ?? 'loose'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !packing &&
          !overview &&
          (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
        ) {
          e.preventDefault();
          step(e.key === 'ArrowRight' ? 0.16 : -0.16);
        }
      }}
    >
      <header>
        <h2>{scene ? w.ending : w.title}</h2>
        {icon('home', w.home, onHome)}
      </header>
      <div className="leni-stage">
        <img src={scene ? lookout : canvas} alt="" draggable={false} />
        <svg
          data-pocket-scene=""
          viewBox="0 0 600 375"
          role="img"
          aria-label={w.scene}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <PocketArt s={s} floating={floating} />
        </svg>
      </div>
      <div className="leni-controls">
        <div className="leni-row">
          {packing && (
            <>
              {(['star', 'moon'] as const)
                .filter((toy) => available(s, toy))
                .map((toy) => (
                  <StoryButton
                    key={toy}
                    data-pocket-action={toy}
                    aria-label={w[toy]}
                    title={w[toy]}
                    aria-pressed={s.chosen === toy}
                    press={() => set(choose(s, toy))}
                  >
                    <img src={toys[toy]} alt="" />
                  </StoryButton>
                ))}
              {icon('spot', w.spot, () =>
                set({
                  ...s,
                  spot: s.spot < 0.4 ? 0.52 : s.spot < 0.6 ? 0.7 : 0.32,
                }),
              )}
              {icon('put', w.put, () => set(pack(s)), true)}
            </>
          )}
          {!packing && !overview && (
            <>
              {icon('unzip', w.unzip, () => step(-0.16))}
              {icon('close', w.close, () => step(0.16))}
              {s.phase === 'zip' && (
                <>
                  {icon(
                    'lining',
                    w.lining,
                    () => set(tuck(s, 'up')),
                    false,
                    !!s.tucked,
                  )}
                  {icon(
                    'keep',
                    w.keep,
                    () => set(finish(s)),
                    true,
                    position(s) < 0.99999,
                  )}
                </>
              )}
              {scene && icon('both', w.both, () => set(inspect(s, null)), true)}
            </>
          )}
          {overview && (
            <>
              {([0, 1] as const).map((i) => (
                <StoryButton
                  key={i}
                  data-pocket-action={i === 0 ? 'first' : 'second'}
                  aria-label={i === 0 ? w.first : w.second}
                  title={i === 0 ? w.first : w.second}
                  press={() => set(inspect(s, i))}
                >
                  <img src={patches[i]} alt="" />
                </StoryButton>
              ))}
              {icon('again', w.again, () => set(start()), true)}
            </>
          )}
        </div>
      </div>
      <div className="leni-hint">
        <p role="status">{w[s.note]}</p>
        {(
          [
            'pack',
            'choose',
            'miss',
            'zip',
            'catch',
            'slack',
            'freed',
            'closed',
            'next',
            'lookout',
            'open',
            'back',
          ] as const
        ).map((key) => (
          <p key={key} aria-hidden="true">
            {w[key]}
          </p>
        ))}
      </div>
    </section>
  );
}
