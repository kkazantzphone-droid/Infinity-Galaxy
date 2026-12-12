import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { rollerCopy } from './copy';
import { RollerArt, Flower, Motif, Swatches } from './RollerArt';
import {
  advance,
  boards,
  gripTravel,
  last,
  nextInk,
  palette,
  reached,
  refit,
  type Garden,
  type Print,
  type Side,
  type Point,
  type Radius,
  type Pose,
} from './axle';
import night from './night.webp';
import './painted-rollers.css';
const gardens: Garden[] = ['sun', 'bell'];
type Grip = {
  id: number;
  start: Point;
  original: Print;
  live: Print;
  base: Pose;
  prior: number;
  moved: boolean;
  view: Garden | null;
  side: Side | null;
};
type Film = {
  garden: Garden;
  from: number;
  to: number;
  clock: boolean;
  serial: number;
};
function fieldPoint(e: PointerEvent<SVGSVGElement>): Point {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
}
export function PaintedRollers({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = rollerCopy(locale),
    motion = useStoryMotion(),
    [jobs, put] = useState(boards),
    [garden, choose] = useState<Garden>('sun'),
    [side, selectSide] = useState<Side>('left'),
    [kept, store] = useState<Garden[]>([]),
    [gallery, show] = useState(false),
    [selected, select] = useState<Garden | null>(null),
    [zoom, inspect] = useState(false),
    [film, project] = useState<Film | null>(null),
    [frame, seek] = useState(0),
    [history, remember] = useState<Partial<Record<Garden, Print[]>>>({}),
    [held, holding] = useState(false);
  const ref = useRef<HTMLElement>(null),
    hand = useRef<Grip | null>(null),
    focus = useRef('title'),
    seq = useRef(0);
  const p = jobs[garden],
    pose = last(p),
    rig = pose.rig,
    phase = gallery ? 'gallery' : kept.length === 2 ? 'ready' : 'work',
    busy = !!film && phase === 'work' && motion && frame < film.to,
    shown = busy ? Math.min(frame, p.frames.length - 1) : p.frames.length - 1,
    done = !film || frame >= film.to,
    hit = reached(garden, pose),
    first = p.frames.every((f) => f.fitted);
  const note = gallery
    ? 'show'
    : phase === 'ready'
      ? 'ready'
      : hit >= 0
        ? 'hit'
        : p.edge
          ? 'edge'
          : first
            ? 'first'
            : 'walking';
  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    focus.current = '';
    ref.current
      ?.querySelector<HTMLElement>(
        id === 'title' ? 'h2' : '[data-roller-action="' + id + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    if (
      gallery &&
      done &&
      document.activeElement?.getAttribute('data-roller-action') === 'step'
    )
      ref.current
        ?.querySelector<HTMLElement>(
          '[data-roller-action="watch-' + selected + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [gallery, done, selected]);
  useEffect(() => {
    if (!film || !film.clock || !motion) return;
    let raf = 0;
    const start = performance.now(),
      duration = gallery
        ? Math.max(1450, Math.min(4600, (film.to - film.from) * 30))
        : 145;
    const tick = (t: number) => {
      const a = Math.max(0, Math.min(1, (t - start) / duration));
      seek(Math.round(film.from + (film.to - film.from) * a));
      if (a < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [film, motion, gallery]);
  function set(next: Print) {
    put((prev) => ({ ...prev, [garden]: next }));
  }
  function save(old: Print) {
    remember((prev) => ({
      ...prev,
      [garden]: [...(prev[garden] ?? []).slice(-24), old],
    }));
  }
  function change(next: Print) {
    if (next === p) return;
    project(null);
    save(p);
    set(next);
  }
  function push(ds: number) {
    const next = advance(p, ds);
    change(next);
    if (motion && next.frames.length > p.frames.length) {
      seek(p.frames.length - 1);
      project({
        garden,
        from: p.frames.length - 1,
        to: next.frames.length - 1,
        clock: true,
        serial: ++seq.current,
      });
    }
  }
  function watch(k: Garden) {
    select(k);
    seek(0);
    project({
      garden: k,
      from: 0,
      to: jobs[k].frames.length - 1,
      clock: motion,
      serial: ++seq.current,
    });
    focus.current = 'watch-' + k;
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      put(boards());
      choose('sun');
      selectSide('left');
      store([]);
      show(false);
      select(null);
      inspect(false);
      project(null);
      seek(0);
      remember({});
      hand.current = null;
      holding(false);
      focus.current = 'title';
      return;
    }
    if (id === 'gallery' && phase === 'ready') {
      show(true);
      project(null);
      select(null);
      inspect(false);
      focus.current = 'title';
      return;
    }
    if (gallery) {
      if (id.startsWith('watch-')) watch(id.slice(6) as Garden);
      else if (id === 'zoom') {
        if (!selected) select(kept[0] ?? 'sun');
        inspect(true);
        focus.current = 'both';
      } else if (id === 'both') {
        inspect(false);
        focus.current = 'watch-' + (selected ?? kept[0]);
      } else if (id === 'step' && film && !done) {
        project({ ...film, clock: false });
        seek(Math.min(film.to, frame + Math.max(1, Math.ceil(film.to / 9))));
      }
      return;
    }
    if (phase !== 'work') return;
    if ((id === 'sun' || id === 'bell') && !kept.includes(id)) {
      project(null);
      choose(id);
      return;
    }
    if (id === 'keep' && hit >= 0 && !busy) {
      const order = [...kept, garden];
      store(order);
      project(null);
      if (order.length === 1) {
        const next = garden === 'sun' ? 'bell' : 'sun';
        choose(next);
        focus.current =
          reached(next, last(jobs[next])) >= 0 ? 'keep' : 'forward';
      } else focus.current = 'gallery';
      return;
    }
    if (id === 'left' || id === 'right') {
      selectSide(id);
      return;
    }
    if (id === 'flip') {
      change(refit(p, { left: rig.right, right: rig.left }, true));
      return;
    }
    if (id === 'ink') {
      change(
        refit(p, { ...rig, [side]: { ...rig[side], ink: nextInk(rig, side) } }),
      );
      return;
    }
    const options: Record<string, Radius> = {
      small: 14,
      medium: 17,
      large: 20,
    };
    const radius = options[id];
    if (radius) {
      change(refit(p, { ...rig, [side]: { ...rig[side], radius } }));
      return;
    }
    if (id === 'undo') {
      const stack = history[garden] ?? [],
        prev = stack.at(-1);
      if (prev) {
        project(null);
        set(prev);
        remember((v) => ({ ...v, [garden]: stack.slice(0, -1) }));
        if (stack.length === 1) focus.current = 'forward';
      }
      return;
    }
    if (id === 'forward') push(24);
    if (id === 'back') push(-24);
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || phase !== 'work') return;
    const id: Record<string, string> = {
      ArrowRight: 'forward',
      ArrowUp: 'forward',
      ' ': 'forward',
      Enter: 'forward',
      ArrowLeft: 'back',
      ArrowDown: 'back',
      Backspace: 'undo',
      f: 'flip',
    };
    const a = id[e.key];
    if (a) {
      e.preventDefault();
      act(a);
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const tg = e.target as Element,
      view = tg
        .closest('[data-roller-view]')
        ?.getAttribute('data-roller-view') as Garden | null;
    if (gallery ? !view : phase !== 'work' || !tg.closest('[data-roller-grip]'))
      return;
    const loc = fieldPoint(e);
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const snap = busy ? { ...p, frames: p.frames.slice(0, shown + 1) } : p;
    const q = last(snap),
      normal = -(loc.x - q.x) * Math.sin(q.h) + (loc.y - q.y) * Math.cos(q.h);
    if (!gallery) {
      project(null);
      if (snap !== p) set(snap);
      holding(true);
    }
    hand.current = {
      id: e.pointerId,
      start: loc,
      original: p,
      live: snap,
      base: q,
      prior: 0,
      moved: false,
      view,
      side: Math.abs(normal) > 19 ? (normal < 0 ? 'left' : 'right') : null,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = hand.current;
    if (!g || g.id !== e.pointerId || g.view) return;
    e.preventDefault();
    const loc = fieldPoint(e);
    g.moved ||= Math.hypot(loc.x - g.start.x, loc.y - g.start.y) > 3;
    // The same material point stays under the hand while the axle turns.
    const displacement = gripTravel(g.base, g.start, loc, g.prior),
      addition = displacement - g.prior;
    if (Math.abs(addition) < 0.00001) return;
    g.live = advance(g.live, addition);
    g.prior = displacement;
    set(g.live);
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = hand.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel && !g.view) move(e);
    hand.current = null;
    holding(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (g.view) {
      if (
        !cancel &&
        Math.hypot(fieldPoint(e).x - g.start.x, fieldPoint(e).y - g.start.y) <
          24
      )
        watch(g.view);
      return;
    }
    if (cancel) {
      set(g.original);
      return;
    }
    if (g.moved) {
      if (g.live !== g.original) save(g.original);
      return;
    }
    if (g.side) {
      selectSide(g.side);
      return;
    }
    push(24);
  }
  function btn(
    id: string,
    label: string,
    icon: string,
    disabled = false,
    pressed?: boolean,
  ) {
    const flower =
        id === 'sun' || id === 'bell'
          ? id
          : id.startsWith('watch-')
            ? (id.slice(6) as Garden)
            : null,
      picked = id === 'left' || id === 'right' ? rig[id] : null,
      size = id === 'small' ? 6 : id === 'medium' ? 9 : id === 'large' ? 12 : 0;
    return (
      <StoryButton
        key={id}
        data-roller-action={id}
        press={() => act(id)}
        disabled={disabled}
        aria-pressed={pressed}
        aria-label={label}
        title={label}
      >
        {flower ? (
          <svg aria-hidden="true" viewBox="-20 -20 40 40">
            <Flower garden={flower} />
          </svg>
        ) : picked || id === 'ink' ? (
          <svg aria-hidden="true" viewBox="-12 -12 24 24">
            <g
              transform="scale(2)"
              fill={palette[picked?.ink ?? rig[side].ink]}
            >
              <Motif ink={picked?.ink ?? rig[side].ink} />
            </g>
          </svg>
        ) : size ? (
          <svg aria-hidden="true" viewBox="-15 -15 30 30">
            <circle
              r={size}
              fill={palette[rig[side].ink]}
              stroke="#f4dbae"
              strokeWidth="1.5"
            />
            <circle r="2" fill="#e1bb75" />
          </svg>
        ) : (
          <i aria-hidden="true">{icon}</i>
        )}
        <span>{label}</span>
      </StoryButton>
    );
  }
  const viewFrame = (k: Garden) =>
    film?.garden === k
      ? Math.min(frame, jobs[k].frames.length - 1)
      : jobs[k].frames.length - 1;
  return (
    <section
      ref={ref}
      className="painted-rollers"
      data-roller-root=""
      data-roller-phase={phase}
      data-garden={garden}
      data-kept={kept.join(',')}
      data-busy={busy}
      data-note={note}
      data-hit={hit}
      data-side={side}
      data-watch={selected ?? ''}
      data-frame={frame}
    >
      <header>
        <h2 tabIndex={-1}>{gallery ? c.ending : c.title}</h2>
        <StoryButton
          data-roller-action="home"
          press={onHome}
          aria-label={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{c[note]}</p>
      <svg
        className="roller-field"
        data-roller-field=""
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
      >
        {gallery ? (
          <>
            <image
              href={night}
              width="600"
              height="400"
              data-roller-art="gallery"
            />
            {kept.map((k, i) => (
              <g key={k} data-roller-picture={k}>
                <svg
                  x={i === 0 ? 144 : 371}
                  y="128"
                  width="203"
                  height="147"
                  viewBox="118 22 467 359"
                  preserveAspectRatio="xMidYMid slice"
                >
                  <RollerArt garden={k} print={jobs[k]} index={viewFrame(k)} />
                </svg>
                <g transform={'translate(' + (i === 0 ? 246 : 472) + ' 292)'}>
                  <Swatches p={jobs[k]} />
                </g>
                <rect
                  data-roller-view={k}
                  x={i === 0 ? 142 : 369}
                  y="125"
                  width="209"
                  height="181"
                  fill="transparent"
                />
              </g>
            ))}
            {zoom && selected && (
              <g data-roller-zoom={selected}>
                <rect
                  x="17"
                  y="12"
                  width="566"
                  height="376"
                  rx="14"
                  fill="#ffedc5"
                  stroke="#725431"
                  strokeWidth="6"
                />
                <svg
                  x="22"
                  y="17"
                  width="556"
                  height="366"
                  viewBox="79 4 521 390"
                  preserveAspectRatio="xMidYMid meet"
                >
                  <RollerArt
                    garden={selected}
                    print={jobs[selected]}
                    index={viewFrame(selected)}
                  />
                </svg>
                <rect
                  data-roller-view={selected}
                  x="20"
                  y="14"
                  width="560"
                  height="370"
                  fill="transparent"
                />
              </g>
            )}
          </>
        ) : (
          <RollerArt
            garden={garden}
            print={p}
            index={shown}
            active={phase === 'work'}
            cue={phase === 'work' && !held && (first || p.edge)}
          />
        )}
      </svg>
      <div className="roller-tools">
        {gallery ? (
          <>
            <div>
              {kept.map((k) =>
                btn('watch-' + k, c[k], '', false, k === selected),
              )}
            </div>
            <div>
              {btn('step', c.step, '▷', !film || done)}
              {zoom ? btn('both', c.both, '▤') : btn('zoom', c.zoom, '⌕')}
              {btn('replay', c.replay, '↻')}
            </div>
          </>
        ) : phase === 'ready' ? (
          <div>{btn('gallery', c.gallery, '✦')}</div>
        ) : (
          <>
            <div>
              {gardens.map((k) =>
                btn(k, c[k], '', kept.includes(k), garden === k),
              )}
            </div>
            <div>
              {btn('left', c.left, '', false, side === 'left')}
              {btn('right', c.right, '', false, side === 'right')}
              {btn('flip', c.flip, '⇅')}
            </div>
            <div>
              {(['small', 'medium', 'large'] as const).map((id, i) =>
                btn(id, c[id], '', false, rig[side].radius === [14, 17, 20][i]),
              )}
              {btn('ink', c.ink, '')}
            </div>
            <div>
              {btn('forward', c.forward, '➤')}
              {btn('back', c.back, '◀')}
              {btn('undo', c.undo, '↶', !history[garden]?.length)}
              {btn('keep', c.keep, '✓', hit < 0 || busy)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
