import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { clayCopy } from './copy';
import { Cutter, Face, Library, Pair, Rods } from './ClayArt';
import {
  TOP,
  coreAt,
  leftFace,
  rightFace,
  alignKnob,
  clamp,
  clearCut,
  colors,
  coreCenter,
  cutter,
  depthKnob,
  dist,
  editScale,
  fresh,
  pull,
  rodScale,
  setCore,
  setPlane,
  tiltCenter,
  tiltKnob,
  withdraw,
  type Gift,
  type Log,
  type P,
} from './clay';
import studio from './studio.webp';
import gardenArt from './garden.webp';
import './clay.css';
const gifts: Gift[] = ['ladybird', 'daisy'],
  badges = { ladybird: { x: 165, y: 287 }, daisy: { x: 432, y: 286 } };
const initial = () => ({ ladybird: fresh('ladybird'), daisy: fresh('daisy') });
type Hint =
  | 'start'
  | 'rodsHint'
  | 'scored'
  | 'plain'
  | 'revealed'
  | 'registered'
  | 'ready'
  | 'garden';
type Kind =
  | 'cutter'
  | 'cutter-left'
  | 'position'
  | 'tilt'
  | 'edit'
  | 'core'
  | 'depth'
  | 'slice'
  | Gift;
type Drag = {
  id: number;
  kind: Kind;
  start: P;
  anchor: P;
  original: Log;
  live: Log;
  initialMatch: number;
  nextMatch: number;
  hint: Hint;
  moved: boolean;
};
const hintFor = (l: Log): Hint =>
  l.phase === 'rods'
    ? 'rodsHint'
    : l.phase === 'slice'
      ? clearCut(l)
        ? 'revealed'
        : 'plain'
      : l.progress > TOP
        ? 'scored'
        : 'start';
const focusFor = (l: Log) =>
  l.phase === 'rods'
    ? 'next'
    : l.phase === 'slice'
      ? clearCut(l)
        ? 'keep'
        : 'edit'
      : 'pull';
