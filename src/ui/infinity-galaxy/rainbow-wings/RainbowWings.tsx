import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { wingCopy } from './copy';
import { Sample, WingArt } from './WingArt';
import {
  clamp,
  frontAt,
  opening,
  paperHeight,
  play,
  waterLine,
  type Ink,
  type Point,
  type Sheet,
} from './paper';
import workshop from './workshop.webp';
import garden from './garden.webp';
import './wings.css';
const icons = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  dot: 'm6 22 13-16 7 6-14 16-8 2Zm10-13 7 6M22 25a3 3 0 1 0 .1 0',
  undo: 'M6 13h12a8 8 0 0 1 0 16m-7-22-6 6 6 6',
  dip: 'M4 20h24l-3 9H7Zm7-16h10v13H11Z',
  deeper: 'M16 3v23m-8-8 8 8 8-8',
  shallower: 'M16 29V6m-8 8 8-8 8 8',
  soak: 'M12 3h8v20h-8ZM3 20q4-3 8 0t9 0 9 0',
  step: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Z',
  lift: 'M4 24q4-3 8 0t9 0 8 0M16 20V4m-7 7 7-7 7 7',
  resume: 'M4 24q4-3 8 0t9 0 8 0M16 3v16m-7-7 7 7 7-7',
  again: 'M8 3h16v26H8Zm4 5h8',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 28v-9a13 13 0 0 1 26 0v9m-19 0v-9a6 6 0 0 1 12 0v9M2 28h10m8 0h10',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
};
type Id = keyof typeof icons;
type Kind = 'mark' | 'carry' | 'depth' | 'lift' | 'resume' | Sheet | Ink;
type Grip = {
  id: number;
  kind: Kind;
  start: Point;
  depth: number;
  moved: boolean;
};
type E = PointerEvent<SVGSVGElement>;
export function RainbowWings({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(play, opening),
    [folded, setFolded] = useState<Record<Sheet, boolean>>({
      round: false,
      tail: false,
    }),
    [carry, setCarry] = useState<Point | null>(null);
  const scene = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null);
  const ui = wingCopy(locale),
    motion = useStoryMotion(),
    end = s.phase === 'garden',
    mark = s.phase === 'mark',
    both = !!s.earned.round && !!s.earned.tail;
  const wet = s.phase === 'wick' && frontAt(s.depth, s.time) < 154;
  useEffect(() => {
    if (!motion || !wet) return;
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now(),
        by = Math.floor((now - last) / 120);
      if (by > 0) {
        last += by * 120;
        act({ type: 'step', by });
      }
    }, 120);
    return () => window.clearInterval(timer);
  }, [motion, wet]);
  const nextId = end
    ? 'watch-round'
    : s.phase === 'kept'
      ? both
        ? 'show'
        : 'next'
      : s.phase === 'washed'
        ? 'again'
        : s.phase === 'paused'
          ? 'resume'
          : s.phase === 'wick'
            ? 'step'
            : null;
  useLayoutEffect(() => {
    if (nextId)
      root.current
        ?.querySelector<HTMLButtonElement>(
          '[data-wings-action="' + nextId + '"]',
        )
        ?.focus({ preventScroll: true });
    else scene.current?.focus({ preventScroll: true });
  }, [nextId, s.phase]);
  const toggle = (sheet: Sheet) =>
    setFolded((old) => ({ ...old, [sheet]: !old[sheet] }));
  const point = (e: E) => {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  };
  function painted(e: E): Sheet | Ink | null {
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    if (!hit || !e.currentTarget.contains(hit)) return null;
    const value =
      hit.closest('[data-wings-pen]')?.getAttribute('data-wings-pen') ??
      hit.closest('[data-wings-keepsake]')?.getAttribute('data-wings-keepsake');
    return value === 'round' ||
      value === 'tail' ||
      value === 'berry' ||
      value === 'leaf'
      ? value
      : null;
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const p = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!p || !scale) return;
    const picked = painted(e);
    let kind: Kind | null = null;
    if (end) kind = picked === 'round' || picked === 'tail' ? picked : null;
    else if (mark) {
      if (picked === 'berry' || picked === 'leaf') kind = picked;
      else if (
        Math.abs(p.x - 232) < Math.max(26, 22 / scale) &&
        p.y >= 80 &&
        p.y < 130
      )
        kind = 'carry';
      else if (
        Math.abs(p.x - 232) <= 55 &&
        p.y >= 277 - paperHeight &&
        p.y <= 280
      )
        kind = 'mark';
    } else if (
      Math.abs(p.x - 440) <= Math.max(55, 22 / scale) &&
      p.y > 38 &&
      p.y < waterLine + s.depth + 6
    ) {
      if (s.phase === 'dip') kind = 'depth';
      if (s.phase === 'wick') kind = 'lift';
      if (s.phase === 'paused') kind = 'resume';
    }
    if (!kind) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = {
      id: e.pointerId,
      kind,
      depth: s.depth,
      start: p,
      moved: false,
    };
  }
  function move(e: E, finish: boolean) {
    const g = grip.current,
      p = point(e);
    if (!g || g.id !== e.pointerId || !p) return;
    const dx = p.x - g.start.x,
      dy = p.y - g.start.y;
    g.moved ||=
      Math.hypot(dx, dy) * (e.currentTarget.getScreenCTM()?.a ?? 1) >= 2.5;
    if (g.kind === 'depth' && g.moved) {
      const depth = clamp(g.depth + dy, 0, 52);
      act(
        finish && depth > 0
          ? { type: 'soak', depth }
          : { type: 'depth', depth },
      );
    }
    if (g.kind === 'carry' && g.moved) setCarry({ x: dx, y: dy });
    if (!finish) return;
    grip.current = null;
    switch (g.kind) {
      case 'mark':
        if (Math.abs(p.x - 232) <= 55 && p.y >= 277 - paperHeight && p.y <= 281)
          act({ type: 'mark', p: { x: p.x - 232, y: 277 - p.y } });
        break;
      case 'berry':
      case 'leaf':
        if (painted(e) === g.kind) act({ type: 'ink', ink: g.kind });
        break;
      case 'carry':
        setCarry(null);
        if (g.moved && Math.abs(232 + dx - 440) <= 75) act({ type: 'dip' });
        break;
      case 'lift':
        if (dy < -10) act({ type: 'lift' });
        break;
      case 'resume':
        if (dy > 8 || !g.moved) act({ type: 'resume' });
        break;
      case 'round':
      case 'tail':
        if (painted(e) === g.kind) toggle(g.kind);
        break;
    }
  }
  function cancel(e: E) {
    const g = grip.current;
    if (g && g.id === e.pointerId) {
      grip.current = null;
      if (g.kind === 'depth') act({ type: 'depth', depth: g.depth });
      if (g.kind === 'carry') setCarry(null);
    }
  }
  const status = end
    ? ui.garden
    : s.phase === 'kept'
      ? both
        ? ui.ready
        : ui.kept
      : s.phase === 'washed'
        ? ui.washed
        : s.phase === 'paused'
          ? ui.paused
          : s.phase === 'wick'
            ? ui.wick
            : s.phase === 'dip'
              ? ui.dipHelp
              : s.needDot
                ? ui.needDot
                : s.drafts[s.sheet].length
                  ? ui.marked
                  : ui.mark;
  const action = (id: Id, press: () => void, text = false, lead = false) => (
    <StoryButton
      key={id}
      data-wings-action={id}
      aria-label={ui[id]}
      title={ui[id]}
      className={lead ? 'wings-lead' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{ui[id]}</span>}
    </StoryButton>
  );
  const sample = (
    name: Ink | Sheet,
    press: () => void,
    selected: boolean,
    disabled = false,
  ) => (
    <StoryButton
      key={name}
      data-wings-action={name}
      aria-label={ui[name]}
      title={ui[name]}
      aria-pressed={selected}
      disabled={disabled}
      press={press}
    >
      <Sample name={name} />
    </StoryButton>
  );
  return (
    <section
      className="asha-wings"
      ref={root}
      data-rainbow-wings=""
      data-wings-sheet={s.sheet}
      data-wings-phase={s.phase}
      data-wings-depth={s.depth}
      data-wings-time={s.time}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        {action('home', onHome)}
      </header>
      <div className="asha-bench">
        <img src={end ? garden : workshop} alt="" draggable={false} />
        <svg
          data-wings-scene=""
          viewBox="0 0 620 365"
          role="group"
          aria-label={end ? ui.garden : ui.scene}
          ref={scene}
          tabIndex={mark || s.phase === 'dip' ? 0 : -1}
          onPointerDown={down}
          onPointerMove={(e) => move(e, false)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (
              ![
                'ArrowUp',
                'ArrowDown',
                'ArrowLeft',
                'ArrowRight',
                'Enter',
                ' ',
              ].includes(e.key)
            )
              return;
            if (mark) {
              e.preventDefault();
              if (e.key === 'Enter' || e.key === ' ')
                act({ type: 'mark', p: s.cursor });
              else
                act({
                  type: 'cursor',
                  p: {
                    x:
                      s.cursor.x +
                      (e.key === 'ArrowRight'
                        ? 8
                        : e.key === 'ArrowLeft'
                          ? -8
                          : 0),
                    y:
                      s.cursor.y +
                      (e.key === 'ArrowUp'
                        ? 8
                        : e.key === 'ArrowDown'
                          ? -8
                          : 0),
                  },
                });
            } else if (s.phase === 'dip') {
              e.preventDefault();
              if (e.key === 'Enter' || e.key === ' ')
                act({ type: 'soak', depth: s.depth });
              else if (e.key === 'ArrowUp' || e.key === 'ArrowDown')
                act({
                  type: 'depth',
                  depth: s.depth + (e.key === 'ArrowDown' ? 8 : -8),
                });
            }
          }}
        >
          <WingArt s={s} folded={folded} carry={carry} />
        </svg>
      </div>
      <p className="asha-status" role="status">
        {status}
      </p>
      {mark && (
        <div className="asha-tools">
          <div>
            {(['round', 'tail'] as const).map((sheet) =>
              sample(
                sheet,
                () => act({ type: 'sheet', sheet }),
                s.sheet === sheet,
                !!s.earned[sheet],
              ),
            )}
          </div>
          <div>
            {(['berry', 'leaf'] as const).map((ink) =>
              sample(ink, () => act({ type: 'ink', ink }), s.ink === ink),
            )}
          </div>
          {action('undo', () => act({ type: 'undo' }))}
        </div>
      )}
      <div className="asha-actions">
        {mark ? (
          <>
            {action('dot', () => act({ type: 'mark', p: s.cursor }), true)}
            {action(
              'dip',
              () => act({ type: 'dip' }),
              true,
              !!s.drafts[s.sheet].length,
            )}
          </>
        ) : s.phase === 'dip' ? (
          <>
            {action('shallower', () =>
              act({ type: 'depth', depth: s.depth - 8 }),
            )}
            {action('deeper', () => act({ type: 'depth', depth: s.depth + 8 }))}
            {action(
              'soak',
              () => act({ type: 'soak', depth: s.depth }),
              true,
              true,
            )}
          </>
        ) : s.phase === 'wick' ? (
          <>
            {action('step', () => act({ type: 'step', by: 8 }), true)}
            {action('lift', () => act({ type: 'lift' }), true, true)}
          </>
        ) : s.phase === 'paused' ? (
          action('resume', () => act({ type: 'resume' }), true, true)
        ) : s.phase === 'washed' ? (
          action('again', () => act({ type: 'again' }), true, true)
        ) : s.phase === 'kept' ? (
          both ? (
            action('show', () => act({ type: 'show' }), true, true)
          ) : (
            action('next', () => act({ type: 'next' }), true, true)
          )
        ) : (
          <>
            {(['round', 'tail'] as const).map((sheet) => (
              <StoryButton
                key={sheet}
                data-wings-action={'watch-' + sheet}
                aria-pressed={!folded[sheet]}
                title={sheet === 'round' ? ui.watchRound : ui.watchTail}
                aria-label={sheet === 'round' ? ui.watchRound : ui.watchTail}
                press={() => toggle(sheet)}
              >
                <Sample name={sheet} />
              </StoryButton>
            ))}
            {action(
              'replay',
              () => {
                setFolded({ round: false, tail: false });
                act({ type: 'replay' });
              },
              true,
            )}
          </>
        )}
      </div>
    </section>
  );
}
