import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { suctionCopy } from './copy';
import { Face, EnamelTile, RubberCup, AimArrow, SealLens } from './Enamel';
import {
  IDS,
  SIGNS,
  TRAVEL,
  BOARD,
  MARKS,
  LIFT,
  limit,
  fresh,
  handle,
  tab,
  tileAt,
  lift,
  move,
  peel,
  aim,
  target,
  ready,
  visibleTiles,
  surface,
  type Sign,
  type Table,
  type Point,
} from './seal';
import workArt from './work.webp';
import fairArt from './fair.webp';
import './signs.css';
type Note =
  'first' | 'aim' | 'carry' | 'leak' | 'weak' | 'placed' | 'need' | 'done';
type Gesture = {
  id: number;
  start: Point;
  original: Table;
  old: Note;
  kind: 'handle' | 'tab' | 'surface';
  mode: 'still' | 'press' | 'move' | 'peel' | 'finished';
  peak: number;
  live: Table;
  liftPoint: Point;
  liftCup: Point;
  opening: number;
  result: Note;
  surface: boolean;
};
const empty = (): Record<Sign, Table> => ({ ferry: fresh(), orchard: fresh() });
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const printRect = {
  x: BOARD.left,
  y: BOARD.top,
  w: BOARD.right - BOARD.left,
  h: BOARD.bottom - BOARD.top,
};
const tours: Record<Sign, string> = { ferry: '⛴', orchard: '🍎' };
function Action({
  id,
  label,
  icon,
  press,
  disabled = false,
  selected,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  press: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <StoryButton
      data-suction-action={id}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      disabled={disabled}
      press={press}
    >
      <span aria-hidden="true">{icon}</span>
      <b>{label}</b>
    </StoryButton>
  );
}
function FieldBoard({ s, details = true }: { s: Sign; details?: boolean }) {
  return (
    <g>
      <rect
        x={BOARD.left - 6}
        y={BOARD.top - 6}
        width={printRect.w + 12}
        height={printRect.h + 12}
        rx="8"
        fill="#835b39"
        stroke="#573d32"
        strokeWidth="3"
      />
      <rect
        data-suction-board={s}
        x={BOARD.left}
        y={BOARD.top}
        width={printRect.w}
        height={printRect.h}
        rx="3"
        fill={s === 'ferry' ? '#9ccdd3' : '#d7c292'}
        stroke="#ead6a4"
        strokeWidth="3"
      />
      {details && (
        <g
          opacity=".47"
          fill="none"
          stroke={s === 'ferry' ? '#37747d' : '#796e45'}
          strokeWidth="2"
        >
          <path d="M276 235Q300 220 324 235T372 235T420 235T468 235T516 235T548 235" />
          <path d="M275 66H547" strokeDasharray="3 8" />
        </g>
      )}
    </g>
  );
}
function spotOf(e: PointerEvent<SVGSVGElement>): Point {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
}
export function SuctionSigns({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = suctionCopy(locale),
    [tables, setTables] = useState(empty),
    [s, sign] = useState<Sign>('ferry'),
    [kept, keep] = useState<Sign[]>([]),
    [fair, show] = useState(false),
    [zoom, inspect] = useState<Sign | null>(null),
    [note, say] = useState<Note>('first'),
    [depth, press] = useState(0),
    [holding, setHolding] = useState(false),
    [opening, vent] = useState(0),
    [scale, resize] = useState(1);
  const [history, saveHistory] = useState<Record<Sign, Table[]>>({
    ferry: [],
    orchard: [],
  });
  const ref = useRef<HTMLElement>(null),
    field = useRef<SVGSVGElement>(null),
    grip = useRef<Gesture | null>(null),
    focus = useRef('title');
  const t = tables[s],
    isReady = kept.length === 2,
    phase = fair ? 'fair' : isReady ? 'ready' : t.load ? 'carry' : 'aim';
  const write = (a: Table) => setTables((prev) => ({ ...prev, [s]: a }));
  const record = (a: Table) =>
    saveHistory((prev) => ({ ...prev, [s]: [...prev[s].slice(-39), a] }));
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const measure = () => {
      const v = el.getScreenCTM()?.a;
      if (v) resize(v);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!focus.current) return;
    const a = focus.current;
    focus.current = '';
    ref.current
      ?.querySelector<HTMLElement>(
        a === 'title' ? 'h2' : `button[data-suction-action="${a}"]`,
      )
      ?.focus({ preventScroll: true });
  });
  function chooseSign(v: Sign) {
    if (!kept.includes(v)) {
      sign(v);
      say(tables[v].load ? 'carry' : 'aim');
      focus.current = tables[v].load ? 'target' : 'pickup';
    }
  }
  function pickup(amount = TRAVEL) {
    if (t.load || isReady || fair) return;
    const r = lift(t, amount);
    if (r.table !== t) {
      record(t);
      write(r.table);
      focus.current = 'target';
    } else focus.current = 'pickup';
    say(r.result);
  }
  function leaveTile() {
    if (!t.load) return;
    const v = peel(t);
    record(t);
    write(v);
    say(ready(v) ? 'done' : 'placed');
    const next = IDS.find(
      (id) => !visibleTiles(v).some((tile) => tile.id === id),
    );
    focus.current = ready(v) ? 'keep' : next ? 'tile-' + next : 'pickup';
  }
  function nudge(x: number, y: number) {
    const v = move(t, { x: t.cup.x + x, y: t.cup.y + y });
    if (t.load) record(t);
    write(v);
    say(v.load ? 'carry' : 'aim');
  }
  function undo() {
    const h = history[s],
      v = h[h.length - 1];
    if (!v) return;
    write(v);
    saveHistory((prev) => ({ ...prev, [s]: h.slice(0, -1) }));
    say(v.load ? 'carry' : 'aim');
    focus.current = v.load ? 'target' : 'pickup';
  }
  function accept() {
    if (!ready(t)) {
      say('need');
      return;
    }
    const a = [...kept, s];
    keep(a);
    if (a.length === 1) {
      const next = s === 'ferry' ? 'orchard' : 'ferry';
      sign(next);
      say(
        tables[next].load
          ? 'carry'
          : ready(tables[next])
            ? 'done'
            : history[next].length
              ? 'aim'
              : 'first',
      );
      focus.current = tables[next].load
        ? 'target'
        : ready(tables[next])
          ? 'keep'
          : 'pickup';
    } else focus.current = 'show';
  }
  function replay() {
    setTables(empty());
    saveHistory({ ferry: [], orchard: [] });
    sign('ferry');
    keep([]);
    show(false);
    inspect(null);
    say('first');
    focus.current = 'title';
  }
  function touchStart(e: PointerEvent<SVGSVGElement>) {
    if (grip.current || fair || isReady || e.button !== 0) return;
    const p = spotOf(e),
      h = handle(t),
      b = tab(t),
      g = (e.target as Element).closest('[data-suction-grip]'),
      onBoard =
        p.x >= BOARD.left &&
        p.x <= BOARD.right &&
        p.y >= BOARD.top &&
        p.y <= BOARD.bottom;
    const i = tileAt(t, p);
    let kind: Gesture['kind'] = 'surface';
    if (g) {
      kind = t.load && dist(p, b) < dist(p, h) ? 'tab' : 'handle';
    } else if (i < 0 && !onBoard) return;
    grip.current = {
      id: e.pointerId,
      start: p,
      original: t,
      old: note,
      kind,
      mode: 'still',
      peak: 0,
      live: t,
      liftPoint: p,
      liftCup: t.cup,
      opening: 0,
      result: note,
      surface: onBoard || i >= 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHolding(true);
    e.preventDefault();
  }
  function motion(g: Gesture, p: Point) {
    const dx = p.x - g.start.x,
      dy = p.y - g.start.y;
    if (g.mode === 'finished' || g.kind === 'surface') return;
    if (g.mode === 'still' && Math.hypot(dx, dy) > 2) {
      g.mode =
        g.kind === 'tab'
          ? 'peel'
          : !g.original.load && dy > Math.abs(dx) * 1.13
            ? 'press'
            : 'move';
    }
    if (g.mode === 'press') {
      g.peak = Math.max(g.peak, dy);
      press(limit(g.peak, 0, TRAVEL));
      if (g.peak - dy >= 6) {
        const r = lift(g.original, g.peak);
        g.live = r.table;
        g.result = r.result;
        say(r.result);
        press(0);
        write(r.table);
        if (r.table.load) {
          const from = handle(g.original),
            to = handle(r.table);
          g.mode = 'move';
          g.liftPoint = {
            x: g.start.x + to.x - from.x,
            y: g.start.y + to.y - from.y,
          };
          g.liftCup = g.original.cup;
        } else g.mode = 'finished';
      }
    }
    if (g.mode === 'move') {
      g.live = move(g.live, {
        x: g.liftCup.x + p.x - g.liftPoint.x,
        y: g.liftCup.y + p.y - g.liftPoint.y,
      });
      g.result = g.live.load ? 'carry' : 'aim';
      write(g.live);
    }
    if (g.mode === 'peel') {
      g.opening = limit(Math.max(dx, -dy) / 18, 0, 1);
      vent(g.opening);
    }
  }
  function touchEnd(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = spotOf(e);
    if (!cancel) motion(g, p);
    grip.current = null;
    setHolding(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    press(0);
    vent(0);
    if (cancel) {
      write(g.original);
      say(g.old);
      return;
    }
    if (g.kind === 'surface') {
      if (dist(p, g.start) > 10 || !g.surface) return;
      const dest = g.original.load
        ? {
            x: p.x - g.original.load.offset.x,
            y: p.y - g.original.load.offset.y,
          }
        : p;
      const v = move(g.original, dest);
      if (g.original.load) record(g.original);
      write(v);
      say(v.load ? 'carry' : 'aim');
      return;
    }
    if (g.kind === 'tab') {
      if (g.mode === 'still' || g.opening > 0.73) {
        const v = peel(g.original);
        record(g.original);
        write(v);
        say(ready(v) ? 'done' : 'placed');
      }
      return;
    }
    if (g.mode === 'press' || (g.mode === 'still' && !g.original.load)) {
      const r = lift(g.original, g.mode === 'still' ? TRAVEL : g.peak);
      if (r.table !== g.original) record(g.original);
      write(r.table);
      say(r.result);
      return;
    }
    if (g.live !== g.original) record(g.original);
    say(g.result);
  }
  function toggle(view: Sign) {
    inspect(zoom === view ? null : view);
    focus.current = zoom === view ? view : 'both';
  }
  const zoomMount = (id: Sign) => {
    const a = visibleTiles(tables[id]);
    const x = zoom ? 300 : id === 'ferry' ? 172.5 : 420,
      y = zoom ? 201 : id === 'ferry' ? 216.5 : 215,
      f = zoom ? 1.8 : id === 'ferry' ? 0.5 : 0.52;
    return (
      <g
        key={id}
        data-suction-sign={id}
        data-count={a.length}
        transform={`translate(${x} ${y}) scale(${f}) translate(-411.5 -150.5)`}
      >
        {zoom && <FieldBoard s={id} />}{' '}
        {a.map((tile) => (
          <EnamelTile
            tile={tile}
            key={tile.id}
            layer={tables[id].tiles.indexOf(tile)}
          />
        ))}
        <rect
          x={BOARD.left}
          y={BOARD.top}
          width={printRect.w}
          height={printRect.h}
          data-suction-view={id}
          fill="transparent"
          onClick={() => toggle(id)}
          style={{ cursor: 'zoom-in' }}
        />
      </g>
    );
  };
  const knob = handle(t, depth),
    near = surface(t).tile,
    marks = visibleTiles(t);
  const prompt = fair ? c.fair : isReady ? c.ready : c[note];
  return (
    <section
      className="suction-signs"
      ref={ref}
      data-suction-root=""
      data-phase={phase}
      data-sign={s}
      data-suction-result={note}
      data-depth={depth}
      data-opening={opening}
      data-held={holding}
    >
      <header>
        <h2 tabIndex={-1}>{c.title}</h2>
        <StoryButton
          data-suction-action="home"
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{prompt}</p>
      <svg
        ref={field}
        className="suction-field"
        viewBox="0 0 600 400"
        aria-label={c.field}
        role="group"
        tabIndex={fair || isReady ? -1 : 0}
        onKeyDown={(e) => {
          if (fair || isReady || holding) return;
          if (e.key === 'ArrowLeft') nudge(-12, 0);
          else if (e.key === 'ArrowRight') nudge(12, 0);
          else if (e.key === 'ArrowUp') nudge(0, -12);
          else if (e.key === 'ArrowDown') nudge(0, 12);
          else if (e.key === 'Enter' || e.key === ' ') {
            if (!e.repeat) {
              if (t.load) leaveTile();
              else pickup();
            }
          } else return;
          e.preventDefault();
        }}
        data-suction-field=""
        onPointerDown={touchStart}
        onPointerMove={(e) => {
          const g = grip.current;
          if (g && g.id === e.pointerId) motion(g, spotOf(e));
        }}
        onPointerUp={(e) => touchEnd(e)}
        onPointerCancel={(e) => touchEnd(e, true)}
        onLostPointerCapture={(e) => {
          if (grip.current?.id === e.pointerId) touchEnd(e, true);
        }}
      >
        <image
          href={fair ? fairArt : workArt}
          width="600"
          height="400"
          data-suction-art=""
          preserveAspectRatio="xMidYMid slice"
          pointerEvents="none"
        />
        {fair ? (
          <>
            {zoom && (
              <rect width="600" height="400" fill="#273c38" opacity=".8" />
            )}
            {(zoom ? [zoom] : SIGNS).map(zoomMount)}
          </>
        ) : (
          <>
            <FieldBoard s={s} />
            {(holding || note !== 'first') && (
              <SealLens
                table={t}
                depth={depth}
                opening={opening}
                leaking={note === 'leak'}
              />
            )}
            {MARKS.slice(0, 2).map((mark, i) => (
              <rect
                key={i}
                x={mark.x - 46}
                y={mark.y - 46}
                width="92"
                height="92"
                rx="3"
                fill="none"
                stroke="#476b66"
                strokeWidth="2"
                opacity=".55"
                strokeDasharray="6 6"
              />
            ))}
            {t.load && (
              <rect
                data-suction-shadow=""
                x={t.cup.x + t.load.offset.x - 43}
                y={t.cup.y + t.load.offset.y - 42}
                width="90"
                height="90"
                fill="#342b29"
                opacity={0.35 * (1 - opening)}
              />
            )}
            {t.tiles.map((tile, i) => (
              <EnamelTile
                key={tile.id}
                tile={tile}
                layer={i}
                above={tile.id === t.load?.id ? LIFT * (1 - opening) : 0}
              />
            ))}
            <RubberCup
              table={t}
              depth={depth}
              opening={opening}
              displayScale={scale}
            />
            {!isReady &&
              !depth &&
              !opening &&
              !holding &&
              (note === 'first' ? (
                <AimArrow
                  a={{ x: knob.x, y: knob.y }}
                  b={{ x: knob.x, y: knob.y + 22 }}
                />
              ) : note === 'leak' && near ? (
                <AimArrow
                  a={{ x: t.cup.x + 12, y: t.cup.y - 26 }}
                  b={{ x: near.x - 13, y: near.y }}
                />
              ) : note === 'weak' ? (
                <AimArrow
                  a={{ x: knob.x, y: knob.y - 27 }}
                  b={{ x: knob.x, y: knob.y + 15 }}
                />
              ) : t.load &&
                marks.length === 0 &&
                !visibleTiles(peel(t)).some((p) => p.id === t.load?.id) ? (
                <AimArrow
                  a={{ x: knob.x + 13, y: knob.y - 7 }}
                  b={{ x: knob.x + 38, y: knob.y - 28 }}
                />
              ) : t.load &&
                visibleTiles(peel(t)).some((tile) => tile.id === t.load?.id) ? (
                <AimArrow
                  a={tab(t)}
                  b={{ x: tab(t).x + 24, y: tab(t).y - 13 }}
                />
              ) : null)}
          </>
        )}
      </svg>
      <div className="suction-tools" inert={holding}>
        {fair ? (
          <>
            <div>
              {zoom ? (
                <Action
                  id="both"
                  label={c.both}
                  icon="↔"
                  press={() => toggle(zoom)}
                />
              ) : (
                SIGNS.map((id) => (
                  <Action
                    key={id}
                    id={id}
                    label={c[id]}
                    icon={tours[id]}
                    press={() => toggle(id)}
                  />
                ))
              )}
            </div>
            <div>
              <Action id="again" label={c.again} icon="↶" press={replay} />
            </div>
          </>
        ) : isReady ? (
          <div>
            <Action
              id="show"
              label={c.show}
              icon="☀"
              press={() => {
                show(true);
                focus.current = 'title';
              }}
            />
          </div>
        ) : (
          <>
            <div>
              {SIGNS.map((id) => (
                <Action
                  key={id}
                  id={id}
                  label={c[id]}
                  icon={tours[id]}
                  press={() => chooseSign(id)}
                  disabled={kept.includes(id)}
                  selected={s === id}
                />
              ))}
            </div>
            <div className="suction-palette" role="group" aria-label={c.select}>
              {IDS.map((id) => (
                <StoryButton
                  key={id}
                  data-suction-action={`tile-${id}`}
                  aria-label={`${c.tile} ${c[id]}`}
                  title={c[id]}
                  disabled={!!t.load}
                  press={() => {
                    write(aim(t, id));
                    say('aim');
                  }}
                >
                  <svg viewBox="0 0 90 90" aria-hidden="true">
                    <Face id={id} x={0} y={0} />
                  </svg>
                  <b>{c[id]}</b>
                </StoryButton>
              ))}
            </div>
            <div className="suction-nav">
              {(
                [
                  ['left', '←', -12, 0],
                  ['up', '↑', 0, -12],
                  ['down', '↓', 0, 12],
                  ['right', '→', 12, 0],
                ] as const
              ).map(([id, ic, x, y]) => (
                <Action
                  key={id}
                  id={id}
                  label={c[id]}
                  icon={ic}
                  press={() => nudge(x, y)}
                />
              ))}
              <Action
                id="light"
                label={c.half}
                icon="🪶"
                press={() => pickup(4)}
                disabled={!!t.load}
              />
            </div>
            <div>
              {t.load ? (
                <>
                  <Action
                    id="target"
                    label={c.target}
                    icon="▣"
                    press={() => {
                      record(t);
                      write(target(t));
                      say('carry');
                    }}
                  />
                  <Action id="peel" label={c.peel} icon="⤴" press={leaveTile} />
                </>
              ) : (
                <>
                  <Action
                    id="pickup"
                    label={c.pickup}
                    icon="↓"
                    press={() => pickup()}
                  />
                  <Action id="keep" label={c.keep} icon="✓" press={accept} />
                </>
              )}
              <Action
                id="undo"
                label={c.undo}
                icon="↶"
                press={undo}
                disabled={!history[s].length}
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
