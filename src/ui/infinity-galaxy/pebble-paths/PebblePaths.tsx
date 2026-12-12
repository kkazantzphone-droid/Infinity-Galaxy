import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { pebblePathCopy } from './copy';
import { PebbleArt, Pebble, Bloom } from './PebbleArt';
import {
  CAP,
  GAP,
  cell,
  carry,
  dig,
  fresh,
  load,
  origin,
  pour,
  surface,
  testWalk,
  type Bed,
  type Land,
  type Point,
  type Walk,
} from './scree';
import goatArt from './goats.webp';
import fairArt from './fair.webp';
import './pebble-paths.css';
const beds: Bed[] = ['bell', 'star'],
  newLands = (): Record<Bed, Land> => ({
    bell: fresh('bell'),
    star: fresh('star'),
  });
type Hint =
  | 'first'
  | 'work'
  | 'cut'
  | 'empty'
  | 'blocked'
  | 'arrived'
  | 'ready'
  | 'show'
  | 'walking';
type Film = {
  kind: 'drop' | 'dig' | 'walk' | 'encore';
  end: number;
  clock: boolean;
  from?: Point | undefined;
};
type Grip = {
  id: number;
  kind: 'carry' | 'tip' | 'ground' | 'view';
  start: Point;
  original: Land;
  live: Land;
  quantity: number;
  dropped: number;
  view: Bed | null;
  moved: boolean;
  oldWalk: Walk | undefined;
  oldHint: Hint;
};
const fieldPoint = (e: PointerEvent<SVGSVGElement>): Point => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
};
export function PebblePaths({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = pebblePathCopy(locale),
    motion = useStoryMotion(),
    [lands, put] = useState(newLands),
    [bed, choose] = useState<Bed>('bell'),
    [hist, remember] = useState<Partial<Record<Bed, Land[]>>>({}),
    [walks, setWalks] = useState<Partial<Record<Bed, Walk>>>({}),
    [notes, say] = useState<Partial<Record<Bed, Hint>>>({}),
    [kept, store] = useState<Bed[]>([]),
    [fair, open] = useState(false),
    [selected, select] = useState<Bed | null>(null),
    [zoom, inspect] = useState(false),
    [film, project] = useState<Film | null>(null),
    [frame, seek] = useState(0),
    [tilt, tip] = useState(0),
    [held, holding] = useState(false);
  const host = useRef<HTMLElement>(null),
    hand = useRef<Grip | null>(null),
    focus = useRef('title');
  const land = lands[bed],
    walk = walks[bed],
    hasGravel = land.columns.some((c) => c.length > 0),
    filmEnd = film?.end ?? 0,
    done = !film || frame >= filmEnd,
    walking = film?.kind === 'walk' && !done,
    shift = motion && (film?.kind === 'drop' || film?.kind === 'dig') && !done,
    phase = fair
      ? 'fair'
      : kept.length === 2
        ? 'ready'
        : walking
          ? 'walk'
          : 'work',
    note: Hint = fair
      ? 'show'
      : phase === 'ready'
        ? 'ready'
        : walking
          ? 'walking'
          : (notes[bed] ?? 'first');
  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    focus.current = '';
    host.current
      ?.querySelector<HTMLElement>(
        id === 'title' ? 'h2' : '[data-pebble-action="' + id + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    if (done && film?.kind === 'walk') {
      const a = host.current?.querySelector<HTMLElement>(
        '[data-pebble-action="' +
          (walk?.success ? 'keep' : hasGravel ? 'dig' : 'pour') +
          '"]',
      );
      a?.focus({ preventScroll: true });
    } else if (
      done &&
      fair &&
      document.activeElement?.getAttribute('data-pebble-action') === 'step'
    )
      host.current
        ?.querySelector<HTMLElement>(
          '[data-pebble-action="watch-' + selected + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [done, film?.kind, walk?.success, fair, selected, hasGravel]);
  useEffect(() => {
    if (!film || !film.clock || !motion) return;
    let raf = 0;
    const at = performance.now(),
      duration =
        film.kind === 'drop' || film.kind === 'dig'
          ? 500
          : Math.max(1250, Math.min(3600, film.end * 24));
    const tick = (time: number) => {
      const a = Math.max(0, Math.min(1, (time - at) / duration));
      seek(Math.round(a * film.end));
      if (a < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [film, motion]);
  function set(s: Land) {
    put((v) => ({ ...v, [bed]: s }));
  }
  function message(m: Hint) {
    say((v) => ({ ...v, [bed]: m }));
  }
  function save(s: Land) {
    remember((v) => ({ ...v, [bed]: [...(v[bed] ?? []).slice(-23), s] }));
  }
  function clearWalk() {
    setWalks((v) => ({ ...v, [bed]: undefined }));
  }
  function animate(kind: Film['kind'], end: number, from?: Point) {
    seek(motion || kind === 'walk' || kind === 'encore' ? 0 : end);
    project({ kind, end, clock: motion, from });
  }
  function edit(next: Land, note: Hint, kind?: 'drop' | 'dig') {
    if (next === land) {
      message(note);
      return;
    }
    save(land);
    set(next);
    clearWalk();
    message(note);
    if (kind) animate(kind, 24);
    else project(null);
  }
  function pick(x: number) {
    const next = dig(bed, land, cell(x));
    edit(
      next,
      next === land ? 'empty' : 'cut',
      next === land ? undefined : 'dig',
    );
  }
  function pourAll() {
    const base = land.cup.length ? land : load(land, land.material);
    if (!base.cup.length) {
      message('empty');
      return;
    }
    edit(pour(bed, base, CAP), 'work', 'drop');
  }
  function watch(k: Bed) {
    const w = walks[k];
    if (!w) return;
    select(k);
    animate('encore', w.positions.length - 1);
    focus.current = 'watch-' + k;
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      put(newLands());
      choose('bell');
      remember({});
      setWalks({});
      say({});
      store([]);
      open(false);
      select(null);
      inspect(false);
      project(null);
      seek(0);
      tip(0);
      holding(false);
      hand.current = null;
      focus.current = 'title';
      return;
    }
    if (id === 'fair' && phase === 'ready') {
      open(true);
      select(null);
      inspect(false);
      project(null);
      focus.current = 'title';
      return;
    }
    if (id === 'step' && film && !done) {
      project({ ...film, clock: false });
      seek(Math.min(film.end, frame + Math.max(1, Math.ceil(film.end / 8))));
      return;
    }
    if (fair) {
      if (id.startsWith('watch-')) watch(id.slice(6) as Bed);
      else if (id === 'zoom') {
        if (!selected) select(kept[0] ?? 'bell');
        inspect(true);
        focus.current = 'both';
      } else if (id === 'both') {
        inspect(false);
        focus.current = 'watch-' + (selected ?? kept[0]);
      }
      return;
    }
    if (phase === 'ready') return;
    if ((id === 'bell' || id === 'star') && !kept.includes(id)) {
      project(null);
      choose(id);
      return;
    }
    if (walking) return;
    if (id === 'walk') {
      const w = testWalk(bed, land);
      setWalks((v) => ({ ...v, [bed]: w }));
      message(w.success ? 'arrived' : 'blocked');
      animate('walk', w.positions.length - 1);
      focus.current = 'step';
      return;
    }
    if (id === 'keep' && walk?.success) {
      const order = [...kept, bed];
      store(order);
      project(null);
      if (order.length === 1) {
        const other = bed === 'bell' ? 'star' : 'bell';
        choose(other);
        focus.current = walks[other]?.success ? 'keep' : 'pour';
      } else focus.current = 'fair';
      return;
    }
    if (id === 'left' || id === 'right') {
      edit(
        carry(land, land.x + (id === 'left' ? -1 : 1) * GAP),
        land.cup.length && note === 'cut' ? 'cut' : 'work',
      );
      return;
    }
    if (id === 'amber' || id === 'slate') {
      edit(load(land, id), 'work');
      return;
    }
    if (id === 'pour') {
      pourAll();
      return;
    }
    if (id === 'dig') {
      pick(land.x);
      return;
    }
    if (id === 'undo') {
      const stack = hist[bed] ?? [],
        prev = stack.at(-1);
      if (prev) {
        set(prev);
        clearWalk();
        remember((v) => ({ ...v, [bed]: stack.slice(0, -1) }));
        message('work');
        project(null);
        if (stack.length === 1) focus.current = 'pour';
      }
      return;
    }
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || fair) return;
    const keys: Record<string, string> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'dig',
      ArrowDown: 'pour',
      ' ': 'walk',
      Enter: 'walk',
      Backspace: 'undo',
    };
    const a = walking ? 'step' : keys[e.key];
    if (a && keys[e.key]) {
      e.preventDefault();
      act(a);
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const target = e.target as Element,
      view = target
        .closest('[data-pebble-view]')
        ?.getAttribute('data-pebble-view') as Bed | null,
      hit = target
        .closest('[data-pebble-grip]')
        ?.getAttribute('data-pebble-grip');
    const kind =
      fair && view
        ? 'view'
        : phase !== 'work'
          ? null
          : hit === 'tip' || hit === 'carry'
            ? hit
            : target.closest('[data-pebble-ground],[data-pebble-grain]')
              ? 'ground'
              : null;
    if (!kind) return;
    const start = fieldPoint(e);
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const live =
      kind === 'tip' && !land.cup.length ? load(land, land.material) : land;
    if (kind !== 'view') {
      project(null);
      holding(true);
      if (live !== land) set(live);
    }
    hand.current = {
      id: e.pointerId,
      kind,
      start,
      original: land,
      live,
      quantity: live.cup.length,
      dropped: 0,
      view,
      moved: false,
      oldWalk: walk,
      oldHint: notes[bed] ?? 'first',
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = hand.current;
    if (!g || g.id !== e.pointerId || g.kind === 'view' || g.kind === 'ground')
      return;
    e.preventDefault();
    const p = fieldPoint(e),
      dx = p.x - g.start.x,
      dy = p.y - g.start.y;
    g.moved ||= Math.hypot(dx, dy) > 2;
    if (g.kind === 'carry') {
      const x = g.original.x + dx;
      g.live = carry(
        g.original,
        x,
        Math.min(surface(bed, g.original.columns, x), g.original.y + dy),
      );
      set(g.live);
      return;
    }
    const pivot = g.original,
      a = Math.atan2(g.start.y - pivot.y, g.start.x - pivot.x),
      b = Math.atan2(p.y - pivot.y, p.x - pivot.x),
      deg = Math.max(
        0,
        Math.min(
          72,
          (Math.atan2(Math.sin(b - a), Math.cos(b - a)) * 180) / Math.PI,
        ),
      );
    tip(deg);
    const amount = Math.floor(
      Math.min(1, Math.max(0, (deg - 12) / 52)) * g.quantity + 0.00001,
    );
    if (amount > g.dropped) {
      g.live = pour(bed, g.live, amount - g.dropped);
      g.dropped = amount;
      set(g.live);
      clearWalk();
      message('work');
      animate('drop', 24);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = hand.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    hand.current = null;
    holding(false);
    tip(0);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (g.kind === 'view') {
      if (
        !cancel &&
        g.view &&
        Math.hypot(fieldPoint(e).x - g.start.x, fieldPoint(e).y - g.start.y) <
          24
      )
        watch(g.view);
      return;
    }
    if (cancel) {
      set(g.original);
      project(null);
      setWalks((v) => ({ ...v, [bed]: g.oldWalk }));
      message(g.oldHint);
      return;
    }
    if (g.kind === 'ground') {
      if (
        Math.hypot(fieldPoint(e).x - g.start.x, fieldPoint(e).y - g.start.y) <
        25
      )
        pick(fieldPoint(e).x);
      return;
    }
    if (g.kind === 'carry') {
      if (g.moved) {
        const i = cell(g.live.x),
          ground = surface(bed, g.original.columns, g.live.x);
        if (g.live.y >= ground - 1 && g.original.y < ground - 4) {
          const at = carry(g.original, g.live.x, Math.min(177, g.original.y));
          const cut = dig(bed, at, i);
          if (cut !== at) {
            save(g.original);
            set(cut);
            clearWalk();
            message('cut');
            animate('dig', 24, { x: g.live.x, y: g.live.y });
            return;
          }
          set(g.original);
          message('empty');
          return;
        }
        save(g.original);
        clearWalk();
        message(g.oldHint === 'cut' ? 'cut' : 'work');
      }
      return;
    }
    if (!g.moved) {
      const next = pour(bed, g.live, CAP);
      save(g.original);
      set(next);
      clearWalk();
      message('work');
      animate('drop', 24);
      return;
    }
    if (g.dropped > 0) {
      save(g.original);
      return;
    }
    set(g.original);
  }
  function btn(
    id: string,
    label: string,
    icon: string,
    disabled = false,
    pressed?: boolean,
  ) {
    const flower =
        id === 'bell' || id === 'star'
          ? id
          : id.startsWith('watch-')
            ? (id.slice(6) as Bed)
            : null,
      material = id === 'amber' || id === 'slate' ? id : null;
    return (
      <StoryButton
        key={id}
        data-pebble-action={id}
        press={() => act(id)}
        disabled={disabled}
        aria-pressed={pressed}
        aria-label={label}
        title={label}
      >
        {flower ? (
          <svg aria-hidden="true" viewBox="-20 -20 40 40">
            <Bloom bed={flower} />
          </svg>
        ) : material ? (
          <svg aria-hidden="true" viewBox="-8 -7 16 14">
            <g transform="scale(1.48)">
              <Pebble
                g={{ kind: material, id: material === 'amber' ? 1 : 1001 }}
              />
            </g>
          </svg>
        ) : id === 'walk' ? (
          <svg
            aria-hidden="true"
            viewBox={bed === 'bell' ? '10 8 300 292' : '330 8 300 292'}
          >
            <image href={goatArt} width="640" height="320" />
          </svg>
        ) : (
          <i aria-hidden="true">{icon}</i>
        )}
        {id !== 'left' && id !== 'right' && <span>{label}</span>}
      </StoryButton>
    );
  }
  function pos(k: Bed) {
    const w = walks[k];
    if (!w) return origin(k);
    return selected === k && film?.kind === 'encore'
      ? (w.positions[Math.min(frame, w.positions.length - 1)] ?? w.peak)
      : (w.positions.at(-1) ?? w.peak);
  }
  const workPos = walk
    ? ((film?.kind === 'walk'
        ? walk.positions[Math.min(frame, walk.positions.length - 1)]
        : walk.positions.at(-1)) ?? origin(bed))
    : origin(bed);
  const ft = shift ? frame / Math.max(1, filmEnd) : 1;
  return (
    <section
      ref={host}
      className="pebble-paths"
      data-pebble-root=""
      data-phase={phase}
      data-pebble-phase={phase}
      data-bed={bed}
      data-note={note}
      data-kept={kept.join(',')}
      data-busy={shift}
      data-frame={frame}
      data-success={walk?.success ?? false}
      data-watch={selected ?? ''}
    >
      <header>
        <h2 tabIndex={-1}>{fair ? c.ending : c.title}</h2>
        <StoryButton
          data-pebble-action="home"
          press={onHome}
          aria-label={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{note === 'blocked' && !hasGravel ? c.bare : c[note]}</p>
      <svg
        className="pebble-field"
        data-pebble-field=""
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
        {fair ? (
          <>
            <image
              data-pebble-art="fair"
              href={fairArt}
              width="600"
              height="400"
            />
            {kept.map((k, i) => (
              <g key={k} data-pebble-picture={k}>
                <svg
                  x={i === 0 ? 132 : 317}
                  y="121"
                  width={i === 0 ? 156 : 225}
                  height="135"
                  viewBox="116 123 458 239"
                  preserveAspectRatio="xMidYMax meet"
                >
                  <PebbleArt
                    bed={k}
                    land={lands[k]}
                    position={pos(k)}
                    rest={selected !== k || done}
                  />
                </svg>
                <rect
                  data-pebble-view={k}
                  x={i === 0 ? 131 : 316}
                  y="120"
                  width={i === 0 ? 157 : 226}
                  height="137"
                  fill="transparent"
                />
              </g>
            ))}
            {zoom && selected && (
              <g data-pebble-zoom={selected}>
                <rect
                  x="17"
                  y="15"
                  width="566"
                  height="370"
                  rx="14"
                  fill="#efe9d4"
                  stroke="#ad8053"
                  strokeWidth="5"
                />
                <svg
                  x="23"
                  y="21"
                  width="554"
                  height="358"
                  viewBox="116 70 455 290"
                  preserveAspectRatio="xMidYMax meet"
                >
                  <PebbleArt
                    bed={selected}
                    land={lands[selected]}
                    position={pos(selected)}
                    rest={done}
                  />
                </svg>
                <rect
                  data-pebble-view={selected}
                  x="20"
                  y="18"
                  width="560"
                  height="364"
                  fill="transparent"
                />
              </g>
            )}
          </>
        ) : (
          <PebbleArt
            bed={bed}
            land={land}
            work={phase === 'work'}
            cue={!held && note === 'first'}
            position={workPos}
            rest={!walking}
            angle={
              held
                ? tilt
                : shift && film?.kind === 'drop' && motion
                  ? 55 * Math.sin(ft * Math.PI)
                  : 0
            }
            t={ft}
            excavation={
              shift && film?.kind === 'dig'
                ? (film.from ?? hist[bed]?.at(-1))
                : undefined
            }
            stop={note === 'blocked' ? walk?.peak : undefined}
          />
        )}
      </svg>
      <div className="pebble-tools">
        {fair ? (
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
          <div>{btn('fair', c.fair, '✦')}</div>
        ) : walking ? (
          <div>{btn('step', c.step, '▷')}</div>
        ) : (
          <>
            <div>
              {beds.map((k) => btn(k, c[k], '', kept.includes(k), bed === k))}
            </div>
            <div>
              {btn('amber', c.amber, '', false, land.material === 'amber')}
              {btn('slate', c.slate, '', false, land.material === 'slate')}
            </div>
            <div>
              {btn('left', c.left, '←')}
              {btn('dig', c.dig, '⌣')}
              {btn('pour', c.pour, '◒')}
              {btn('right', c.right, '→')}
            </div>
            <div>
              {btn('walk', c.walk, '♧')}
              {btn('undo', c.undo, '↶', !hist[bed]?.length)}
              {btn('keep', c.keep, '✓', !walk?.success)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
