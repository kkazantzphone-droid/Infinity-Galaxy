import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  collar,
  fresh,
  hang,
  move,
  pieces,
  seam,
  tilt,
  tint,
  unreflect,
  type Face,
  type Kit,
  type Piece,
  type Point,
} from './glass';
import { Rosette } from './Rosette';
import { cuts } from './pictures';
import wood from './workbench.webp';
import house from './conservatory.webp';
import { scopeCopy } from './copy';
import './scope.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  up: 'M16 28V4m-8 9 8-9 8 9',
  down: 'M16 4v24m-8-9 8 9 8-9',
  in: 'M28 16H4m9-8-9 8 9 8',
  out: 'M4 16h24m-9-8 9 8-9 8',
  turn: 'M6 19a10 10 0 1 1 7 6M4 9l2 11 10-3',
  collar: 'M16 2l12 7v14l-12 7-12-7V9Zm0 4v10l10 6m-10-6L6 22',
  tint: 'M3 22 17 4l12 18-12 6Z',
  hang: 'M3 13 16 3l13 10M6 14h20v14H6Z',
  zoom: 'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-1 6 9 9',
  again: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
};
type Tool = keyof typeof paths;
function Icon({ kind }: { kind: Tool }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[kind]}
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
type Drag = {
  id: number;
  piece: 'shard' | 'rim' | 'window';
  i: Piece;
  k: number;
  before: Kit;
  live: Kit;
  origin: Point;
  travel: number;
  angle: number;
  beforeSpin: number;
  spun: number;
};
const middle = { x: 125, y: 82 };
const local = (e: E) => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
};
const angle = (p: Point, c: Point) =>
  (Math.atan2(p.y - c.y, p.x - c.x) * 180) / Math.PI;
