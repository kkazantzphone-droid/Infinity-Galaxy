import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { tablesCopy } from './copy';
import { CornerMark, Food, TableArt } from './TableArt';
import {
  clamp,
  corners,
  cornerUV,
  dishPoint,
  fresh,
  geometry,
  leg,
  press,
  serve,
  shim,
  supports,
  type Corner,
  type Picnic,
  type Point,
  type Table,
} from './table';
import terrace from './terrace.webp';
import picnicArt from './picnic.webp';
import './wobbly-tables.css';
const kinds: Picnic[] = ['tea', 'cake'];
const boards = (): Record<Picnic, Table> => ({ tea: fresh(), cake: fresh() });
type Grip = {
  id: number;
  type: 'press' | 'shim' | 'food' | 'view';
  corner: Corner;
  start: Point;
  original: Table;
  oldSelected: Corner;
  oldNote: Note;
  anchor: Point;
  view: Picnic;
};
type Note = 'first' | 'rock' | 'shimming' | 'flat' | 'served' | 'miss' | 'next';
const places: Point[] = [
  { x: -0.54, y: 0.24 },
  { x: 0.48, y: -0.33 },
  { x: 0.58, y: 0.37 },
  { x: -0.33, y: -0.43 },
];
const local = (e: PointerEvent<SVGSVGElement>): Point => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
};
export function WobblyTables({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = tablesCopy(locale),
    [tables, setTables] = useState(boards),
    [kind, choose] = useState<Picnic>('tea'),
    [selected, select] = useState<Corner>(3),
    [note, say] = useState<Note>('first'),
    [kept, store] = useState<Picnic[]>([]),
    [picnic, open] = useState(false),
    [zoom, inspect] = useState<Picnic | null>(null),
    [dragFood, carry] = useState<Point | null>(null),
    [history, setHist] = useState<Partial<Record<Picnic, Table[]>>>({});
  const root = useRef<HTMLElement>(null),
    focus = useRef('h2'),
    hand = useRef<Grip | null>(null),
    table = tables[kind],
    s = supports(kind, table),
    phase = picnic ? 'picnic' : kept.length === 2 ? 'ready' : 'work',
    edits = history[kind] ?? [];
  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    focus.current = '';
    root.current
      ?.querySelector<HTMLElement>(
        id === 'h2' ? 'h2' : '[data-table-action="' + id + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  function set(t: Table) {
    setTables((v) => ({ ...v, [kind]: t }));
  }
  function remember(t: Table) {
    setHist((v) => ({ ...v, [kind]: [...(v[kind] ?? []).slice(-31), t] }));
  }
  function feedback(t: Table, fallback: Note) {
    say(t.dish ? 'served' : supports(kind, t).flat ? 'flat' : fallback);
  }
  function switchTo(k: Picnic, next = false) {
    choose(k);
    const t = tables[k],
      q = supports(k, t);
    select(q.low[q.gap[q.low[0]] >= q.gap[q.low[1]] ? 0 : 1]);
    feedback(t, next ? 'next' : 'first');
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      setTables(boards());
      choose('tea');
      select(3);
      say('first');
      store([]);
      open(false);
      inspect(null);
      carry(null);
      setHist({});
      hand.current = null;
      focus.current = 'h2';
      return;
    }
    if (id === 'picnic' && phase === 'ready') {
      open(true);
      focus.current = 'h2';
      return;
    }
    if (picnic) {
      if (id === 'view-tea' || id === 'view-cake') {
        inspect(id === 'view-tea' ? 'tea' : 'cake');
        focus.current = 'both';
      } else if (id === 'both') {
        focus.current = 'view-' + (zoom ?? 'tea');
        inspect(null);
      }
      return;
    }
    if (phase !== 'work' || hand.current) return;
    if (id === 'tea' || id === 'cake') {
      if (!kept.includes(id)) switchTo(id);
      return;
    }
    const index = corners.find((i) => id === 'c' + i);
    if (index !== undefined) {
      select(index);
      return;
    }
    if (id === 'undo' && edits.length) {
      const prior = edits.at(-1);
      if (prior) {
        set(prior);
        setHist((v) => ({ ...v, [kind]: edits.slice(0, -1) }));
        feedback(prior, 'rock');
        if (edits.length === 1) focus.current = 'push';
      }
      return;
    }
    if (id === 'keep' && table.dish && s.flat) {
      store([...kept, kind]);
      if (!kept.length) {
        switchTo(kind === 'tea' ? 'cake' : 'tea', true);
        focus.current = 'push';
      } else focus.current = 'picnic';
      return;
    }
    let next: Table = table;
    if (id === 'push') next = press(kind, table, selected);
    else if (id === 'insert' || id === 'remove')
      next = shim(
        kind,
        table,
        selected,
        table.shims[selected] + (id === 'insert' ? 6 : -6),
        true,
      );
    else if ((id === 'place' || id === 'move') && s.flat) {
      const at = table.dish,
        ix = at ? places.findIndex((q) => q.x === at.x && q.y === at.y) : -1;
      next = serve(
        kind,
        table,
        places[(ix + 1) % places.length] ?? { x: 0, y: 0 },
      );
    }
    if (next !== table) {
      remember(table);
      set(next);
      feedback(next, id === 'push' ? 'rock' : 'shimming');
      if (id === 'place') focus.current = 'keep';
      else if (
        (id === 'insert' || id === 'remove') &&
        supports(kind, next).flat
      )
        focus.current = next.dish ? 'keep' : 'place';
      else if (
        (id === 'insert' && next.shims[selected] === 24) ||
        (id === 'remove' && next.shims[selected] === 0)
      )
        focus.current = 'push';
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (hand.current || !e.isPrimary || e.button !== 0) return;
    const el = e.target as Element,
      grip = el.closest('[data-table-grip]'),
      button = el.closest('[data-table-press]'),
      food = el.closest('[data-table-food-grip]'),
      view = el.closest('[data-table-view]')?.getAttribute('data-table-view');
    const type =
      view === 'tea' || view === 'cake'
        ? 'view'
        : grip
          ? 'shim'
          : button
            ? 'press'
            : food
              ? 'food'
              : null;
    if (!type || (type !== 'view' && phase !== 'work')) return;
    const ix = Number(
      grip?.getAttribute('data-table-grip') ??
        button?.getAttribute('data-table-press') ??
        selected,
    );
    const i = corners.find((v) => v === ix) ?? selected;
    const start = local(e),
      anchor = table.dish
        ? geometry(kind, table).project(table.dish.x, table.dish.y, leg)
        : { x: 509, y: 353 };
    hand.current = {
      id: e.pointerId,
      type,
      corner: i,
      start,
      original: table,
      anchor,
      oldSelected: selected,
      oldNote: note,
      view: view === 'cake' ? 'cake' : 'tea',
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    if (type === 'shim' || type === 'press') select(i);
    if (type === 'food') carry(anchor);
  }
  function held(h: Grip, p: Point, done = false): Table {
    const t = h.original,
      i = h.corner,
      dx = p.x - h.start.x,
      dy = p.y - h.start.y;
    if (h.type === 'shim')
      return shim(kind, t, i, t.shims[i] + (dx * 24) / 56, done);
    if (h.type === 'press') {
      const end = press(kind, t, i),
        uv = cornerUV(i),
        a = geometry(kind, t).project(uv.x, uv.y, leg),
        b = geometry(kind, end).project(uv.x, uv.y, leg);
      const fraction =
        done && Math.hypot(dx, dy) < 5
          ? 1
          : clamp(dy / Math.max(3, b.y - a.y), 0, 1);
      return press(kind, t, i, fraction);
    }
    return t;
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId || h.type === 'view') return;
    const p = local(e);
    if (h.type === 'food')
      carry({
        x: h.anchor.x + p.x - h.start.x,
        y: h.anchor.y + p.y - h.start.y,
      });
    else set(held(h, p));
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    hand.current = null;
    carry(null);
    if (cancel) {
      if (h.type !== 'view') {
        set(h.original);
        select(h.oldSelected);
        say(h.oldNote);
      }
      return;
    }
    const p = local(e);
    if (h.type === 'view') {
      if (Math.hypot(p.x - h.start.x, p.y - h.start.y) < 24)
        act('view-' + h.view);
      return;
    }
    if (h.type === 'food') {
      const at = dishPoint(kind, h.original, {
          x: h.anchor.x + p.x - h.start.x,
          y: h.anchor.y + p.y - h.start.y,
        }),
        t = serve(kind, h.original, at);
      if (t === h.original) say('miss');
      else {
        remember(h.original);
        set(t);
        say('served');
      }
      return;
    }
    let t = held(h, p, true);
    // Once the hand lets go, a rocking top settles on three bearings again.
    if (h.type === 'press' && t.lean > 0 && t.lean < 1)
      t =
        Math.abs(t.lean - h.original.lean) < 0.22
          ? h.original
          : press(kind, h.original, h.corner);
    remember(h.original);
    set(t);
    feedback(t, h.type === 'press' ? 'rock' : 'shimming');
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    const id =
      e.key === 'ArrowRight'
        ? 'insert'
        : e.key === 'ArrowLeft'
          ? 'remove'
          : e.key === 'Enter' || e.key === ' '
            ? 'push'
            : e.key === 'Backspace'
              ? 'undo'
              : '';
    if (id && phase === 'work') {
      e.preventDefault();
      act(id);
    }
  }
  function button(
    id: string,
    label: string,
    disabled = false,
    pressed?: boolean,
  ) {
    const ix = corners.find((i) => id === 'c' + i),
      k =
        id === 'tea' || id === 'view-tea'
          ? 'tea'
          : id === 'cake' || id === 'view-cake'
            ? 'cake'
            : null;
    return (
      <StoryButton
        key={id}
        data-table-action={id}
        press={() => act(id)}
        disabled={disabled}
        aria-pressed={pressed}
        aria-label={label}
        title={ix !== undefined ? label : undefined}
      >
        {k ? (
          <svg viewBox="0 0 34 31" aria-hidden="true">
            <Food kind={k} x={17} y={31} size={33} />
          </svg>
        ) : ix !== undefined ? (
          <svg viewBox="0 0 24 20" aria-hidden="true">
            <CornerMark i={ix} x={12} y={10} />
          </svg>
        ) : (
          <i aria-hidden="true">
            {
              {
                push: '↓',
                insert: '◢',
                remove: '◁',
                undo: '↶',
                place: '♧',
                move: '↔',
                keep: '✓',
                picnic: '❀',
                both: '▤',
                replay: '↻',
              }[id]
            }
          </i>
        )}
        {ix === undefined && <span>{label}</span>}
      </StoryButton>
    );
  }
  return (
    <section
      className="wobbly-tables"
      ref={root}
      data-table-root=""
      data-table-phase={phase}
      data-kind={kind}
      data-selected={selected}
      data-kept={kept.join(',')}
      data-zoom={zoom ?? ''}
      data-note={note}
    >
      <header>
        <h2 tabIndex={-1}>{picnic ? c.ending : c.title}</h2>
        <StoryButton
          data-table-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">
        {picnic ? c.show : phase === 'ready' ? c.ready : c[note]}
      </p>
      <svg
        className="wobble-field"
        viewBox="0 0 600 400"
        data-table-field=""
        role="group"
        aria-label={picnic ? c.servedScene : c.scene}
        tabIndex={0}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
      >
        <image
          width="600"
          height="400"
          data-table-art={picnic ? 'picnic' : 'terrace'}
          href={picnic ? picnicArt : terrace}
          pointerEvents="none"
        />
        {picnic ? (
          zoom ? (
            <g data-table-zoom={zoom} transform="translate(-60 30) scale(1.13)">
              <TableArt kind={zoom} table={tables[zoom]} />
            </g>
          ) : (
            kept.map((k, i) => (
              <g
                key={k}
                data-table-picture={k}
                transform={
                  'translate(' +
                  (i === 0 ? 215 : 457) +
                  ' 249) scale(.79) translate(-331 -224)'
                }
              >
                <TableArt kind={k} table={tables[k]} />
                <rect
                  data-table-view={k}
                  x="145"
                  y="91"
                  width="344"
                  height="224"
                  fill="transparent"
                />
              </g>
            ))
          )
        ) : (
          <TableArt
            kind={kind}
            table={table}
            active={phase === 'work'}
            selected={selected}
            heldDish={dragFood}
            cue={
              note === 'first' || note === 'next'
                ? 'press'
                : note === 'rock'
                  ? 'shim'
                  : s.flat
                    ? 'serve'
                    : ''
            }
          />
        )}
      </svg>
      <div className="wobble-tools">
        {picnic ? (
          <>
            <div>
              {kept.map((k) => button('view-' + k, c[k], false, zoom === k))}
            </div>
            <div>
              {zoom && button('both', c.both)}
              {button('replay', c.replay)}
            </div>
          </>
        ) : phase === 'ready' ? (
          <div>{button('picnic', c.picnic)}</div>
        ) : (
          <>
            <div>
              {kinds.map((k) => button(k, c[k], kept.includes(k), kind === k))}
            </div>
            <div>
              {corners.map((i) =>
                button('c' + i, c.corners[i] ?? '', false, selected === i),
              )}
            </div>
            <div>
              {button('push', c.push)}
              {button('insert', c.insert, table.shims[selected] >= 24)}
              {button('remove', c.remove, table.shims[selected] <= 0)}
            </div>
            <div>
              {button('undo', c.undo, !edits.length)}
              {table.dish
                ? button('move', c.move)
                : button('place', c.place, !s.flat)}
              {button('keep', c.keep, !table.dish || !s.flat)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
