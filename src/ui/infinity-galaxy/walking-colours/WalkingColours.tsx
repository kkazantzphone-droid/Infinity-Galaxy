import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  advance,
  blank,
  blend,
  canHang,
  clamp,
  contact,
  depth,
  dry,
  editable,
  enough,
  inks,
  limit,
  mixInk,
  moveClip,
  paperHeight,
  paperX,
  stamp,
  travel,
  water,
  type Ink,
  type Strip,
  type Spot,
} from './paper';
import {
  Arrow,
  Emblem,
  Hit,
  Palette,
  PaperClip,
  Ribbon,
  WaterJar,
} from './Ribbon';
import { walkingCopy } from './copy';
import studio from './studio.webp';
import gate from './gate.webp';
import './walking-colours.css';
type Grip = 'clip' | 'spot' | 'mix';
const kinds = ['berry', 'leaf'] as const;
const gates = [258, 421];
const terminal = (s: Strip) =>
  s.washed
    ? 'washed'
    : contact(s)
      ? 'wick'
      : s.front
        ? 'paused'
        : s.spot
          ? 'placed'
          : 'ink';
function Control({
  id,
  label,
  icon,
  press,
  disabled = false,
  lit = false,
}: {
  id: string;
  label: string;
  icon: string;
  press: () => void;
  disabled?: boolean;
  lit?: boolean;
}) {
  return (
    <StoryButton
      data-walk-action={id}
      aria-label={label}
      disabled={disabled}
      className={lit ? 'lit' : ''}
      press={press}
    >
      <b aria-hidden="true">{icon}</b>
      <span>{label}</span>
    </StoryButton>
  );
}
export function WalkingColours({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = walkingCopy(locale),
    motion = useStoryMotion();
  const [s, draw] = useState(() => blank('berry')),
    live = useRef(s),
    [saved, setSaved] = useState<Strip[]>([]),
    [finished, show] = useState(false),
    [mark, setMark] = useState(38),
    [early, setEarly] = useState(false);
  const [watch, setWatch] = useState<{ ink: Ink; front: number } | null>(null),
    [clipHand, setClipHand] = useState(false);
  const head = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null),
    focus = useRef<string | null>(null),
    frame = useRef(0);
  const drag = useRef<{
    id: number;
    grip: Grip;
    before: Strip;
    y: number;
  } | null>(null);
  const full = saved.length === 2,
    phase = terminal(s),
    active = contact(s) && !s.washed && s.front < limit && !full && !finished;
  const note = finished
    ? 'ending'
    : full
      ? 'both'
      : s.washed
        ? 'wash'
        : early
          ? 'early'
          : contact(s)
            ? enough(s)
              ? 'enough'
              : 'growing'
            : s.front
              ? canHang(s)
                ? 'good'
                : 'paused'
              : s.spot
                ? 'placed'
                : saved.length
                  ? 'next'
                  : 'first';
  function set(v: Strip) {
    live.current = v;
    draw(v);
  }
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [finished]);
  useLayoutEffect(() => {
    if (focus.current) {
      section.current
        ?.querySelector<HTMLElement>(
          '[data-walk-action="' + focus.current + '"]',
        )
        ?.focus({ preventScroll: true });
      focus.current = null;
    }
  });
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => {
    if (!active || !motion) return;
    let id = 0,
      last = performance.now();
    function tick(now: number) {
      const dt = Math.min(0.09, Math.max(0, (now - last) / 1000));
      last = now;
      const before = live.current;
      if (!contact(before) || before.washed || before.front >= limit) return;
      const stepped = advance(before, dt);
      if (
        stepped.front >= limit &&
        document.activeElement?.getAttribute('data-walk-action') === 'step'
      )
        focus.current = 'lift';
      live.current = stepped;
      draw(stepped);
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [motion, active]);
  function select(ink: Ink) {
    if (!full && !s.spot && !saved.some((r) => r.ink === ink)) {
      set(blank(ink));
      setEarly(false);
    }
  }
  function deposit(p: Spot) {
    const before = live.current,
      next = stamp(before, p);
    if (next === before) return;
    set(next);
    setMark(next.spot?.h ?? 38);
    setEarly(false);
    if (!before.spot) focus.current = 'dip';
  }
  function height(y: number) {
    const before = live.current,
      n = moveClip(before, y);
    set(n);
    setEarly(false);
    if (n.washed && !before.washed) focus.current = 'fresh';
  }
  function fresh() {
    const before = live.current;
    set({ ...blank(before.ink), share: before.share });
    setMark(38);
    setEarly(false);
    focus.current = 'stamp';
  }
  function keep() {
    if (!canHang(live.current) || full) {
      setEarly(true);
      return;
    }
    const n = [...saved, live.current];
    setSaved(n);
    setEarly(false);
    if (n.length === 2) focus.current = 'gate';
    else {
      set(blank(n[0]?.ink === 'leaf' ? 'berry' : 'leaf'));
      setMark(38);
      focus.current = 'stamp';
    }
  }
  function reset() {
    cancelAnimationFrame(frame.current);
    show(false);
    setSaved([]);
    set(blank('berry'));
    setEarly(false);
    setWatch(null);
    setMark(38);
  }
  function replay(ink: Ink) {
    cancelAnimationFrame(frame.current);
    const target = saved.find((r) => r.ink === ink);
    if (!target) return;
    if (!motion) {
      const n =
        watch?.ink === ink && watch.front < target.front
          ? Math.min(target.front, watch.front + target.front / 4)
          : target.front / 4;
      setWatch({ ink, front: n });
      return;
    }
    setWatch({ ink, front: 0 });
    let start: number | undefined;
    function tick(now: number) {
      start ??= now;
      const f = Math.min(1, (now - start) / 1800);
      setWatch({ ink, front: (target?.front ?? 0) * Math.sqrt(f) });
      if (f < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }
  function point(e: PointerEvent<SVGSVGElement>) {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : new DOMPoint();
  }
  function pointer(
    e: PointerEvent<SVGSVGElement>,
    mode: 'down' | 'move' | 'up' | 'cancel',
  ) {
    if (mode === 'down') {
      if (!e.isPrimary || e.button !== 0 || drag.current || finished || full)
        return;
      const g = (e.target as Element)
        .closest('[data-walk-grip]')
        ?.getAttribute('data-walk-grip') as Grip | null;
      if (!g) return;
      const p = point(e);
      drag.current = { id: e.pointerId, grip: g, before: live.current, y: p.y };
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      if (g === 'clip') setClipHand(true);
    }
    const action = drag.current;
    if (!action || action.id !== e.pointerId) return;
    const p = point(e);
    if (mode === 'cancel') {
      drag.current = null;
      setClipHand(false);
      set(action.before);
      setEarly(false);
      return;
    }
    if (action.grip === 'mix') {
      set(blend(live.current, 0.2 + (0.6 * (p.x - 208)) / 264));
    } else if (action.grip === 'clip') {
      height(action.before.bottom + p.y - action.y);
    } else if (action.grip === 'spot' && mode === 'up') {
      deposit({ x: p.x - paperX, h: live.current.bottom - p.y });
    }
    if (mode === 'up') {
      drag.current = null;
      setClipHand(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId))
        e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }
  function step() {
    const next = advance(live.current, 1.6);
    if (next.front >= limit) focus.current = 'lift';
    set(next);
    setEarly(false);
  }
  function key(e: React.KeyboardEvent<SVGSVGElement>) {
    if (
      full ||
      finished ||
      ![
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        ' ',
        'Enter',
      ].includes(e.key)
    )
      return;
    e.preventDefault();
    const n = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
    if (!s.spot) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        set(blend(s, s.share + n * 0.1));
      else if (e.key.startsWith('Arrow')) setMark(clamp(mark + n * 8, 18, 90));
      else deposit({ x: 0, h: mark });
    } else if (s.washed) fresh();
    else if (e.key === 'ArrowUp') height(s.bottom - 12);
    else if (e.key === 'ArrowDown') height(s.bottom + 12);
    else if (contact(s)) step();
    else if (canHang(s)) keep();
    else height(water + 12);
  }
  const gripStyle = editable(s) && !full;
  return (
    <section
      className="walking-colours"
      ref={section}
      data-walk-root=""
      data-phase={finished ? 'gate' : full ? 'ready' : phase}
      data-ink={s.ink}
      data-front={s.front}
      data-bottom={s.bottom}
      data-depth={depth(s)}
      data-travel={travel(s)}
      data-share={s.share}
      data-order={saved.map((v) => v.ink).join(',')}
      data-hand={clipHand ? 'clip' : ''}
    >
      <header>
        <h2 ref={head} tabIndex={-1}>
          {c.title}
        </h2>
        <StoryButton
          data-walk-action="home"
          aria-label={c.home}
          title={c.home}
          press={onHome}
        >
          🗺️
        </StoryButton>
      </header>
      <svg
        viewBox="0 0 600 400"
        tabIndex={finished ? -1 : 0}
        role="group"
        aria-label={finished ? c.ending : c.scene}
        data-walk-field=""
        onKeyDown={key}
        onPointerDown={(e) => pointer(e, 'down')}
        onPointerMove={(e) => pointer(e, 'move')}
        onPointerUp={(e) => pointer(e, 'up')}
        onPointerCancel={(e) => pointer(e, 'cancel')}
        onLostPointerCapture={(e) => pointer(e, 'cancel')}
      >
        <image
          data-walk-art=""
          href={finished ? gate : studio}
          width="600"
          height="400"
        />
        {finished ? (
          saved.map((v, i) => {
            const echo =
              watch?.ink === v.ink ? { ...v, front: watch.front } : v;
            return (
              <g
                key={v.ink}
                data-walk-display={v.ink}
                transform={'translate(' + gates[i] + ' 85.5)'}
                onClick={() => replay(v.ink)}
              >
                <path
                  d="M-9 5Q-10-10 0-5q9-4 9 10l-4 10H-5z"
                  fill="#d6b66e"
                  stroke="#836037"
                  strokeWidth="2"
                />
                <g transform="translate(0 214) scale(1.2)">
                  <Ribbon s={echo} id={v.ink} />
                </g>
                <path
                  d="M-7 12q5-7 14 0l-2 7H-6Z"
                  fill="#aa8254"
                  stroke="#694c32"
                  strokeWidth="2"
                />
              </g>
            );
          })
        ) : (
          <>
            <WaterJar front={false} />
            <g transform={'translate(' + paperX + ' ' + s.bottom + ')'}>
              <Ribbon s={s} id="work" guide={mark} />
              <PaperClip active={!!s.spot && !full} />
              {gripStyle && <Hit x={-37} y={-110} w={74} h={98} kind="spot" />}
            </g>
            <WaterJar front cloud={s.washed ? mixInk(s) : undefined} />
            <Palette s={s} enabled={gripStyle} />
            {!s.spot && !full && (
              <g data-walk-cue="stamp">
                <g transform="translate(242 172) rotate(-25)">
                  <path
                    d="M0-15h14v21L7 20 0 6Z"
                    fill={mixInk(s)}
                    stroke="#f8dda0"
                    strokeWidth="2"
                  />
                  <path d="M0-9h14" stroke="#f5d399" strokeWidth="3" />
                </g>
                <Arrow
                  d={
                    'M257 188Q285 164 331 ' +
                    (s.bottom - mark - 2) +
                    'm-11-8 12 8-14 3'
                  }
                />
              </g>
            )}
            {s.spot && s.front === 0 && !contact(s) && !clipHand && (
              <g data-walk-cue="dip">
                <Arrow
                  d={
                    'M396 ' +
                    (s.bottom - paperHeight - 8) +
                    'q18 5 19 29v15m-7-8 7 9 6-10'
                  }
                />
              </g>
            )}
            {s.washed && (
              <g data-walk-cue="wash" transform="translate(471 276)">
                <path
                  d="m-14-13 25 3-3 29-25-3z"
                  fill="#fff4d8"
                  stroke="#9e815c"
                  strokeWidth="3"
                />
                <path
                  d="m-25 20 9-6-4 11"
                  fill="none"
                  stroke="#ffe8a0"
                  strokeWidth="3"
                />
              </g>
            )}
          </>
        )}
      </svg>
      <p className="walk-note" role="status">
        {c[note]}
      </p>
      {!finished && !full && (
        <div className="walk-tools">
          <div className="walk-pair">
            {kinds.map((k) => (
              <StoryButton
                key={k}
                data-walk-action={k}
                aria-pressed={s.ink === k}
                disabled={!!s.spot || saved.some((v) => v.ink === k)}
                press={() => select(k)}
              >
                <svg viewBox="-12 -12 24 24" aria-hidden="true">
                  <Emblem ink={k} />
                </svg>{' '}
                {c[k]}
                {saved.some((v) => v.ink === k) ? ' ✓' : ''}
              </StoryButton>
            ))}
          </div>
          <div className="walk-blend">
            <StoryButton
              aria-label={c.less}
              title={c.less}
              data-walk-action="less"
              disabled={!editable(s)}
              press={() => set(blend(s, s.share - 0.1))}
              style={
                {
                  '--walk-pigment': inks[s.ink].slow.paint,
                } as React.CSSProperties
              }
            >
              ◀ <i />
            </StoryButton>
            <label>
              {c.blend}
              <input
                type="range"
                disabled={!editable(s)}
                min="20"
                max="80"
                step="1"
                value={Math.round(s.share * 100)}
                aria-label={c.blend}
                onChange={(e) => set(blend(s, Number(e.target.value) / 100))}
              />
            </label>
            <StoryButton
              aria-label={c.more}
              title={c.more}
              data-walk-action="more"
              disabled={!editable(s)}
              press={() => set(blend(s, s.share + 0.1))}
              style={
                {
                  '--walk-pigment': inks[s.ink].fast.paint,
                } as React.CSSProperties
              }
            >
              <i /> ▶
            </StoryButton>
          </div>
          {!s.spot ? (
            <div className="walk-trio">
              {
                <Control
                  id={'higher'}
                  label={c.higher}
                  icon={'↑'}
                  press={() => setMark(clamp(mark + 8, 18, 90))}
                />
              }
              {
                <Control
                  id={'stamp'}
                  label={c.stamp}
                  icon={'●'}
                  press={() => deposit({ x: 0, h: mark })}
                  disabled={false}
                  lit={true}
                />
              }
              {
                <Control
                  id={'lower'}
                  label={c.lower}
                  icon={'↓'}
                  press={() => setMark(clamp(mark - 8, 18, 90))}
                />
              }
            </div>
          ) : s.washed ? (
            <div className="walk-single">
              {
                <Control
                  id={'fresh'}
                  label={c.fresh}
                  icon={'▱'}
                  press={fresh}
                  disabled={false}
                  lit={true}
                />
              }
            </div>
          ) : (
            <>
              <div className="walk-trio">
                {
                  <Control
                    id={'dip'}
                    label={c.dip}
                    icon={'⇣'}
                    press={() => {
                      height(water + 12);
                      focus.current = live.current.washed ? 'fresh' : 'step';
                    }}
                    disabled={contact(s)}
                  />
                }
                {
                  <Control
                    id={'deeper'}
                    label={c.deeper}
                    icon={'↧'}
                    press={() =>
                      height(Math.min(329, Math.max(water + 12, s.bottom) + 20))
                    }
                    disabled={s.bottom >= 329}
                  />
                }
                {
                  <Control
                    id={'lift'}
                    label={c.lift}
                    icon={'⇡'}
                    press={() => {
                      height(dry);
                      focus.current = enough(s) ? 'keep' : 'dip';
                    }}
                    disabled={s.bottom <= dry}
                    lit={enough(s) && contact(s)}
                  />
                }
              </div>
              <div className="walk-trio">
                {
                  <Control
                    id={'step'}
                    label={c.step}
                    icon={'💧'}
                    press={step}
                    disabled={!contact(s) || s.front >= limit}
                  />
                }
                {
                  <Control
                    id={'keep'}
                    label={c.keep}
                    icon={'↟'}
                    press={keep}
                    disabled={contact(s)}
                    lit={canHang(s)}
                  />
                }
                {
                  <Control
                    id={'fresh'}
                    label={c.fresh}
                    icon={'▱'}
                    press={fresh}
                  />
                }
              </div>
            </>
          )}
        </div>
      )}
      {full && !finished && (
        <div className="walk-single">
          {
            <Control
              id={'gate'}
              label={c.gate}
              icon={'❀'}
              press={() => {
                setWatch(null);
                show(true);
              }}
              disabled={false}
              lit={true}
            />
          }
        </div>
      )}
      {finished && (
        <>
          <div className="walk-pair">
            {saved.map((v) => (
              <StoryButton
                key={v.ink}
                data-walk-action={'watch-' + v.ink}
                press={() => replay(v.ink)}
              >
                <svg viewBox="-12 -12 24 24">
                  <Emblem ink={v.ink} />
                </svg>
                {c[v.ink]} ↻
              </StoryButton>
            ))}
          </div>
          <div className="walk-single">
            {
              <Control
                id={'replay'}
                label={c.replay}
                icon={'↻'}
                press={reset}
              />
            }
          </div>
        </>
      )}
    </section>
  );
}
