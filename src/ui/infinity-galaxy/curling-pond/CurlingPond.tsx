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
  advance,
  begin,
  brushPosition,
  configure,
  distance,
  inHouse,
  inspect,
  keep,
  launch,
  polish,
  retry,
  sweepHere,
  type Ice,
  type Point,
} from './ice';
import { curlCopy } from './copy';
import { PondArt, Postcard } from './PondArt';
import ice from './ice.webp';
import lodge from './lodge.webp';
import broom from './broom.webp';
import './pond.css';
const vectors = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  send: 'M4 23h21m-7-8 8 8-8 6M3 12c0-5 12-5 12 0v3H3Zm3-3v-4h5v4',
  glide: 'm4 8 11 8L4 24Zm12 0 11 8-11 8Z',
  reset: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
  keep: 'M4 18l8 9L29 6',
  up: 'M4 24 24 7m-12 0h13v13',
  down: 'm4 8 20 17m-12 0h13V12',
  softer: 'M5 16h22',
  harder: 'M5 16h22M16 5v22',
  left: 'M27 16H5m9-9-9 9 9 9',
  right: 'M5 16h22m-9-9 9 9-9 9',
  higher: 'M16 26V5m-8 9 8-9 8 9',
  lower: 'M16 5v21m-8-9 8 9 8-9',
  again: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
  back: 'm24 7-14 9 14 9Z',
  next: 'm8 7 14 9-14 9Z',
  replay: 'M10 5v22l17-11Z',
};
type Glyph = keyof typeof vectors | 'sweep' | 'broom';
function Icon({ name }: { name: Glyph }) {
  if (name === 'sweep' || name === 'broom') return <img src={broom} alt="" />;
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={vectors[name]}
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
  piece: 'broom' | 'stone' | 'ice';
  origin: Point;
  previous: Point;
  before: Ice;
  live: Ice;
  moved: boolean;
};
const coords = (e: E): Point => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: -1, y: -1 };
};
export function CurlingPond({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(() => begin()),
    [film, play] = useState<Ice[] | null>(null),
    [tool, chooseTool] = useState(false);
  const root = useRef<HTMLElement>(null),
    grip = useRef<Grab | null>(null);
  const w = curlCopy(locale),
    motionAllowed = useStoryMotion(),
    moving = film !== null,
    final = s.phase === 'lodge',
    hit = inHouse(s),
    stopped = s.phase === 'stopped';
  useEffect(() => {
    if (!film) return;
    let frame = 0,
      last = 0,
      handle = 0;
    const tick = (now: number) => {
      if (!motionAllowed) {
        const resting = film.at(-1);
        if (resting) set(resting);
        play(null);
        return;
      }
      if (now - last >= 20) {
        last = now;
        const picture = film[frame++];
        if (picture) set(picture);
      }
      if (frame === film.length) play(null);
      else handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [film, motionAllowed]);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        '[data-curl-action="' +
          (final
            ? 'first'
            : stopped
              ? hit
                ? 'keep'
                : 'reset'
              : s.phase === 'ready'
                ? 'sweep'
                : 'glide') +
          '"]',
      )
      ?.focus({ preventScroll: true });
  }, [s.lane, s.phase, final, stopped, hit]);
  function motion(
    state: Ice,
    frames: number,
    step: (a: Ice) => Ice,
    done: (a: Ice) => boolean,
  ) {
    if (moving) return;
    const pictures: Ice[] = [];
    let a = state;
    for (let i = 0; i < frames && !done(a); i++) {
      a = step(a);
      pictures.push(a);
    }
    if (!pictures.length || !motionAllowed) set(a);
    else play(pictures);
  }
  function slide(state = s) {
    if (moving || !['ready', 'gliding'].includes(state.phase)) return;
    const a = launch(state);
    set(a);
    chooseTool(false);
    motion(
      a,
      22,
      (v) => advance(v, 1),
      (v) => v.phase !== 'gliding',
    );
  }
  function show(lane = s.selected) {
    if (moving || !s.kept[lane]) return;
    const a = inspect(s, lane, 1);
    set(a);
    motion(
      a,
      100,
      (v) => inspect(v, lane, v.at + 2),
      (v) => v.at >= (v.kept[lane]?.trail.length ?? 0),
    );
  }
  function shift(dx: number, dy: number) {
    set({
      ...s,
      cursor: brushPosition({ x: s.cursor.x + dx, y: s.cursor.y + dy }),
    });
  }
  function down(e: E) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      grip.current ||
      moving ||
      stopped ||
      final
    )
      return;
    const p = coords(e),
      t = e.target as Element;
    const piece = t.closest('[data-curl-broom-grip]')
      ? 'broom'
      : t.closest('[data-curl-stone-grip]')
        ? 'stone'
        : 'ice';
    if (piece === 'ice' && (p.x < 12 || p.x > 438 || p.y < 12 || p.y > 256))
      return;
    grip.current = {
      id: e.pointerId,
      piece,
      origin: p,
      previous: piece === 'broom' ? s.cursor : p,
      before: s,
      live: s,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    const p = coords(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y;
    if (!g.moved && distance(p, g.origin) < 3) return;
    g.moved = true;
    if (g.piece === 'stone') {
      g.live = configure(
        g.before,
        (Math.atan2(dy, Math.max(1, dx)) * 180) / Math.PI,
        6.2 + Math.hypot(dx, dy) / 22,
      );
    } else {
      const q =
        g.piece === 'broom'
          ? { x: g.before.cursor.x + dx, y: g.before.cursor.y + dy }
          : p;
      if (distance(q, g.previous) < 0.5) return;
      g.live = polish(g.live, g.previous, q);
      g.previous = q;
    }
    set(g.live);
  }
  function cancel(e: E) {
    const g = grip.current;
    if (g && e.pointerId === g.id) {
      grip.current = null;
      set(g.before);
    }
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = coords(e);
    if (p.x < 0 || p.x > 450 || p.y < 0 || p.y > 270) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    if (g.piece === 'stone') {
      slide(g.live);
      return;
    }
    if (!g.moved)
      set(
        sweepHere(
          g.piece === 'broom'
            ? g.before
            : { ...g.before, cursor: brushPosition(p) },
        ),
      );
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
        data-curl-action={id}
        title={label}
        aria-label={label}
        aria-pressed={pressed}
        aria-disabled={moving && id !== 'home'}
        press={() => {
          if (!moving || id === 'home') act();
        }}
      >
        <Icon name={id} />
        {text && label}
      </StoryButton>
    );
  }
  const msg = final
    ? w.lodge
    : hit
      ? w.hit
      : stopped
        ? w.missed
        : tool
          ? w.sweepTip
          : s.phase === 'ready'
            ? w.ready
            : w.gliding;
  return (
    <section
      className="demi-pond"
      ref={root}
      data-curl=""
      data-curl-phase={s.phase}
      data-curl-lane={s.lane}
      data-curl-angle={s.angle}
      data-curl-power={s.power}
      data-curl-hit={hit}
      data-curl-strokes={s.strokes.length}
      data-curl-selected={s.selected}
      data-curl-at={s.at}
      data-curl-moving={moving}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
          return;
        }
        if (moving || final || stopped || !e.key.startsWith('Arrow')) return;
        e.preventDefault();
        const dir = e.key.slice(5);
        if (tool || s.phase === 'gliding')
          shift(
            dir === 'Left' ? -16 : dir === 'Right' ? 16 : 0,
            dir === 'Up' ? -14 : dir === 'Down' ? 14 : 0,
          );
        else if (dir === 'Up' || dir === 'Down')
          set(configure(s, s.angle + (dir === 'Up' ? -3 : 3), s.power));
        else
          set(configure(s, s.angle, s.power + (dir === 'Left' ? -0.3 : 0.3)));
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {button('home', w.home, onHome)}
      </header>
      <div className={'demi-stage' + (final ? ' demi-lodge' : '')}>
        <img src={final ? lodge : ice} alt="" draggable={false} />
        <svg
          data-curl-scene=""
          viewBox="0 0 450 270"
          role="img"
          aria-label={w.scene}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <PondArt s={s} />
        </svg>
      </div>
      <div className="demi-rows">
        {final ? (
          <>
            <div className="demi-album">
              {s.kept.map((record) => (
                <StoryButton
                  key={record.lane}
                  data-curl-action={record.lane === 0 ? 'first' : 'second'}
                  aria-label={record.lane === 0 ? w.first : w.second}
                  aria-pressed={s.selected === record.lane}
                  press={() => {
                    if (!moving) set(inspect(s, record.lane));
                  }}
                >
                  <Postcard record={record} />
                </StoryButton>
              ))}
            </div>
            <div>
              {button('back', w.back, () =>
                set(inspect(s, s.selected, s.at - 5)),
              )}
              {button('replay', w.replay, () => show(), true)}
              {button('next', w.next, () =>
                set(inspect(s, s.selected, s.at + 5)),
              )}
              {button('again', w.again, () => {
                chooseTool(false);
                set(begin());
              })}
            </div>
          </>
        ) : stopped ? (
          <div>
            {button(
              'reset',
              w.reset,
              () => {
                chooseTool(false);
                set(retry(s));
              },
              true,
            )}
            {hit &&
              button(
                'keep',
                w.keep,
                () => {
                  chooseTool(false);
                  set(keep(s));
                },
                true,
              )}
          </div>
        ) : (
          <>
            <div>
              {button('sweep', w.sweep, () => set(sweepHere(s)), true)}
              {s.phase === 'ready'
                ? button('send', w.send, () => slide(), true)
                : button('glide', w.glide, () => slide(), true)}
            </div>
            <div>
              {button('broom', w.broom, () => chooseTool(!tool), false, tool)}
              {tool ? (
                <>
                  {button('left', w.left, () => shift(-16, 0))}
                  {button('right', w.right, () => shift(16, 0))}
                  {button('higher', w.higher, () => shift(0, -14))}
                  {button('lower', w.lower, () => shift(0, 14))}
                </>
              ) : s.phase === 'ready' ? (
                <>
                  {button('up', w.up, () =>
                    set(configure(s, s.angle - 3, s.power)),
                  )}
                  {button('down', w.down, () =>
                    set(configure(s, s.angle + 3, s.power)),
                  )}
                  {button('softer', w.softer, () =>
                    set(configure(s, s.angle, s.power - 0.3)),
                  )}
                  {button('harder', w.harder, () =>
                    set(configure(s, s.angle, s.power + 0.3)),
                  )}
                </>
              ) : (
                button('reset', w.reset, () => set(retry(s)))
              )}
            </div>
          </>
        )}
      </div>
      <p role="status">{msg}</p>
    </section>
  );
}
