import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { butterCopy } from './copy';
import {
  Arrow,
  Basin,
  Die,
  Glob,
  Jug,
  Library,
  Paddle,
  Pat,
  PatPrint,
} from './ButterArt';
import {
  CY,
  beginStroke,
  clamp,
  dist,
  drain,
  fresh,
  gold,
  minGap,
  pointString,
  quantity,
  ready,
  shape,
  squeeze,
  stamp,
  sweep,
  type Batch,
  type Dish,
  type P,
} from './cream';
import workshop from './workshop.webp';
import picnicArt from './picnic.webp';
import './butter.css';

type Note =
  | 'start'
  | 'more'
  | 'butter'
  | 'pat'
  | 'loose'
  | 'die'
  | 'miss'
  | 'made'
  | 'ready'
  | 'picnic';
type Grip =
  'paddle' | 'left' | 'right' | 'die' | 'surface' | 'drain' | 'shape' | Dish;
type Gesture = {
  id: number;
  kind: Grip;
  start: P;
  anchor: P;
  original: Batch;
  live: Batch;
  note: Note;
  last: P;
  moved: boolean;
};
const names: Dish[] = ['flower', 'fern'],
  dishes = { flower: { x: 198, y: 266 }, fern: { x: 444, y: 266 } };
const base = () => ({ flower: fresh('flower'), fern: fresh('fern') });
const shapeGrip = { x: 544, y: 106 },
  startDie = { x: 510, y: 153 },
  working = { x: 345, y: 212 },
  zoomScale = 3.12;
const head = (p: P) => ({ x: p.x - 1, y: p.y - 71 });
const noteFor = (b: Batch): Note =>
  b.phase === 'churn'
    ? quantity(gold(b)) >= 4
      ? 'butter'
      : 'start'
    : b.phase === 'pat'
      ? 'pat'
      : b.marks.length
        ? 'made'
        : 'die';
const nextControl = (b: Batch) =>
  b.phase === 'churn'
    ? quantity(gold(b)) >= 4
      ? 'drain'
      : 'sweep-right'
    : b.phase === 'pat'
      ? ready(b)
        ? 'shape'
        : b.touched[0]
          ? 'right'
          : 'left'
      : b.marks.length
        ? 'keep'
        : 'mark';
