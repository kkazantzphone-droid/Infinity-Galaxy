import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { tangramCopy } from './copy';
import {
  ids,
  targets,
  fresh,
  norm,
  bounded,
  drop,
  openSocket,
  restoreToRack,
  nextLoose,
  complete,
  sameKind,
  polygon,
  coords,
  type Id,
  type Figure,
  type Point,
  type Pose,
  type SetOfTiles,
  type Result,
} from './tiles';
import { PaintedTile, Swatch } from './PaintedTile';
import studio from './studio.webp';
import paradeArt from './parade.webp';
import './tangram-parade.css';
type Game = {
  figure: Figure;
  boards: Record<Figure, SetOfTiles>;
  previous: Record<Figure, SetOfTiles | null>;
  kept: Figure[];
  selected: Id;
  note: Result;
  gallery: boolean;
  zoom: Figure | null;
};
const begin = (): Game => ({
  figure: 'duck',
  boards: { duck: fresh('duck'), boat: fresh('boat') },
  previous: { duck: null, boat: null },
  kept: [],
  selected: 'a',
  note: 'ready',
  gallery: false,
  zoom: null,
});
type Grip = {
  id: number;
  tool: string;
  piece: Id;
  socket: Id | null;
  begin: Point;
  old: Game;
};
const ringFor = (p: Pose, id: Id): Point => {
  const a = (p.angle * Math.PI) / 180,
    r = id === 'a' || id === 'b' ? 88 : 66;
  return { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
};
const bearing = (p: Point, c: Point) =>
  (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI;
const shifts: Record<string, Point> = {
  left: { x: -15, y: 0 },
  right: { x: 15, y: 0 },
  up: { x: 0, y: -15 },
  down: { x: 0, y: 15 },
};
const figIcon = { duck: '🦆', boat: '⛵' };
const icons: Record<string, string> = {
  ...figIcon,
  turn: '⟳',
  flip: '◀│▶',
  park: '↩',
  carry: '⇥',
  stain: '🎨',
  undo: '⤺',
  keep: '✓',
  parade: '⚑',
  replay: '↻',
  both: '▥',
  left: '←',
  up: '↑',
  right: '→',
  down: '↓',
};
export function TangramParade({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = tangramCopy(locale),
    [s, set] = useState(begin),
    live = useRef(s),
    hand = useRef<Grip | null>(null),
    focus = useRef('title'),
    section = useRef<HTMLElement>(null);
  function change(v: Game) {
    live.current = v;
    set(v);
  }
  function update(
    g: Game,
    board: SetOfTiles,
    note: Result,
    id = g.selected,
    remember = true,
  ) {
    change({
      ...g,
      previous:
        remember && board !== g.boards[g.figure]
          ? { ...g.previous, [g.figure]: g.boards[g.figure] }
          : g.previous,
      boards: { ...g.boards, [g.figure]: board },
      selected: id,
      note,
    });
  }
  function settle(g: Game, id: Id, pos: Pose) {
    const a = drop(g.figure, g.boards[g.figure], id, pos);
    update(g, a.tiles, a.result, id);
  }
  useLayoutEffect(() => {
    const to = focus.current;
    if (!to) return;
    focus.current = '';
    section.current
      ?.querySelector<HTMLElement>(
        to === 'title' ? 'h2' : '[data-tan-action="' + to + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  function choose(id: Id) {
    change({ ...live.current, selected: id, note: 'move' });
  }
  function visit(f: Figure) {
    const g = live.current;
    if (g.gallery) {
      change({ ...g, zoom: f });
      return;
    }
    if (g.kept.includes(f)) return;
    change({ ...g, figure: f, selected: nextLoose(g.boards[f]), note: 'move' });
  }
  function carry(target?: Id) {
    const g = live.current,
      board = g.boards[g.figure],
      id = g.selected,
      t = target ?? openSocket(g.figure, board, id);
    if (!t || !sameKind(t, id)) {
      change({ ...g, note: 'miss' });
      return;
    }
    if (ids.some((k) => k !== id && board[k].slot === t)) {
      change({ ...g, note: 'blocked' });
      return;
    }
    const goal = targets[g.figure][t];
    settle(g, id, { ...board[id], x: goal.x, y: goal.y });
  }
  function action(id: string) {
    const g = live.current,
      board = g.boards[g.figure],
      tile = board[g.selected];
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'duck' || id === 'boat') {
      visit(id);
      return;
    }
    if (id === 'replay') {
      focus.current = 'title';
      change(begin());
      return;
    }
    if (id === 'both') {
      focus.current = g.zoom ?? 'duck';
      change({ ...g, zoom: null });
      return;
    }
    if (id === 'parade' && g.kept.length === 2) {
      focus.current = 'title';
      change({ ...g, gallery: true, note: 'end' });
      return;
    }
    if (g.gallery || g.kept.includes(g.figure)) return;
    if (shifts[id]) {
      const v = shifts[id];
      if (v) settle(g, tile.id, { ...tile, x: tile.x + v.x, y: tile.y + v.y });
      return;
    }
    switch (id) {
      case 'carry':
        carry();
        break;
      case 'park':
        update(g, restoreToRack(board, tile.id), 'move');
        break;
      case 'turn':
        settle(g, tile.id, { ...tile, angle: norm(tile.angle + 45) });
        break;
      case 'flip':
        if (tile.id === 'slant')
          settle(g, tile.id, { ...tile, flip: !tile.flip });
        break;
      case 'stain':
        update(
          g,
          { ...board, [tile.id]: { ...tile, stain: (tile.stain + 1) % 3 } },
          'stain',
        );
        break;
      case 'undo': {
        const before = g.previous[g.figure];
        if (before) {
          focus.current = 'carry';
          update(
            { ...g, previous: { ...g.previous, [g.figure]: null } },
            before,
            'undo',
            g.selected,
            false,
          );
        }
        break;
      }
      case 'keep': {
        if (!complete(board)) {
          change({ ...g, note: 'more' });
          return;
        }
        const kept = [...g.kept, g.figure];
        const other = g.figure === 'duck' ? 'boat' : 'duck';
        focus.current = kept.length === 2 ? 'parade' : 'title';
        change({
          ...g,
          kept,
          figure: kept.length === 2 ? g.figure : other,
          selected: nextLoose(g.boards[other]),
          note: kept.length === 2 ? 'end' : 'next',
        });
        break;
      }
    }
  }
  function pt(e: PointerEvent<SVGSVGElement>): Point {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : { x: 0, y: 0 };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const node = (e.target as Element).closest<SVGElement>('[data-tan-tool]'),
      tool = node?.getAttribute('data-tan-tool'),
      old = live.current;
    if (!tool || !node || (old.kept.includes(old.figure) && !old.gallery))
      return;
    const at = pt(e),
      piece = (
        tool === 'piece'
          ? node.closest('[data-tan-tile]')?.getAttribute('data-tan-tile')
          : old.selected
      ) as Id;
    if (!ids.includes(piece)) return;
    hand.current = {
      id: e.pointerId,
      tool,
      piece,
      socket: node.getAttribute('data-tan-socket') as Id | null,
      begin: at,
      old,
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'piece' || tool === 'ring')
      change({ ...old, selected: piece, note: 'move' });
  }
  function proposal(h: Grip, p: Point): Pose {
    const tile = h.old.boards[h.old.figure][h.piece];
    return h.tool === 'ring'
      ? {
          ...tile,
          angle: norm(tile.angle + bearing(p, tile) - bearing(h.begin, tile)),
        }
      : bounded(h.piece, {
          ...tile,
          x: tile.x + p.x - h.begin.x,
          y: tile.y + p.y - h.begin.y,
        });
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || e.pointerId !== h.id || !['piece', 'ring'].includes(h.tool))
      return;
    const g = h.old,
      board = g.boards[g.figure],
      p = proposal(h, pt(e));
    change({
      ...g,
      selected: h.piece,
      note: 'move',
      boards: {
        ...g.boards,
        [g.figure]: {
          ...board,
          [h.piece]: { ...board[h.piece], ...p, slot: null },
        },
      },
    });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const h = hand.current;
    if (!h || e.pointerId !== h.id) return;
    hand.current = null;
    const p = pt(e),
      d = Math.hypot(p.x - h.begin.x, p.y - h.begin.y);
    if (cancel) change(h.old);
    else if (h.tool === 'duck' || h.tool === 'boat') {
      if (d < 20) visit(h.tool);
    } else if (h.tool === 'socket') {
      if (d < 20 && h.socket) carry(h.socket);
    } else if (d > 2) settle(h.old, h.piece, proposal(h, p));
    else change({ ...h.old, selected: h.piece, note: 'move' });
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    const id = (
      {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        r: 'turn',
        f: 'flip',
        ' ': 'carry',
        Enter: 'carry',
      } as Record<string, string>
    )[e.key];
    if (id) {
      e.preventDefault();
      action(id);
    }
  }
  function button(
    id: string,
    label: string,
    disabled = false,
    selected?: boolean,
  ) {
    return (
      <StoryButton
        key={id}
        data-tan-action={id}
        press={() => action(id)}
        aria-label={label}
        title={label}
        disabled={disabled}
        aria-pressed={selected}
      >
        <i aria-hidden="true">{icons[id]}</i>
        {!shifts[id] && <span>{label}</span>}
      </StoryButton>
    );
  }
  const board = s.boards[s.figure],
    tile = board[s.selected],
    r = ringFor(tile, tile.id),
    ready = s.kept.length === 2;
  const order = [...ids.filter((k) => k !== s.selected), s.selected];
  const first = s.note === 'ready',
    dest = targets.duck.a;
  function arrangement(f: Figure) {
    return ids.map((id) => <PaintedTile tile={s.boards[f][id]} key={id} />);
  }
  return (
    <section
      className="tangram-parade"
      ref={section}
      data-tan-root=""
      data-tan-phase={s.gallery ? 'gallery' : ready ? 'ready' : 'work'}
      data-figure={s.figure}
      data-selected={s.selected}
      data-note={s.note}
      data-order={s.kept.join(',')}
    >
      <header>
        <h2 tabIndex={-1}>{s.gallery ? c.ending : c.title}</h2>
        <StoryButton
          data-tan-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{c[s.note]}</p>
      <svg
        className="tan-stage"
        data-tan-field=""
        viewBox="0 0 600 400"
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => end(e, false)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
        onKeyDown={keys}
        tabIndex={0}
        role="group"
        aria-label={c.scene}
      >
        <image
          href={s.gallery ? paradeArt : studio}
          data-tan-scene={s.gallery ? 'parade' : 'studio'}
          width="600"
          height="400"
          pointerEvents="none"
        />
        {s.gallery ? (
          <>
            {s.kept.map((f, i) => {
              const x = i === 0 ? 220 : 409,
                y = 170,
                cy = f === 'duck' ? 214 : 220;
              return (
                <g
                  key={f}
                  data-tan-picture={f}
                  data-tan-tool={f}
                  transform={
                    'translate(' +
                    x +
                    ' ' +
                    y +
                    ') scale(.6) translate(-360 -' +
                    cy +
                    ')'
                  }
                >
                  {arrangement(f)}
                  <rect
                    x="235"
                    y={cy - 118}
                    width="250"
                    height="236"
                    fill="transparent"
                  />
                </g>
              );
            })}
            {s.zoom && (
              <g
                data-tan-zoom={s.zoom}
                transform={
                  'translate(332 200) scale(1.43) translate(-360 -' +
                  (s.zoom === 'duck' ? 214 : 220) +
                  ')'
                }
              >
                <rect
                  x="220"
                  y="106"
                  width="281"
                  height="216"
                  rx="8"
                  fill="#faeac9"
                  stroke="#99643e"
                  strokeWidth="3"
                />
                {arrangement(s.zoom)}
              </g>
            )}
          </>
        ) : (
          <>
            <rect
              x="222"
              y="112"
              width="277"
              height="205"
              rx="6"
              fill="#faedcb"
              stroke="#a16f45"
              strokeWidth="2"
            />
            {ids.map((k) => {
              const open =
                !ready &&
                sameKind(k, s.selected) &&
                !ids.some((id) => board[id].slot === k);
              return (
                <polygon
                  key={k}
                  data-tan-socket={k}
                  data-tan-tool="socket"
                  tabIndex={open ? 0 : undefined}
                  role={open ? 'button' : undefined}
                  aria-label={open ? c.carry + ' · ' + c[k] : undefined}
                  onKeyDown={(e) => {
                    if (open && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      e.stopPropagation();
                      focus.current = 'stain';
                      carry(k);
                    }
                  }}
                  data-target-x={targets[s.figure][k].x}
                  data-target-y={targets[s.figure][k].y}
                  data-target-angle={targets[s.figure][k].angle}
                  data-target-flip={targets[s.figure][k].flip}
                  points={coords(polygon(k, targets[s.figure][k]))}
                  fill="#b4a583"
                  stroke="#816d52"
                  strokeWidth="2.1"
                  strokeDasharray="5 3"
                  strokeLinejoin="round"
                />
              );
            })}
            {!ready && (
              <g className="tan-ring-stem">
                <path
                  d={'M' + tile.x + ' ' + tile.y + 'L' + r.x + ' ' + r.y}
                  stroke="#626258"
                  strokeWidth="3"
                />
                <g
                  data-tan-ring=""
                  data-tan-tool="ring"
                  transform={'translate(' + r.x + ' ' + r.y + ')'}
                >
                  <circle
                    r="13"
                    fill="#305b65"
                    stroke="#fff0b0"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M5-5a7 7 0 1 0 1 8m-1-12v5h-5"
                    fill="none"
                    stroke="#fff2bb"
                    strokeWidth="2"
                  />
                  <circle r="44" fill="transparent" />
                </g>
              </g>
            )}
            {order.map((id) => (
              <PaintedTile
                key={id}
                tile={board[id]}
                active={!ready && id === s.selected}
                interactive={!ready}
              />
            ))}
            {first && (
              <g pointerEvents="none">
                <path
                  d={
                    'M' +
                    tile.x +
                    ' ' +
                    tile.y +
                    'Q179 150 ' +
                    (dest.x - 25) +
                    ' ' +
                    (dest.y - 12) +
                    'm-8-12 9 13-16 0'
                  }
                  stroke="#493e32"
                  strokeWidth="6"
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                <path
                  d={
                    'M' +
                    tile.x +
                    ' ' +
                    tile.y +
                    'Q179 150 ' +
                    (dest.x - 25) +
                    ' ' +
                    (dest.y - 12) +
                    'm-8-12 9 13-16 0'
                  }
                  stroke="#ffe690"
                  strokeWidth="2.7"
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </g>
            )}
          </>
        )}
      </svg>
      <div className="tan-tools">
        {s.gallery ? (
          <>
            <div className="tan-pair">
              {button('duck', c.duck, false, s.zoom === 'duck')}
              {button('boat', c.boat, false, s.zoom === 'boat')}
            </div>
            <div className="tan-pair">
              {s.zoom && button('both', c.both)}
              {button('replay', c.again)}
            </div>
          </>
        ) : ready ? (
          <div className="tan-pair">{button('parade', c.parade)}</div>
        ) : (
          <>
            <div className="tan-pair">
              {button(
                'duck',
                c.duck,
                s.kept.includes('duck'),
                s.figure === 'duck',
              )}
              {button(
                'boat',
                c.boat,
                s.kept.includes('boat'),
                s.figure === 'boat',
              )}
            </div>
            <div className="tan-palette" role="group" aria-label={c.pick}>
              {ids.map((k) => (
                <StoryButton
                  key={k}
                  press={() => choose(k)}
                  aria-label={c[k]}
                  title={c[k]}
                  aria-pressed={s.selected === k}
                  data-tan-pick={k}
                >
                  <Swatch id={k} stain={board[k].stain} />
                </StoryButton>
              ))}
            </div>
            <div className="tan-manipulate">
              {button('carry', c.carry)}
              {button('turn', c.turnButton)}
              {button('flip', c.flipButton, tile.id !== 'slant')}
              {button('stain', c.colour)}
            </div>
            <div className="tan-move">
              {['left', 'up', 'down', 'right'].map((id) =>
                button(id, c[id as 'left' | 'right' | 'up' | 'down']),
              )}
            </div>
            <div className="tan-manipulate">
              {button('park', c.park)}
              {button('undo', c.back, !s.previous[s.figure])}
              {button('keep', c.keep)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