type Item = [string, string, string, boolean?];
function Controls({
  rows,
  act,
  selected,
}: {
  rows: Item[][];
  act: (v: string) => void;
  selected: string;
}) {
  return (
    <div className="junia-controls">
      {rows.map((row, i) => (
        <div key={i}>
          {row.map(([k, label, icon, off]) => (
            <StoryButton
              key={k}
              data-clay-action={k}
              aria-label={label}
              aria-pressed={
                gifts.includes(k as Gift) ? k === selected : undefined
              }
              disabled={!!off}
              press={() => act(k)}
            >
              <span aria-hidden="true">{icon}</span>
              <b>{label}</b>
            </StoryButton>
          ))}
        </div>
      ))}
    </div>
  );
}
export function HiddenFlowerClay({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = clayCopy(locale),
    [logs, setLogs] = useState(initial),
    [gift, choose] = useState<Gift>('ladybird'),
    [kept, keep] = useState<Gift[]>([]),
    [garden, visit] = useState(false),
    [zoom, inspect] = useState<Gift | null>(null),
    [match, align] = useState(0),
    [hint, say] = useState<Hint>('start'),
    [held, holding] = useState(false),
    [radius, setRadius] = useState(44);
  const [past, history] = useState<Record<Gift, Log[]>>({
      ladybird: [],
      daisy: [],
    }),
    root = useRef<HTMLElement>(null),
    stage = useRef<SVGSVGElement>(null),
    drag = useRef<Drag | null>(null),
    focus = useRef('title');
  const l = logs[gift],
    view = zoom ? logs[zoom] : l,
    both = kept.length === 2,
    phase = garden ? 'garden' : both ? 'ready' : l.phase;
  const write = (a: Log) => setLogs((p) => ({ ...p, [gift]: a })),
    record = (a: Log) =>
      history((h) => ({ ...h, [gift]: [...h[gift].slice(-30), a] }));
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el) return;
    const measure = () => {
      const s = el.getScreenCTM()?.a;
      if (s) setRadius(23 / s);
    };
    measure();
    const ob = new ResizeObserver(measure);
    ob.observe(el);
    return () => ob.disconnect();
  }, []);
  useLayoutEffect(() => {
    const v = focus.current;
    if (!v) return;
    focus.current = '';
    root.current
      ?.querySelector<HTMLElement>(
        v === 'title' ? 'h2' : `[data-clay-action="${v}"]:not(:disabled)`,
      )
      ?.focus({ preventScroll: true });
  });
  function change(a: Log, to?: string) {
    if (a !== l) {
      record(l);
      write(a);
    }
    say(hintFor(a));
    if (to) focus.current = to;
  }
  function act(k: string) {
    if (drag.current) return;
    if (k === 'again') {
      setLogs(initial());
      choose('ladybird');
      keep([]);
      history({ ladybird: [], daisy: [] });
      visit(false);
      inspect(null);
      align(0);
      say('start');
      focus.current = 'pull';
      return;
    }
    if (k === 'ladybird' || k === 'daisy') {
      if (garden) {
        inspect(k);
        align(0);
        say('revealed');
        focus.current = 'match';
      } else if (!kept.includes(k)) {
        choose(k);
        align(0);
        say(hintFor(logs[k]));
        focus.current = focusFor(logs[k]);
      }
      return;
    }
    if (k === 'match' || k === 'apart') {
      const m = k === 'match' ? 1 : 0;
      align(m);
      say(clearCut(view) ? (m ? 'registered' : 'revealed') : 'plain');
      focus.current = m ? 'apart' : 'match';
      return;
    }
    if (k === 'both' && garden) {
      focus.current = zoom ?? kept[0] ?? 'ladybird';
      inspect(null);
      align(0);
      say('garden');
      return;
    }
    if (k === 'show' && both) {
      visit(true);
      say('garden');
      focus.current = kept[0] ?? 'ladybird';
      return;
    }
    if (garden || both) return;
    if (k === 'undo') {
      const a = past[gift].at(-1);
      if (a) {
        history((h) => ({ ...h, [gift]: h[gift].slice(0, -1) }));
        write(a);
        align(0);
        say(hintFor(a));
        focus.current = focusFor(a);
      }
      return;
    }
    if (k === 'edit' || k === 'lift') {
      change(withdraw(l), 'pull');
      align(0);
      return;
    }
    if (k === 'keep' && l.phase === 'slice' && clearCut(l)) {
      const seen = [...kept, gift];
      keep(seen);
      align(0);
      if (seen.length === 2) {
        say('ready');
        focus.current = 'show';
      } else {
        const other = gift === 'ladybird' ? 'daisy' : 'ladybird';
        choose(other);
        say(hintFor(logs[other]));
        focus.current = focusFor(logs[other]);
      }
      return;
    }
    if (l.phase === 'cut') {
      if (k === 'rods' && l.progress === TOP) {
        change({ ...l, phase: 'rods' }, 'next');
        return;
      }
      if (k === 'pull') {
        const a = pull(l, l.progress + 48);
        change(a, focusFor(a));
        return;
      }
      const a = setPlane(
        l,
        l.depth + (k === 'near' ? -12 : k === 'far' ? 12 : 0),
        l.tilt + (k === 'tiltL' ? -0.14 : k === 'tiltR' ? 0.14 : 0),
      );
      change(a);
      return;
    }
    if (l.phase === 'rods') {
      if (k === 'cut') {
        change({ ...l, phase: 'cut' }, 'pull');
        return;
      }
      if (k === 'next') {
        write({ ...l, selected: (l.selected + 1) % l.cores.length });
        return;
      }
      const core = coreAt(l);
      if (k === 'ink')
        change(
          setCore(l, {
            ink:
              colors[
                (colors.findIndex((ink) => ink === core.ink) + 1) %
                  colors.length
              ] ?? colors[0],
          }),
        );
      if (k === 'short' || k === 'long')
        change(setCore(l, { length: core.length + (k === 'long' ? 8 : -8) }));
      if (['left', 'right', 'up', 'down'].includes(k))
        change(
          setCore(l, {
            x: core.x + (k === 'left' ? -4 : k === 'right' ? 4 : 0),
            y: core.y + (k === 'up' ? -4 : k === 'down' ? 4 : 0),
          }),
        );
    }
  }
  const world = (e: PointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    const screen = new DOMPoint(e.clientX, e.clientY);
    const p = m ? screen.matrixTransform(m.inverse()) : screen;
    return { x: p.x, y: p.y };
  };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (drag.current || e.button !== 0) return;
    const el = (e.target as Element).closest<SVGElement>('[data-clay-grip]');
    if (!el) return;
    let kind = el.dataset.clayGrip as Kind;
    const p = world(e);
    if (l.phase === 'cut' && !garden && !both) {
      const candidates: { kind: Kind; p: P; r: number }[] = [
        { kind: 'cutter', p: cutter(l), r: radius },
        { kind: 'cutter-left', p: cutter(l, -1), r: radius },
      ];
      if (l.progress === TOP)
        candidates.push(
          { kind: 'edit', p: { x: 244, y: 226 }, r: Math.max(radius, 31) },
          { kind: 'position', p: alignKnob(l), r: radius },
          { kind: 'tilt', p: tiltKnob(l), r: radius },
        );
      const hit = candidates
        .filter((v) => dist(v.p, p) <= v.r + 0.5)
        .sort((a, b) => dist(a.p, p) - dist(b.p, p))[0];
      if (hit) kind = hit.kind;
    }
    let target = l,
      anchor = p;
    if (kind === 'core') {
      const n = l.cores.reduce(
        (best, c) =>
          dist(coreCenter(c), p) < dist(coreCenter(best), p) ? c : best,
        coreAt(l, 0),
      );
      target = { ...l, selected: n.id };
      write(target);
      anchor = { x: n.x, y: n.y };
    }
    if (kind === 'depth') anchor = { x: coreAt(l).length, y: 0 };
    drag.current = {
      id: e.pointerId,
      kind,
      start: p,
      anchor,
      original: l,
      live: target,
      initialMatch: match,
      nextMatch: match,
      hint,
      moved: false,
    };
    holding(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = world(e),
      dx = p.x - g.start.x,
      dy = p.y - g.start.y;
    if (Math.hypot(dx, dy) > 1.2) g.moved = true;
    if (!g.moved) return;
    let a = g.original;
    if (g.kind === 'cutter' || g.kind === 'cutter-left')
      a =
        g.live.phase === 'slice'
          ? g.live
          : pull(a, g.original.progress + dy / 1.38);
    else if (g.kind === 'position')
      a = setPlane(a, g.original.depth + dx / 1.54, a.tilt);
    else if (g.kind === 'tilt') {
      const k = tiltKnob(a);
      a = setPlane(
        a,
        a.depth,
        (tiltCenter.y - (k.y + dy)) / Math.max(1, k.x + dx - tiltCenter.x),
      );
    } else if (g.kind === 'core') {
      a = setCore(g.live, {
        x: g.anchor.x + dx / editScale,
        y: g.anchor.y + dy / editScale,
      });
    } else if (g.kind === 'depth')
      a = setCore(a, { length: g.anchor.x + dx / rodScale });
    else if (g.kind === 'slice') {
      g.nextMatch = clamp(
        g.initialMatch + dx / (rightFace.x - leftFace.x),
        0,
        1,
      );
      align(g.nextMatch);
      return;
    } else return;
    g.live = a;
    write(a);
    say(hintFor(a));
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    drag.current = null;
    holding(false);
    if (stage.current?.hasPointerCapture(e.pointerId))
      stage.current.releasePointerCapture(e.pointerId);
    if (cancel) {
      write(g.original);
      align(g.initialMatch);
      say(g.hint);
      return;
    }
    if (g.kind === 'edit') {
      if (!g.moved) act('rods');
      return;
    }
    if (g.kind === 'ladybird' || g.kind === 'daisy') {
      if (!g.moved) act(g.kind);
      return;
    }
    if (g.kind === 'slice') {
      const m = g.moved ? g.nextMatch : g.initialMatch >= 0.96 ? 0 : 1;
      align(m >= 0.89 ? 1 : m <= 0.11 ? 0 : m);
      say(clearCut(view) ? (m >= 0.89 ? 'registered' : 'revealed') : 'plain');
      focus.current = m >= 0.89 ? 'apart' : 'match';
      return;
    }
    if (g.moved) {
      record(g.original);
      if (g.live.phase === 'slice') focus.current = focusFor(g.live);
    }
  }
  const hit = (k: Kind, p: P, r = radius, i?: number) => (
    <circle
      key={i ?? k}
      data-clay-grip={k}
      data-core-id={i}
      cx={p.x}
      cy={p.y}
      r={Math.max(radius, r)}
      fill="transparent"
      cursor={k === 'edit' || gifts.includes(k as Gift) ? 'pointer' : 'grab'}
    />
  );
  const pict = (k: string, label: string, icon: string, off = false): Item => [
    k,
    label,
    icon,
    off,
  ];
  const chooseRow: Item[] = [
    pict('ladybird', c.ladybird, '🐞', !garden && kept.includes('ladybird')),
    pict('daisy', c.daisy, '✿', !garden && kept.includes('daisy')),
  ];
  const rows: Item[][] = [];
  if (!garden && !both) {
    rows.push([...chooseRow, pict('undo', c.undo, '↶', !past[gift].length)]);
    if (l.phase === 'cut') {
      rows.push([
        pict('pull', c.pull, '⇣'),
        pict('lift', c.lift, '⇡', l.progress === TOP),
        pict('rods', c.rods, '●●', l.progress !== TOP),
      ]);
      rows.push([
        pict('near', c.near, '◀', l.progress !== TOP),
        pict('far', c.far, '▶', l.progress !== TOP),
        pict('tiltL', c.tiltL, '↶', l.progress !== TOP),
        pict('tiltR', c.tiltR, '↷', l.progress !== TOP),
      ]);
    }
    if (l.phase === 'rods') {
      rows.push(
        [
          pict('next', c.next, '◉'),
          pict('ink', c.ink, '🎨'),
          pict('cut', c.cut, '⌣'),
        ],
        [pict('short', c.short, '↤'), pict('long', c.long, '↦')],
        [
          pict('left', c.left, '←'),
          pict('up', c.up, '↑'),
          pict('down', c.down, '↓'),
          pict('right', c.right, '→'),
        ],
      );
    }
    if (l.phase === 'slice') {
      rows.push([
        pict('edit', c.edit, '↶'),
        pict(
          match >= 0.89 ? 'apart' : 'match',
          match >= 0.89 ? c.apart : c.match,
          match >= 0.89 ? '⇆' : '⇥',
        ),
        pict('keep', c.keep, '♡', !clearCut(l)),
      ]);
    }
  } else if (!garden) rows.push([pict('show', c.show, '☀')]);
  else if (zoom)
    rows.push([
      pict(
        match >= 0.89 ? 'apart' : 'match',
        match >= 0.89 ? c.apart : c.match,
        '⇆',
      ),
      pict('both', c.both, '◉'),
    ]);
  else rows.push(chooseRow, [pict('again', c.again, '↶')]);
  return (
    <section
      className="junia"
      ref={root}
      data-clay-root=""
      data-phase={phase}
      data-gift={gift}
      data-depth={view.depth}
      data-tilt={view.tilt}
      data-progress={view.progress}
      data-selected={view.selected}
      data-zoom={zoom ?? ''}
      data-result={hint}
      lang={locale}
    >
      <header>
        <h2 tabIndex={-1}>{c.title}</h2>
        <StoryButton data-clay-action="home" aria-label={c.home} press={onHome}>
          ⌂
        </StoryButton>
      </header>
      <p role="status">{c[hint]}</p>
      <svg
        ref={stage}
        data-clay-stage=""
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
          href={(garden || both) && !zoom ? gardenArt : studio}
          width="600"
          height="400"
        />
        <g aria-hidden="true">
          {view.cores.map((core) => (
            <g
              key={core.id}
              data-clay-core={core.id}
              data-x={core.x}
              data-y={core.y}
              data-angle={core.angle}
              data-length={core.length}
              data-a={core.a}
              data-b={core.b}
              data-ink={core.ink}
            />
          ))}
        </g>
        {phase === 'cut' && (
          <>
            <Cutter l={l} active={held} />
            {l.progress === TOP && (
              <>
                {hit('edit', { x: 244, y: 226 }, 37)}
                {hit('position', alignKnob(l))}
                {hit('tilt', tiltKnob(l))}
              </>
            )}
            {hit('cutter-left', cutter(l, -1))}
            {hit('cutter', cutter(l))}
          </>
        )}
        {phase === 'rods' && (
          <>
            <Rods l={l} active={held} />
            {l.cores.map((core) =>
              hit('core', coreCenter(core), radius, core.id),
            )}
            {hit('depth', depthKnob(coreAt(l)))}
          </>
        )}
        {(phase === 'slice' || (garden && zoom)) && (
          <>
            <Pair l={view} offset={match} />
            {hit(
              'slice',
              {
                x: leftFace.x + (rightFace.x - leftFace.x) * match,
                y: leftFace.y,
              },
              66,
            )}
          </>
        )}
        {(both || garden) &&
          !zoom &&
          kept.map((f) => {
            const a = logs[f],
              p = badges[f];
            return (
              <g
                key={f}
                data-clay-display={f}
                data-depth={a.depth}
                data-tilt={a.tilt}
              >
                <g transform={`translate(${p.x} ${p.y})`}>
                  <path
                    d="M-25-49Q0-84 25-49"
                    fill="none"
                    stroke="#dac49d"
                    strokeWidth="3"
                  />
                  <g transform="scale(-1.48 1.48)">
                    <Face l={a} side="slice" />
                  </g>
                </g>
                {garden && hit(f, p, 65)}
              </g>
            );
          })}
      </svg>
      <Controls rows={rows} act={act} selected={garden ? (zoom ?? '') : gift} />
    </section>
  );
}