type Action = {
  id: string;
  label: string;
  icon: string;
  disabled?: boolean;
  selected?: boolean;
};
function Row({
  items,
  press,
}: {
  items: Action[];
  press: (key: string) => void;
}) {
  return (
    <div>
      {items.map((i) => (
        <StoryButton
          key={i.id}
          data-butter-action={i.id}
          aria-label={i.label}
          aria-pressed={i.selected}
          title={i.label}
          disabled={i.disabled}
          press={() => press(i.id)}
        >
          <span aria-hidden="true">{i.icon}</span>
          <b>{i.label}</b>
        </StoryButton>
      ))}
    </div>
  );
}
export function PicnicButterChurn({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = butterCopy(locale),
    [batches, setBatches] = useState(base),
    [dish, select] = useState<Dish>('flower'),
    [kept, keep] = useState<Dish[]>([]),
    [fair, visit] = useState(false),
    [zoom, inspect] = useState<Dish | null>(null),
    [inside, cut] = useState(false),
    [note, say] = useState<Note>('start'),
    [held, holding] = useState<Grip | null>(null),
    [die, setDie] = useState<P>(startDie),
    [scale, resize] = useState(1);
  const [history, remember] = useState<Record<Dish, Batch[]>>({
      flower: [],
      fern: [],
    }),
    root = useRef<HTMLElement>(null),
    field = useRef<SVGSVGElement>(null),
    grip = useRef<Gesture | null>(null),
    focus = useRef('title');
  const t = batches[dish],
    both = kept.length === 2,
    phase = fair ? 'picnic' : both ? 'ready' : t.phase,
    r = 23 / scale;
  const write = (b: Batch) => setBatches((s) => ({ ...s, [dish]: b })),
    record = (b: Batch) =>
      remember((h) => ({ ...h, [dish]: [...h[dish].slice(-28), b] }));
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
    const key = focus.current;
    focus.current = '';
    root.current
      ?.querySelector<HTMLElement>(
        key === 'title'
          ? 'h2'
          : `button[data-butter-action="${key}"]:not(:disabled)`,
      )
      ?.focus({ preventScroll: true });
  });
  function work(b: Batch, n: Note = noteFor(b), target?: string) {
    if (b !== t) {
      record(t);
      write(b);
    }
    say(n);
    if (target) focus.current = target;
  }
  function markAt(p: P) {
    const b = stamp(t, p);
    work(b, b === t ? 'miss' : 'made', b === t ? 'mark' : 'keep');
  }
  function act(k: string) {
    if (grip.current) return;
    if (k === 'home') {
      onHome();
      return;
    }
    if (k === 'again') {
      setBatches(base());
      select('flower');
      keep([]);
      visit(false);
      inspect(null);
      cut(false);
      say('start');
      setDie(startDie);
      remember({ flower: [], fern: [] });
      focus.current = 'sweep-right';
      return;
    }
    if (k === 'flower' || k === 'fern') {
      if (fair) {
        inspect(k);
        cut(false);
        focus.current = 'inside';
      } else if (!kept.includes(k)) {
        select(k);
        setDie(startDie);
        say(noteFor(batches[k]));
        focus.current = nextControl(batches[k]);
      }
      return;
    }
    if (fair) {
      if (k === 'both') {
        focus.current = zoom ?? kept[0] ?? 'flower';
        inspect(null);
        cut(false);
      } else if (k === 'inside') cut(!inside);
      return;
    }
    if (k === 'show' && both) {
      visit(true);
      say('picnic');
      focus.current = kept[0] ?? 'flower';
      return;
    }
    if (k === 'undo') {
      const list = history[dish],
        last = list.at(-1);
      if (last) {
        remember((h) => ({ ...h, [dish]: list.slice(0, -1) }));
        write(last);
        say(noteFor(last));
        setDie(startDie);
        focus.current = nextControl(last);
      }
      return;
    }
    if (t.phase === 'churn') {
      if (k === 'drain') {
        const b = drain(t);
        work(b, b === t ? 'more' : 'pat', b === t ? 'sweep-right' : 'left');
        return;
      }
      const p = { ...t.paddle };
      if (k === 'sweep-left') p.x = 218;
      else if (k === 'sweep-right') p.x = 466;
      else if (k === 'up') p.y = clamp(p.y - 50, 160, 260);
      else if (k === 'down') p.y = clamp(p.y + 50, 160, 260);
      else return;
      if (dist(t.paddle, p) > 0.1) {
        const b = sweep(beginStroke(t), p);
        work(
          b,
          quantity(gold(b)) >= 4 ? 'butter' : 'start',
          quantity(gold(b)) >= 4 && quantity(gold(t)) < 4 ? 'drain' : undefined,
        );
      }
      return;
    }
    if (t.phase === 'pat') {
      if (k === 'shape') {
        const b = shape(t);
        work(b, b === t ? 'loose' : 'die', b === t ? nextControl(t) : 'mark');
        return;
      }
      if (k === 'left' || k === 'right') {
        const b = squeeze(
          t,
          k,
          346 + ((k === 'left' ? -1 : 1) * minGap(t)) / 2,
        );
        work(b, 'pat', ready(b) ? 'shape' : k === 'left' ? 'right' : 'left');
      }
      return;
    }
    if (k === 'turn') {
      work({ ...t, angle: (t.angle + 30) % 360 });
      return;
    }
    if (k === 'mark') {
      const options = [
        { x: 0, y: 0 },
        { x: -3, y: 2 },
        { x: 3, y: -2 },
        { x: -1, y: -3 },
      ];
      markAt(options[t.marks.length] ?? options[0] ?? { x: 0, y: 0 });
      return;
    }
    if (k === 'keep' && t.marks.length) {
      const list = [...kept, dish];
      keep(list);
      const other = dish === 'flower' ? 'fern' : 'flower';
      if (list.length === 2) {
        say('ready');
        focus.current = 'show';
      } else {
        select(other);
        say(noteFor(batches[other]));
        focus.current = nextControl(batches[other]);
      }
      setDie(startDie);
    }
  }
  const world = (e: PointerEvent<SVGSVGElement>) => {
    const m = field.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (grip.current || e.button !== 0) return;
    const el = (e.target as Element).closest<SVGElement>(
      '[data-butter-grip],[data-butter-hit]',
    );
    if (!el) return;
    let kind = (el.dataset.butterGrip ?? el.dataset.butterHit) as Grip;
    const p = world(e);
    if (kind === 'shape' || kind === 'left' || kind === 'right') {
      const centres = {
        shape: shapeGrip,
        left: { x: t.left - 22, y: CY },
        right: { x: t.right + 22, y: CY },
      };
      for (const handle of ['left', 'right', 'shape'] as const) {
        if (dist(p, centres[handle]) < dist(p, centres[kind])) kind = handle;
      }
    }
    const anchor =
      kind === 'paddle'
        ? t.paddle
        : kind === 'left' || kind === 'right'
          ? { x: t[kind], y: CY }
          : kind === 'die'
            ? startDie
            : p;
    grip.current = {
      id: e.pointerId,
      kind,
      start: p,
      anchor,
      original: t,
      live: kind === 'paddle' ? beginStroke(t) : t,
      note,
      last: p,
      moved: false,
    };
    holding(kind);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    const p = world(e),
      dx = p.x - g.start.x,
      dy = p.y - g.start.y;
    g.last = p;
    if (Math.hypot(dx, dy) > 1.5) g.moved = true;
    if (!g.moved) return;
    if (g.kind === 'paddle') {
      g.live = sweep(g.live, { x: g.anchor.x + dx, y: g.anchor.y + dy });
      write(g.live);
      say(noteFor(g.live));
    }
    if (g.kind === 'left' || g.kind === 'right') {
      g.live = squeeze(g.live, g.kind, g.anchor.x + dx);
      write(g.live);
      say('pat');
    }
    if (g.kind === 'die')
      setDie({
        x: clamp(g.anchor.x + dx, 140, 568),
        y: clamp(g.anchor.y + dy, 75, 343),
      });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    let g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    g = grip.current;
    if (!g) return;
    grip.current = null;
    holding(null);
    if (field.current?.hasPointerCapture(e.pointerId))
      field.current.releasePointerCapture(e.pointerId);
    if (cancel) {
      write(g.original);
      say(g.note);
      setDie(startDie);
      return;
    }
    if (g.kind === 'paddle' || g.kind === 'left' || g.kind === 'right') {
      if (g.moved) {
        record(g.original);
        write(g.live);
        if (
          g.kind === 'paddle' &&
          quantity(gold(g.original)) < 4 &&
          quantity(gold(g.live)) >= 4
        )
          focus.current = 'drain';
        if (g.live.phase === 'pat' && ready(g.live)) focus.current = 'shape';
      }
      return;
    }
    if (g.kind === 'die' || g.kind === 'surface') {
      const p =
        g.kind === 'surface'
          ? g.last
          : {
              x: g.anchor.x + g.last.x - g.start.x,
              y: g.anchor.y + g.last.y - g.start.y,
            };
      setDie(startDie);
      if (g.kind === 'die' && !g.moved) {
        act('mark');
        return;
      }
      markAt({
        x: (p.x - working.x) / zoomScale,
        y: (p.y - working.y) / zoomScale,
      });
      return;
    }
    if (!g.moved) act(g.kind);
  }
  const hit = (k: Grip, p: P, rad = r) => (
    <circle
      data-butter-grip={k}
      cx={p.x}
      cy={p.y}
      r={Math.max(r, rad)}
      fill="transparent"
      style={{
        cursor: ['paddle', 'left', 'right', 'die'].includes(k)
          ? 'grab'
          : 'pointer',
      }}
    />
  );
  const choices = names.map((id) => ({
    id,
    label: c[id],
    icon: id === 'flower' ? '✿' : '❧',
    selected: fair ? zoom === id : dish === id,
    disabled: !fair && kept.includes(id),
  }));
  const items = (...rows: [string, string, string, boolean?][]): Action[] =>
    rows.map(([id, label, icon, disabled]) => ({
      id,
      label,
      icon,
      disabled: !!disabled,
    }));
  const active = t.lanes.at(-1) ?? [],
    enough = quantity(gold(t)) >= 4;
  return (
    <section
      ref={root}
      className="greta"
      data-butter-root=""
      data-phase={phase}
      data-dish={dish}
      data-result={note}
      data-zoom={zoom ?? ''}
      data-mass={quantity(gold(t))}
      lang={locale}
    >
      <header>
        <h2 tabIndex={-1}>{c.title}</h2>
        <StoryButton
          data-butter-action="home"
          aria-label={c.home}
          press={onHome}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{c[note]}</p>
      <svg
        ref={field}
        data-butter-stage=""
        viewBox="0 0 600 400"
        aria-label={c.title}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
      >
        <Library />
        <image
          href={fair || both ? picnicArt : workshop}
          width="600"
          height="400"
        />
        {!both && !fair && (
          <>
            {t.phase !== 'stamp' && (
              <>
                <Basin empty={t.phase === 'pat'} />
                {t.phase === 'churn' && active.length > 1 && (
                  <g opacity=".7">
                    <polyline
                      points={pointString(active)}
                      fill="none"
                      stroke="#fff9df"
                      strokeWidth="13"
                      strokeLinecap="round"
                    />
                    <polyline
                      points={pointString(active)}
                      fill="none"
                      stroke="#e9d39f"
                      strokeWidth="2"
                      strokeDasharray="9 6"
                    />
                  </g>
                )}
                {t.grains.map((g) => (
                  <Glob key={g.ids[0]} g={g} />
                ))}
                <Jug t={t} />
              </>
            )}
            {t.phase === 'churn' && (
              <>
                <Paddle p={t.paddle} />
                {!held &&
                  (enough ? (
                    <Arrow p={{ x: 507, y: 267 }} dx={18} dy={22} />
                  ) : (
                    <Arrow
                      p={head(t.paddle)}
                      dx={t.paddle.x < 360 ? 86 : -86}
                      dy={0}
                    />
                  ))}
                {hit('drain', { x: 530, y: 303 })}
                {hit('paddle', head(t.paddle))}
                <rect
                  data-butter-hit="paddle"
                  x={t.paddle.x - 21}
                  y={t.paddle.y - 58}
                  width="42"
                  height="75"
                  rx="18"
                  fill="transparent"
                  cursor="grab"
                />
              </>
            )}
            {t.phase === 'pat' && (
              <>
                <Pat side="left" x={t.left} />
                <Pat side="right" x={t.right} />
                <g transform={`translate(${shapeGrip.x} ${shapeGrip.y})`}>
                  <ellipse
                    rx="25"
                    ry="15"
                    fill="#edc16c"
                    stroke="#997239"
                    strokeWidth="2"
                  />
                  <path d="M-13 0Q-1-12 13-1Q1 8-13 0" fill="#efcf72" />
                </g>
                {!held &&
                  (!ready(t) ? (
                    <Arrow
                      p={{
                        x: t.touched[0] ? t.right + 22 : t.left - 22,
                        y: CY,
                      }}
                      dx={t.touched[0] ? -47 : 47}
                      dy={0}
                    />
                  ) : (
                    <Arrow
                      p={{ x: shapeGrip.x - 39, y: shapeGrip.y + 35 }}
                      dx={32}
                      dy={-25}
                    />
                  ))}
                {hit('shape', shapeGrip)}
                {hit('left', { x: t.left - 22, y: CY })}
                {hit('right', { x: t.right + 22, y: CY })}
              </>
            )}
            {t.phase === 'stamp' && (
              <>
                <ellipse
                  cx={working.x}
                  cy={working.y + 6}
                  rx="115"
                  ry="88"
                  fill="#f3e5b3"
                  stroke="#9e794e"
                  strokeWidth="4"
                />
                <ellipse
                  cx={working.x}
                  cy={working.y + 6}
                  rx="106"
                  ry="80"
                  fill="none"
                  stroke="#bc9b61"
                  strokeWidth="2"
                />
                <g
                  transform={`translate(${working.x} ${working.y}) scale(${zoomScale})`}
                >
                  <PatPrint t={t} />
                  <polygon
                    points={pointString(t.hull)}
                    fill="transparent"
                    data-butter-grip="surface"
                  />
                </g>
                <Die p={die} dish={dish} angle={t.angle} />
                {!held && !t.marks.length && (
                  <Arrow
                    p={startDie}
                    dx={working.x - startDie.x}
                    dy={working.y - startDie.y}
                  />
                )}
                {hit('die', die)}
              </>
            )}
          </>
        )}
        {(both || fair) &&
          (zoom ? [zoom] : kept).map((f) => {
            const tab = batches[f],
              z = f === zoom,
              p = z ? { x: 331, y: 222 } : dishes[f];
            return (
              <g
                key={f}
                data-butter-display={f}
                data-quantity={quantity(tab.grains)}
                data-zoom={z}
              >
                {z && (
                  <ellipse
                    cx={p.x}
                    cy={p.y + 8}
                    rx="148"
                    ry="112"
                    fill="#f2e3b4"
                    stroke="#a88a5c"
                    strokeWidth="4"
                  />
                )}
                <g
                  transform={`translate(${p.x} ${p.y}) scale(${z ? 3.5 : 2.6} ${z ? 3.25 : 1.55})`}
                >
                  <PatPrint t={tab} inside={z && inside} />
                </g>
                {fair && !z && hit(f, p, 62)}
              </g>
            );
          })}
      </svg>
      <div className="butter-controls">
        {!fair && !both && (
          <>
            <Row
              press={act}
              items={[
                ...choices,
                {
                  id: 'undo',
                  label: c.undo,
                  icon: '↶',
                  disabled: !history[dish].length,
                },
              ]}
            />
            {t.phase === 'churn' && (
              <>
                <Row
                  press={act}
                  items={items(
                    ['sweep-left', c.west, '⤺'],
                    ['sweep-right', c.east, '⤻'],
                    ['drain', c.drain, '🫗'],
                  )}
                />
                <Row
                  press={act}
                  items={items(['up', c.up, '↑'], ['down', c.down, '↓'])}
                />
              </>
            )}
            {t.phase === 'pat' && (
              <Row
                press={act}
                items={items(
                  ['left', c.left, '⇥'],
                  ['right', c.right, '⇤'],
                  ['shape', c.shape, '◒'],
                )}
              />
            )}
            {t.phase === 'stamp' && (
              <Row
                press={act}
                items={items(
                  ['turn', c.turn, '↻'],
                  ['mark', c.mark, '✾', t.marks.length >= 4],
                  ['keep', c.keep, '♡', !t.marks.length],
                )}
              />
            )}
          </>
        )}
        {both && !fair && (
          <Row press={act} items={items(['show', c.show, '☀'])} />
        )}
        {fair && (
          <>
            <Row press={act} items={choices} />
            <Row
              press={act}
              items={
                zoom
                  ? items(
                      ['inside', inside ? c.top : c.inside, inside ? '✿' : '◌'],
                      ['both', c.both, '◉'],
                    )
                  : items(['again', c.again, '↶'])
              }
            />
          </>
        )}
      </div>
    </section>
  );
}