const wrap = (deg: number) => ((deg % 360) + 360) % 360;
export function GlassKaleidoscope({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(fresh),
    [which, choose] = useState<Face>(0),
    [zoom, enlarge] = useState(false),
    [spins, spin] = useState<[number, number]>([0, 0]);
  const root = useRef<HTMLElement>(null),
    drag = useRef<Drag | null>(null),
    w = scopeCopy(locale);
  const done = s.kept.length === 2,
    closing = seam(s.pattern),
    active = s.pattern.glass[s.active];
  useLayoutEffect(() => {
    const r = root.current;
    if (r && !r.closest('dialog')?.contains(document.activeElement))
      (
        r.querySelector<HTMLButtonElement>(
          '[data-scope-action="sun"],[data-scope-action="up"]',
        ) ?? r.querySelector('button')
      )?.focus({ preventScroll: true });
  }, [done, s.face]);
  const windowFrame = (i: Face) =>
    zoom
      ? { x: 125, y: 83, scale: 0.98 }
      : { x: i === 0 ? 62 : 188, y: 83, scale: 0.75 };
  const turnWindow = (i: Face, value: number) =>
    spin((old) => {
      const next: [number, number] = [...old];
      next[i] = wrap(value);
      return next;
    });
  function down(e: E) {
    if (drag.current || !e.isPrimary || e.button !== 0) return;
    const node = e.target as Element;
    const shard = node.closest('[data-scope-grip]'),
      rim = node.closest('[data-scope-collar]'),
      win = node.closest('[data-scope-window]');
    if (!win && !shard && !rim) return;
    const p = local(e),
      i = Number(
        win?.getAttribute('data-scope-window') ??
          shard?.getAttribute('data-scope-grip') ??
          s.active,
      ) as Piece;
    e.preventDefault();
    drag.current = {
      id: e.pointerId,
      piece: win ? 'window' : shard ? 'shard' : 'rim',
      i,
      k: Number(shard?.getAttribute('data-scope-copy') ?? 0),
      before: s,
      live: s,
      origin: p,
      travel: 0,
      angle: angle(p, win ? windowFrame(i) : middle),
      beforeSpin: spins[i],
      spun: spins[i],
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function change(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = local(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y;
    g.travel = Math.max(g.travel, Math.hypot(dx, dy));
    if (g.travel < 1.6) return;
    if (g.piece === 'shard') {
      const d = unreflect({ x: dx, y: dy }, g.k, g.before.pattern.sectors),
        source = g.before.pattern.glass[g.i];
      g.live = move(g.before, g.i, { x: source.x + d.x, y: source.y + d.y });
      set(g.live);
    } else if (g.piece === 'rim') {
      const delta = wrap(angle(p, middle) - g.angle + 180) - 180;
      g.live = Math.abs(delta) >= 12 ? collar(g.before) : g.before;
      set(g.live);
    } else {
      const delta = wrap(angle(p, windowFrame(g.i)) - g.angle + 180) - 180;
      g.spun = g.beforeSpin + delta;
      turnWindow(g.i, g.spun);
    }
  }
  function up(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    change(e);
    drag.current = null;
    if (g.piece === 'window' && g.travel < 4) {
      const ended = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('[data-scope-window]');
      if (ended?.getAttribute('data-scope-window') === String(g.i)) {
        choose(g.i);
        enlarge(true);
      }
    } else if (g.piece === 'rim' && g.travel < 3) set(collar(g.before));
    else if (g.piece === 'shard' && g.travel < 2)
      set({ ...g.before, active: g.i });
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel(e: E) {
    const g = drag.current;
    if (g?.id === e.pointerId) {
      drag.current = null;
      if (g.piece === 'window') turnWindow(g.i, g.beforeSpin);
      else set(g.before);
    }
  }
  const shift = (dx: number, dy: number) =>
    set(move(s, s.active, { x: active.x + dx, y: active.y + dy }));
  const btn = (
    name: string,
    label: string,
    fn: () => void,
    icon?: Tool,
    image?: string,
    show = false,
    pressed?: boolean,
    cue = false,
  ) => (
    <StoryButton
      key={name}
      data-scope-action={name}
      data-scope-cue={cue}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      press={fn}
    >
      {icon && <Icon kind={icon} />} {image && <img alt="" src={image} />}{' '}
      {show && <span>{label}</span>}
    </StoryButton>
  );
  const hints = [w.start, w.move, w.gap, w.joined, w.collar, w.turn, w.garden];
  return (
    <section
      ref={root}
      className="scope-story"
      data-scope-board=""
      data-scope-face={s.face}
      data-scope-active={s.active}
      data-scope-hint={s.hint}
      data-scope-done={done}
      data-scope-zoom={zoom}
      data-scope-which={which}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !done &&
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          shift(
            e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0,
            e.key === 'ArrowDown' ? 6 : e.key === 'ArrowUp' ? -6 : 0,
          );
        }
      }}
    >
      <header>
        <h2>{done ? w.ending : w.title}</h2>
        {btn('home', w.home, onHome, 'home')}
      </header>
      <svg
        data-scope-field=""
        className="scope-stage"
        role="img"
        aria-label={w.scene}
        viewBox="0 0 250 164"
        onPointerDown={down}
        onPointerMove={change}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <image
          href={done ? house : wood}
          x="0"
          y="0"
          width="250"
          height="164"
          preserveAspectRatio="xMidYMid slice"
        />
        {done ? (
          s.kept.map((pattern, i) => {
            const idx = i as Face;
            if (zoom && which !== idx) return null;
            const c = windowFrame(idx);
            return (
              <g key={i} data-scope-window={idx}>
                <path
                  d={`M${c.x} 0v${c.y - 74 * c.scale}`}
                  stroke="#8a6939"
                  strokeWidth="1.7"
                />
                <g transform={`translate(${c.x} ${c.y}) scale(${c.scale})`}>
                  <Rosette pattern={pattern} spin={spins[idx]} />
                </g>
              </g>
            );
          })
        ) : (
          <g transform={`translate(${middle.x} ${middle.y})`}>
            <Rosette pattern={s.pattern} editable active={s.active} />
          </g>
        )}
      </svg>
      <div className="scope-controls">
        {done ? (
          <>
            <div>
              {pieces.map((i) =>
                btn(
                  i ? 'second' : 'first',
                  i ? w.second : w.first,
                  () => choose(i),
                  undefined,
                  cuts[i ? 'wing' : 'petal'],
                  false,
                  which === i,
                ),
              )}
              {btn(
                'zoom',
                zoom ? w.both : w.zoom,
                () => enlarge(!zoom),
                'zoom',
              )}
              {btn(
                'sun',
                w.sun,
                () => turnWindow(which, spins[which] + 15),
                'turn',
              )}
            </div>
            <div>
              {btn(
                'again',
                w.again,
                () => {
                  set(fresh());
                  choose(0);
                  spin([0, 0]);
                  enlarge(false);
                },
                'again',
                undefined,
                true,
              )}
            </div>
          </>
        ) : (
          <>
            <div>
              {btn('in', w.in, () => shift(-6, 0), 'in')}
              {btn('out', w.out, () => shift(6, 0), 'out')}
              {btn(
                'up',
                w.up,
                () => shift(0, -7),
                'up',
                undefined,
                false,
                undefined,
                !closing.joined && s.active === 0 && closing.side < 0,
              )}
              {btn(
                'down',
                w.down,
                () => shift(0, 7),
                'down',
                undefined,
                false,
                undefined,
                !closing.joined && s.active === 0 && closing.side > 0,
              )}
            </div>
            <div>
              {pieces.map((i) =>
                btn(
                  'piece' + i,
                  i ? w.accent : w.main,
                  () => set({ ...s, active: i }),
                  undefined,
                  cuts[s.pattern.glass[i].cut],
                  false,
                  s.active === i,
                ),
              )}
              {btn('turn', w.rotate, () => set(tilt(s, s.active, 1)), 'turn')}
              {btn(
                'collar',
                s.pattern.sectors === 6 ? w.collar8 : w.collar6,
                () => set(collar(s)),
                'collar',
              )}
              {btn('tint', w.colour, () => set(tint(s)), 'tint')}
            </div>
            <div>
              {btn(
                'hang',
                w.hang,
                () => set(hang(s)),
                'hang',
                undefined,
                true,
                undefined,
                closing.joined,
              )}
            </div>
          </>
        )}
      </div>
      <div className="scope-hint">
        <p role="status">{done ? w.garden : w[s.hint]}</p>
        {hints.map((v) => (
          <p aria-hidden="true" key={v}>
            {v}
          </p>
        ))}
      </div>
    </section>
  );
}
