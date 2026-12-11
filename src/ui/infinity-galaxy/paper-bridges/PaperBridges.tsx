import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import {
  begin,
  clamp,
  fold,
  keep,
  length,
  lift,
  move,
  panel,
  ribs,
  type Board,
  type P,
  type Rib,
  type Scene,
} from './paper';
import { BridgeArt } from './BridgeArt';
import { bridgesCopy } from './copy';
import berries from './berries.webp';
import flowers from './flowers.webp';
import peony from './peony.webp';
import swallow from './swallow.webp';
import './bridges.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  pinch: 'm2 20 7-5 7 11 8-11 6 5M16 3v15m-4-5 4 5 4-5',
  open: 'M3 22h26M16 18V4m-5 5 5-5 5 5',
  step: 'm11 7 12 9-12 9Z',
  go: 'm3 8 10 8L3 24Zm12 0 11 8-11 8Z',
  lift: 'M3 20h17l4-9M5 22a2 2 0 1 0 1 0m11 0a2 2 0 1 0 1 0M11 17V3m-5 5 5-5 5 5',
  keep: 'M3 21h26v6H3Zm5-7 5 4L25 5',
  zoom: 'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-1 6 9 9',
  again: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
  back: 'm24 7-14 9 14 9Z',
  next: 'm8 7 14 9-14 9Z',
  play: 'M10 5v22l17-11Z',
};
type Glyph = keyof typeof paths;
function Icon({ name }: { name: Glyph }) {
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
type Grab = {
  id: number;
  piece: 'rib' | 'cart' | 'kept';
  rib: Rib;
  scene: Scene;
  origin: P;
  before: Board;
  live: Board;
  moved: boolean;
};
const coord = (e: E): P => {
  const matrix = e.currentTarget.getScreenCTM();
  return matrix
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    : { x: -1, y: -1 };
};
export function PaperBridges({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(() => begin()),
    [film, play] = useState<Board[] | null>(null),
    [zoom, close] = useState(false);
  const root = useRef<HTMLElement>(null),
    grip = useRef<Grab | null>(null),
    motion = useStoryMotion(),
    w = bridgesCopy(locale),
    final = s.phase === 'garden',
    rolling = s.phase === 'rolling',
    editing = s.phase === 'shape',
    running = film !== null;
  const current = s.kept[s.selected],
    last = (current?.marks.length ?? 1) - 1;
  useEffect(() => {
    if (!film) return;
    let index = 0,
      previous = 0,
      handle = 0;
    const tick = (now: number) => {
      if (!motion) {
        const end = film.at(-1);
        if (end) set(end);
        play(null);
        return;
      }
      if (now - previous >= 26) {
        previous = now;
        const v = film[index++];
        if (v) set(v);
      }
      if (index >= film.length) play(null);
      else handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [film, motion]);
  useLayoutEffect(() => {
    const id = final
      ? 'first'
      : s.phase === 'wet'
        ? 'lift'
        : s.phase === 'across'
          ? 'keep'
          : editing
            ? 'pinch'
            : 'go';
    root.current
      ?.querySelector<HTMLButtonElement>('[data-jia-action="' + id + '"]')
      ?.focus({ preventScroll: true });
  }, [s.phase, s.scene, final, editing]);
  function cross() {
    if (running || !(editing || rolling)) return;
    if (!motion) {
      set(move(s, 1));
      return;
    }
    let state = s;
    const pictures: Board[] = [];
    while (
      (state.phase === 'shape' || state.phase === 'rolling') &&
      state.progress < 1
    ) {
      state = move(state, Math.min(1, state.progress + 0.025));
      pictures.push(state);
    }
    if (pictures.length) play(pictures);
  }
  function choose(scene: Scene) {
    play(null);
    set({ ...s, selected: scene, at: (s.kept[scene]?.marks.length ?? 1) - 1 });
  }
  function watch() {
    if (!current || running) return;
    if (!motion) {
      set({
        ...s,
        at:
          s.at >= last
            ? 0
            : Math.min(last, s.at + Math.max(1, Math.round(last / 8))),
      });
      return;
    }
    play(current.marks.map((_, at) => ({ ...s, at })));
  }
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || grip.current || running) return;
    const target = e.target as Element,
      gr = target.closest('[data-jia-grip]'),
      cart = target.closest('[data-jia-cart-grip]'),
      card = target.closest('[data-jia-select]');
    if (!gr && !cart && !card) return;
    const idx = Number(gr?.getAttribute('data-jia-grip')),
      rib: Rib = idx === 1 ? 1 : idx === 2 ? 2 : 0;
    grip.current = {
      id: e.pointerId,
      piece: gr ? 'rib' : cart ? 'cart' : 'kept',
      rib,
      scene: card?.getAttribute('data-jia-select') === '1' ? 1 : 0,
      origin: coord(e),
      before: s,
      live: s,
      moved: false,
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (gr) set({ ...s, active: rib });
  }
  function slide(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = coord(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y;
    if (!g.moved && Math.hypot(dx, dy) < 2.5) return;
    g.moved = true;
    if (g.piece === 'rib') {
      const old = panel * Math.sin((g.before.folds[g.rib] * Math.PI) / 180);
      const ratio = clamp(
        (old + dy / 4.05) / panel,
        0,
        Math.sin((67 * Math.PI) / 180),
      );
      g.live = fold(g.before, g.rib, (Math.asin(ratio) * 180) / Math.PI);
      set(g.live);
    }
    if (g.piece === 'cart') {
      const width =
        length(g.before.scene) + (g.before.scene === 0 ? 100 : 89) * 0.355;
      g.live = move(g.live, g.before.progress + dx / width);
      set(g.live);
    }
  }
  function cancel(e: E) {
    const g = grip.current;
    if (g && g.id === e.pointerId) {
      grip.current = null;
      set(g.before);
    }
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = coord(e);
    if (p.x < 0 || p.x > 450 || p.y < 0 || p.y > 316) {
      cancel(e);
      return;
    }
    slide(e);
    grip.current = null;
    if (!g.moved && g.piece === 'rib')
      set(fold(g.before, g.rib, g.before.folds[g.rib] + 16));
    if (!g.moved && g.piece === 'cart')
      set(move(g.before, g.before.progress + 0.12));
    if (!g.moved && g.piece === 'kept') choose(g.scene);
  }
  function button(
    id: Glyph,
    label: string,
    act: () => void,
    text = false,
    pressed?: boolean,
  ) {
    return (
      <StoryButton
        data-jia-action={id}
        title={label}
        aria-label={label}
        aria-pressed={pressed}
        press={() => {
          if (!running || id === 'home') act();
        }}
      >
        <Icon name={id} />
        {text && label}
      </StoryButton>
    );
  }
  const msg = final
    ? w.garden
    : s.phase === 'wet'
      ? w.wet
      : s.phase === 'across'
        ? w.across
        : rolling
          ? w.rolling
          : s.folds.some((x) => x > 0)
            ? w.shaped
            : w.flat;
  return (
    <section
      className="jia-story"
      ref={root}
      data-jia-board=""
      data-jia-phase={s.phase}
      data-jia-scene={s.scene}
      data-jia-active={s.active}
      data-jia-folds={s.folds.join(',')}
      data-jia-pattern={s.pattern}
      data-jia-progress={s.progress}
      data-jia-selected={s.selected}
      data-jia-at={s.at}
      data-jia-moving={running}
      data-jia-zoom={zoom}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          editing &&
          !running &&
          ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp')
            set(
              fold(
                s,
                s.active,
                s.folds[s.active] + (e.key === 'ArrowDown' ? 6 : -6),
              ),
            );
          else
            set({
              ...s,
              active:
                ribs[(s.active + (e.key === 'ArrowLeft' ? 2 : 1)) % 3] ?? 1,
            });
        }
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {button('home', w.home, onHome)}
      </header>
      <svg
        className="jia-scene"
        viewBox="0 0 450 316"
        role="img"
        aria-label={w.scene}
        data-jia-field=""
        onPointerDown={down}
        onPointerMove={slide}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <BridgeArt s={s} zoom={zoom} />
      </svg>
      <div className="jia-controls">
        {final ? (
          <>
            <div>
              {s.kept.map((b) => (
                <StoryButton
                  key={b.scene}
                  data-jia-action={b.scene === 0 ? 'first' : 'second'}
                  aria-label={b.scene === 0 ? w.first : w.second}
                  aria-pressed={s.selected === b.scene}
                  press={() => choose(b.scene)}
                >
                  <img alt="" src={b.scene === 0 ? berries : flowers} />
                </StoryButton>
              ))}
              {button(
                'zoom',
                zoom ? w.both : w.zoom,
                () => close(!zoom),
                false,
                zoom,
              )}
              {button('play', motion ? w.play : w.step, watch, true)}
            </div>
            <div>
              {button('back', w.back, () =>
                set({ ...s, at: Math.max(0, s.at - 1) }),
              )}
              {button('next', w.next, () =>
                set({ ...s, at: Math.min(last, s.at + 1) }),
              )}
              {button(
                'again',
                w.again,
                () => {
                  close(false);
                  set(begin());
                },
                true,
              )}
            </div>
          </>
        ) : (
          <>
            {editing && (
              <>
                <div>
                  {ribs.map((i) => (
                    <StoryButton
                      key={i}
                      data-jia-choice={i}
                      aria-label={w.ribs[i]}
                      aria-pressed={s.active === i}
                      press={() => set({ ...s, active: i })}
                    >
                      <svg viewBox="0 0 32 24" aria-hidden="true">
                        <path
                          d="m1 8 5 8 5-8 5 8 5-8 5 8 5-8"
                          stroke="#e9ce96"
                          strokeWidth="2.2"
                          fill="none"
                        />
                        <circle
                          cx={6 + 10 * i}
                          cy="16"
                          r="4"
                          fill={['#df6754', '#65bec0', '#ce9e62'][i]}
                        />
                      </svg>
                    </StoryButton>
                  ))}
                  {button('pinch', w.pinch, () =>
                    set(fold(s, s.active, s.folds[s.active] + 16)),
                  )}
                  {button('open', w.open, () =>
                    set(fold(s, s.active, s.folds[s.active] - 16)),
                  )}
                  <StoryButton
                    data-jia-action="pattern"
                    aria-label={w.pattern}
                    press={() =>
                      set({ ...s, pattern: s.pattern === 0 ? 1 : 0 })
                    }
                  >
                    <img src={s.pattern === 0 ? swallow : peony} alt="" />
                  </StoryButton>
                </div>
              </>
            )}
            <div>
              {(editing || rolling) &&
                button('step', w.step, () => set(move(s, s.progress + 0.125)))}
              {(editing || rolling) && button('go', w.go, cross, true)}
              {(rolling || s.phase === 'wet' || s.phase === 'across') &&
                button('lift', w.lift, () => set(lift(s)), true)}
              {s.phase === 'across' &&
                button('keep', w.keep, () => set(keep(s)), true)}
            </div>
          </>
        )}
      </div>
      <div className="jia-hint">
        <p role="status">{msg}</p>
        {[w.garden, w.wet, w.across, w.rolling, w.shaped, w.flat].map((x) => (
          <p aria-hidden="true" key={x}>
            {x}
          </p>
        ))}
      </div>
    </section>
  );
}
