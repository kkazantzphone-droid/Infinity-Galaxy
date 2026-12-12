import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  clamp,
  fresh,
  join,
  nearestOnLine,
  pullPaper,
  ready,
  rings,
  rollWheel,
  stamp,
  turnEnd,
  unroll,
  type Motif,
  type Paper,
  type Side,
} from './loops';
import { garlandCopy } from './copy';
import { PaperScene } from './PaperScene';
import './garlands.css';
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  flip: 'M3 21l8-12 11 7 7-5-8 14-9-10zm15-17q11 0 11 10m-5-4 5 4 2-6',
  seal: 'm3 17 12-6 10 10-12 6Zm12-6 5-7 9 10-4 7',
  wheel: 'M4 23q-1-18 12-18 14 0 13 18Zm12-17v17m-6-10h1m9 3h1',
  tug: 'M13 16H2l6-6m-6 6 6 6m12-6h10l-6-6m6 6-6 6',
  relax: 'M2 16h10l-5-5m5 5-5 5m23-5H20l5-5m-5 5 5 5',
  unroll: 'M4 24h24m-20-5q-8-10 3-13 9-1 6 5-1 3-5 3',
  colour: 'M3 8q13-7 26 1L4 25q12-7 25 0',
  flower: 'M16 12q-10-12-10-2-9 5 2 9-2 12 7 4 9 10 10-2 12-2 4-9 0-10-13 0Z',
  star: 'm16 2 4 9 10 2-7 6 1 11-8-5-9 5 2-11-8-6 11-2Z',
  keep: 'M4 17l8 9L29 6',
  again: 'M5 17a11 11 0 1 1 5 9M3 7l2 11 9-3',
  before: 'M7 6v20m20-20L13 16l14 10Z',
  after: 'M25 6v20M5 6l14 10-14 10Z',
};
const hints = [
  'start',
  'second',
  'marked',
  'seam',
  'cutting',
  'apart',
  'two',
  'one',
  'retryTwo',
  'retryOne',
  'choose',
] as const;
type Tool = 'tip' | 'wheel' | 'tug' | 'seal';
interface Hand {
  id: number;
  tool: Tool;
  inverse: DOMMatrix;
  origin: DOMPoint;
  start: Paper;
  live: Paper;
  dist: number;
}
export function PaperLoopGarlands({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = garlandCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [s, set] = useState(() => fresh()),
    [album, save] = useState<Paper[]>([]),
    [index, pick] = useState(0),
    [ink, chooseInk] = useState<Motif>('flower');
  const [rolling, setRolling] = useState(false);
  const done = album.length === 2,
    second = done ? index === 1 : album.length === 1,
    components = rings(s),
    correct = ready(s, second);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-loop-picture]' : '[data-loop-action="flip"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, album.length]);
  function ordinary(k: Tool) {
    if (k === 'seal') set((t) => join(t));
    if (k === 'tip') set((t) => turnEnd(t));
    if (k === 'wheel') set((t) => rollWheel(t, 1 / 8));
    if (k === 'tug')
      set((t) => pullPaper(t, t.pull < 0.75 ? Math.min(1, t.pull + 0.5) : 0.2));
  }
  function point(e: PointerEvent<SVGGElement>, inv: DOMMatrix) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(inv);
  }
  function down(tool: Tool) {
    return (e: PointerEvent<SVGGElement>) => {
      if (e.button !== 0 || hand.current) return;
      const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
      if (!m) return;
      const inverse = m.inverse();
      hand.current = {
        id: e.pointerId,
        tool,
        start: s,
        live: s,
        inverse,
        origin: point(e, inverse),
        dist: 0,
      };
      if (tool === 'wheel') setRolling(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    const p = point(e, h.inverse),
      dx = p.x - h.origin.x,
      dy = p.y - h.origin.y;
    h.dist = Math.max(h.dist, Math.hypot(dx, dy));
    if (h.dist < 3) return;
    if (h.tool === 'seal') return;
    if (h.tool === 'tip')
      h.live =
        Math.abs(dy) > 18 || Math.abs(dx) > 30 ? turnEnd(h.start) : h.start;
    else if (h.tool === 'wheel') {
      const t = nearestOnLine(h.start, p.x, p.y, h.live.cut);
      h.live = rollWheel(h.start, Math.max(h.start.cut, t) - h.start.cut);
    } else h.live = pullPaper(h.start, clamp(h.start.pull + dx / 110));
    set(h.live);
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (h.dist < 3) ordinary(h.tool);
    setRolling(false);
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      set(h.start);
      setRolling(false);
    }
  }
  function mark(m: Motif) {
    chooseInk(m);
    const i = s.marks.length;
    set(stamp(s, (((i * 3 + 1) % 13) + 0.5) / 13, i % 2 === 0 ? -1 : 1, m));
  }
  function keep() {
    if (done || !correct) return;
    const next = [...album, s];
    save(next);
    if (next.length === 1) set(fresh(true));
    else {
      pick(0);
      set(next[0] ?? s);
    }
  }
  function reset() {
    save([]);
    set(fresh());
    pick(0);
    chooseInk('flower');
  }
  function btn(k: keyof typeof icons, act: () => void, disabled = false) {
    return (
      <StoryButton
        data-loop-action={k}
        aria-label={c[k]}
        title={c[k]}
        disabled={disabled}
        press={act}
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d={icons[k]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </StoryButton>
    );
  }
  const hint = done
    ? 'choose'
    : !s.joined
      ? s.marks.length > 2
        ? 'marked'
        : second
          ? 'second'
          : 'start'
      : s.cut === 0
        ? 'seam'
        : s.cut < 1
          ? 'cutting'
          : s.pull < 0.38
            ? 'apart'
            : correct
              ? second
                ? 'one'
                : 'two'
              : s.half
                ? 'retryOne'
                : 'retryTwo';
  return (
    <section
      className="jutta-garlands"
      ref={root}
      data-loop-story=""
      data-loop-stage={album.length}
      data-loop-twist={s.half}
      data-loop-joined={s.joined}
      data-loop-cut={s.cut}
      data-loop-pull={s.pull}
      data-loop-ring-count={components.length}
      data-loop-blue={s.blue}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {btn('home', onHome)}
      </header>
      {done && (
        <div className="jutta-gallery">
          {album.map((item, i) => (
            <StoryButton
              key={i}
              data-loop-picture={i}
              aria-pressed={i === index}
              press={() => {
                pick(i);
                set(item);
              }}
            >
              <svg viewBox="0 0 50 32" aria-hidden="true">
                {i ? (
                  <ellipse
                    cx="25"
                    cy="16"
                    rx="21"
                    ry="10"
                    fill="none"
                    stroke="#9cd5c7"
                    strokeWidth="5"
                  />
                ) : (
                  <g fill="none" stroke="#f0ad70" strokeWidth="4">
                    <ellipse cx="13" cy="16" rx="10" ry="11" />
                    <ellipse cx="37" cy="16" rx="10" ry="11" />
                  </g>
                )}
              </svg>
              {i ? c.arch : c.hooks}
            </StoryButton>
          ))}
        </div>
      )}
      <PaperScene
        s={s}
        second={second}
        preview={done}
        rolling={rolling}
        label={c.scene}
        names={{ tip: c.flip, seal: c.seal, wheel: c.wheel, tug: c.tug }}
        onStep={ordinary}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
        onStamp={(u: number, side: Side) => set(stamp(s, u, side, ink))}
      />
      <div className="jutta-actions">
        {done ? (
          <>
            {btn('before', () => {
              const kept = album[index];
              if (kept) set({ ...kept, cut: 0, pull: 0 });
            })}
            {btn('after', () => {
              const kept = album[index];
              if (kept) set(kept);
            })}
            {btn('again', reset)}
          </>
        ) : (
          <>
            {!s.joined ? (
              <>
                {btn('flip', () => ordinary('tip'))}
                {btn('flower', () => mark('flower'))}
                {btn('star', () => mark('star'))}
                {btn('colour', () => set({ ...s, blue: !s.blue }))}
                {btn('seal', () => set(join(s)))}
              </>
            ) : (
              <>
                {s.cut < 1 ? (
                  btn('wheel', () => ordinary('wheel'))
                ) : (
                  <>
                    {btn('tug', () => set(pullPaper(s, s.pull + 0.5)))}
                    {btn('relax', () => set(pullPaper(s, s.pull - 0.5)))}
                  </>
                )}
                {btn('unroll', () => set(unroll(s)))}
                {btn('keep', keep, !correct)}
              </>
            )}
          </>
        )}
      </div>
      <div className="jutta-hint">
        {hints.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[hint]}</p>
      </div>
    </section>
  );
}
