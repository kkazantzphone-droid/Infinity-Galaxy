import {
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  atCradle,
  beginRise,
  cradles,
  cut,
  fresh,
  inside,
  joinNearest,
  lower,
  move,
  plant,
  radius,
  riseStep,
  seeds,
  select,
  selected,
  settle,
} from './bubbles';
import type { Bubble, Garden, Point, Seat, Tool } from './bubbles';
import { Feather, Light, Nest, Sphere } from './Glass';
import { bubbleCopy } from './copy';
import garden from './garden.webp';
import canopy from './canopy.webp';
import './bubble-garden.css';

type Edit = (s: Garden) => Garden;
interface Book {
  now: Garden;
  past: readonly Garden[];
}
type Command =
  { edit: Edit; save?: boolean } | { undo: true } | { reset: true };
function update(book: Book, command: Command): Book {
  if ('reset' in command) return { now: fresh, past: [] };
  if ('undo' in command) {
    const prev = book.past.at(-1);
    return prev ? { now: prev, past: book.past.slice(0, -1) } : book;
  }
  const now = command.edit(book.now);
  return now === book.now
    ? book
    : {
        now,
        past: command.save ? [...book.past.slice(-24), book.now] : book.past,
      };
}
function Button({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  press: (from: HTMLButtonElement | null) => void;
}) {
  const finger = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        finger.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        finger.current = null;
      }}
      onTouchEnd={(e) => {
        const t = Array.from(e.changedTouches).find(
          (p) => p.identifier === finger.current,
        );
        finger.current = null;
        e.preventDefault();
        if (
          t &&
          !e.touches.length &&
          e.currentTarget.contains(
            document.elementFromPoint(t.clientX, t.clientY),
          )
        )
          press(null);
      }}
      onClick={(e) => press(e.detail === 0 ? e.currentTarget : null)}
    />
  );
}
const nudges = {
  left: [-1, 0],
  up: [0, -1],
  down: [0, 1],
  right: [1, 0],
} as const;
type Direction = keyof typeof nudges;
type IconName =
  | 'home'
  | 'hand'
  | 'feather'
  | 'split'
  | 'join'
  | 'select'
  | 'undo'
  | 'raise'
  | 'next'
  | 'replay'
  | Seat
  | Direction;
function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="-16 -16 32 32"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {name in nudges ? (
        <path
          transform={`rotate(${{ left: 180, up: -90, down: 90, right: 0 }[name as Direction]})`}
          d="M-13 -3H2v-6L13 0 2 9V3h-15Z"
          fill="currentColor"
        />
      ) : name === 'home' ? (
        <path d="m-13 -8 8 -3 10 4 8 -4v22l-8 3-10 -4-8 3Zm8 -3v21M5 -7v21" />
      ) : name === 'hand' ? (
        <path
          d="M-10 2q-4 -5 -1 -7l4 4v-11q2 -3 4 0v9 -11q2 -3 4 0v10 -9q2 -3 4 0v10 -7q2 -3 4 0v13q-2 10 -9 10Q-6 13 -10 2Z"
          fill="#ead3a0"
        />
      ) : name === 'feather' ? (
        <g transform="translate(-5 13) rotate(65) scale(.58)">
          <Feather p={{ x: 0, y: 0 }} angle={-30} />
        </g>
      ) : name === 'split' ? (
        <>
          <path d="M-2 -10a10 10 0 0 0 0 20Z" stroke="#abdcd8" fill="#527e80" />
          <path d="M3 -8a10 10 0 0 1 0 20Z" stroke="#ebc4d2" fill="#777386" />
          <path d="m-4 -14 5 1 -2 5" stroke="#f6d689" />
        </>
      ) : name === 'join' ? (
        <>
          <circle cx="-6" cy="-6" r="5" stroke="#abdcd8" />
          <circle cx="7" cy="-6" r="5" stroke="#ebc4d2" />
          <circle cy="7" r="7" stroke="#d7eed3" fill="#557d76" />
          <path
            d="m-14 -1 3 6 3 -2m22 -4 -3 6 -3 -2"
            stroke="#f6d689"
            strokeWidth="1.7"
          />
        </>
      ) : name === 'select' ? (
        <>
          <circle cx="-5" cy="3" r="8" />
          <path d="M1 -10q8 -1 11 8m-4 -1 4 3 2 -5" />
        </>
      ) : name === 'small' || name === 'large' ? (
        <g
          transform={
            name === 'small'
              ? 'translate(0 3) scale(.42)'
              : 'translate(0 4) scale(.45)'
          }
        >
          <Nest seat={name} p={{ x: 0, y: 0 }} icon />
        </g>
      ) : name === 'undo' || name === 'replay' ? (
        <path d="M-11 0a11 11 0 1 1 2 9M-12 -7v8h8" />
      ) : (
        <>
          <circle cy="3" r="8" />
          <path d="M0 -4v-9m-4 4 4 -4 4 4" />
        </>
      )}
    </svg>
  );
}
function observe(callback: () => void) {
  const m = window.matchMedia('(prefers-reduced-motion: reduce)'),
    f = document.querySelector('.infinity-galaxy[data-motion]'),
    o = new MutationObserver(callback);
  m.addEventListener('change', callback);
  if (f) o.observe(f, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    m.removeEventListener('change', callback);
    o.disconnect();
  };
}
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
const sockets: Record<Seat, Point> = {
  small: { x: 219, y: 110 },
  large: { x: 430, y: 96 },
};
export function BubbleGarden({
  locale,
  onHome,
}: {
  readonly locale: PrototypeLocale;
  readonly onHome: () => void;
}) {
  const [book, dispatch] = useReducer(update, { now: fresh, past: [] }),
    s = book.now,
    b = selected(s),
    c = bubbleCopy(locale),
    id = useId();
  const [ink, setInk] = useState<readonly Point[]>([]),
    [progress, setProgress] = useState<{
      key: unknown;
      phase: string;
      value: number;
    }>({ key: null, phase: '', value: 0 });
  const svg = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    focus = useRef<string | null>(null);
  const drag = useRef<{
      id: number;
      start: Point;
      b: Bubble | null;
      stroke: Point[];
      tool: Tool;
      saved: boolean;
    } | null>(null),
    erase = useRef<number | null>(null);
  const animate = useSyncExternalStore(observe, allowMotion, () => false),
    phase = s.phase,
    outside = phase === 'rising' || phase === 'canopy',
    busy = phase === 'glide' || phase === 'bounce',
    key = s.flight ?? (phase === 'rising' ? s.rise : null),
    t = key === progress.key && phase === progress.phase ? progress.value : 0;
  const free = s.bubbles.filter((q) => !q.seat);
  function edit(fn: Edit, save = false) {
    dispatch({ edit: fn, save });
  }
  useLayoutEffect(() => {
    heading.current?.focus();
  }, []);
  useLayoutEffect(() => {
    if (busy || !focus.current) return;
    const job = focus.current;
    focus.current = null;
    const target =
      job === 'after'
        ? phase === 'seed'
          ? 'button[data-bubble-seed]:enabled'
          : phase === 'ready'
            ? '[data-bubble-action="raise"]'
            : '[data-bubble-control]'
        : job === 'rise'
          ? phase === 'canopy'
            ? '[data-bubble-action="replay"]'
            : '[data-bubble-action="next"]'
          : job;
    root.current?.querySelector<HTMLElement>(target)?.focus();
  }, [s, phase, busy]);
  useEffect(() => {
    if (!busy && phase !== 'rising') return;
    if (phase === 'rising' && !animate) return;
    const done = () => {
      if (
        phase === 'rising' &&
        document.activeElement?.matches('[data-bubble-action="next"]')
      )
        focus.current = 'rise';
      dispatch({ edit: phase === 'rising' ? riseStep : settle });
    };
    if (!animate) {
      const timeout = window.setTimeout(done, phase === 'bounce' ? 300 : 140);
      return () => window.clearTimeout(timeout);
    }
    let raf = 0;
    const at = performance.now(),
      duration = phase === 'rising' ? 680 : phase === 'bounce' ? 610 : 410;
    function tick(now: number) {
      const value = Math.max(0, Math.min(1, (now - at) / duration));
      setProgress({ key, phase, value });
      if (value === 1) done();
      else raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, key, busy, animate]);
  useEffect(
    () => () => {
      if (erase.current !== null) window.clearTimeout(erase.current);
    },
    [],
  );
  function mark(stroke: readonly Point[]) {
    if (erase.current !== null) window.clearTimeout(erase.current);
    setInk(stroke);
    erase.current = window.setTimeout(() => setInk([]), 700);
  }
  function selectTool(tool: Tool) {
    edit((g) => (g.phase === 'garden' ? { ...g, tool } : g));
  }
  function split() {
    if (!b) return;
    const r = radius(b.volume) + 8,
      stroke = [
        { x: b.x - r, y: b.y },
        { x: b.x + r, y: b.y },
      ];
    mark(stroke);
    edit((g) => cut(g, stroke), true);
  }
  function nudge(dir: Direction) {
    if (!b) return;
    const [dx, dy] = nudges[dir];
    edit(
      (g) =>
        move({ ...g, tool: 'hand' }, b.id, {
          x: b.x + 16 * dx,
          y: b.y + 16 * dy,
        }),
      true,
    );
  }
  function cradle(seat: Seat, from: HTMLButtonElement | null) {
    focus.current = from ? 'after' : null;
    edit((g) => lower(g, seat), true);
  }
  function local(e: PointerEvent<HTMLButtonElement>) {
    const m = svg.current?.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0 || phase !== 'garden') return;
    const p = local(e);
    if (!p) return;
    const scale = svg.current?.getScreenCTM()?.a || 1;
    const hit =
      free
        .filter((q) => inside(p, q, Math.max(8, 22 / scale - radius(q.volume))))
        .sort(
          (a, d) =>
            Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(d.x - p.x, d.y - p.y),
        )[0] ?? null;
    if (s.tool === 'hand' && !hit) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (erase.current !== null) window.clearTimeout(erase.current);
    drag.current = {
      id: e.pointerId,
      start: p,
      b: hit,
      tool: s.tool,
      stroke: [p],
      saved: false,
    };
    if (s.tool === 'feather') setInk([p]);
    if (hit) edit((g) => select(g, hit.id));
  }
  function motion(e: PointerEvent<HTMLButtonElement>, release = false) {
    const d = drag.current,
      p = local(e);
    if (!d || d.id !== e.pointerId || !p) return;
    d.stroke.push(p);
    if (d.tool === 'feather') {
      if (!release) setInk([...d.stroke]);
      else if (
        d.stroke.some((q) => Math.hypot(q.x - d.start.x, q.y - d.start.y) > 6)
      ) {
        mark(d.stroke);
        edit((g) => cut(g, d.stroke), true);
      } else setInk([]);
    } else if (
      d.b &&
      s.bubbles.find((q) => q.id === d.b?.id)?.volume === d.b.volume
    ) {
      const start = d.b,
        aim = { x: p.x + start.x - d.start.x, y: p.y + start.y - d.start.y };
      if (Math.hypot(p.x - d.start.x, p.y - d.start.y) > 2) {
        const save = !d.saved;
        d.saved = true;
        const target =
          release &&
          (['small', 'large'] as const).find(
            (seat) =>
              Math.hypot(aim.x - cradles[seat].x, aim.y - cradles[seat].y) < 43,
          );
        edit((g) => {
          const moved = move(g, start.id, aim);
          return target && selected(moved)?.volume === start.volume
            ? lower(moved, target, start)
            : moved;
        }, save);
      }
    }
    if (release) drag.current = null;
  }
  function keyControl(e: KeyboardEvent<HTMLButtonElement>) {
    if (phase !== 'garden') return;
    const direction = (
      {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      } as Record<string, Direction | undefined>
    )[e.key];
    if (direction) {
      e.preventDefault();
      nudge(direction);
    } else if (e.key.toLowerCase() === 'n') {
      e.preventDefault();
      edit((g) => select(g));
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (s.tool === 'feather') split();
      else edit(joinNearest, true);
    }
  }
  function painted(q: Bubble): Point {
    const f = s.flight;
    if (f?.id === q.id && busy) {
      if (phase === 'glide') return mix(f.from, f.to, animate ? t : 1);
      const p = mix(f.to, f.back, animate ? t : 0);
      return { x: p.x, y: p.y - (animate ? Math.sin(t * Math.PI) * 29 : 9) };
    }
    if (outside && q.seat) {
      const begin = atCradle(q.seat, q.volume),
        end = sockets[q.seat],
        i = s.order.indexOf(q.seat),
        amount = Math.max(0, Math.min(1, (s.rise + t - i * 2) / 2)),
        p = mix(begin, { x: end.x, y: end.y - radius(q.volume) }, amount);
      return {
        x: p.x + Math.sin(amount * Math.PI) * (q.seat === 'small' ? 14 : -13),
        y: p.y,
      };
    }
    return q;
  }
  const guide =
    b && s.note === 'start' && s.tool === 'feather' && !ink.length
      ? [
          { x: b.x - radius(b.volume) - 8, y: b.y + 4 },
          { x: b.x + radius(b.volume) + 8, y: b.y - 4 },
        ]
      : null;
  const note =
    phase === 'canopy'
      ? c.canopy
      : phase === 'rising'
        ? c.rising
        : phase === 'ready'
          ? c.ready
          : phase === 'seed'
            ? c.choose
            : phase === 'bounce'
              ? c.wrong
              : s.note === 'split'
                ? c.splitNote
                : c[s.note];
  return (
    <section
      ref={root}
      className="bubble-garden"
      data-bubble-garden=""
      data-bubble-phase={phase}
      data-bubble-selected={s.selected}
      data-bubble-tool={s.tool}
      data-bubble-order={s.order.join(',')}
      data-bubble-rise={s.rise}
      data-bubble-feedback={s.note}
      lang={locale}
      aria-labelledby={id}
    >
      <header className="bubble-head">
        <h2 ref={heading} id={id} tabIndex={-1}>
          {outside ? c.ending : c.title}
        </h2>
        <Button
          className="bubble-home"
          data-bubble-action="home"
          press={onHome}
          aria-label={c.home}
        >
          <Icon name="home" />
          <span>{c.home}</span>
        </Button>
      </header>
      <div className="bubble-picture">
        <img
          src={outside ? canopy : garden}
          data-bubble-art=""
          alt=""
          draggable={false}
        />
        <svg
          data-bubble-scene=""
          ref={svg}
          className="bubble-overlay"
          viewBox="0 0 600 400"
          aria-hidden="true"
        >
          {!outside &&
            (['small', 'large'] as const).map((seat) => (
              <Nest key={seat} seat={seat} p={cradles[seat]} />
            ))}
          {s.bubbles.map((q) => (
            <Sphere
              key={q.id}
              bubble={q}
              p={painted(q)}
              chosen={phase === 'garden' && q.id === s.selected && !guide}
              glow={!!q.seed}
            />
          ))}
          {!outside && guide && (
            <g>
              <path
                d={`M${guide[0]?.x} ${guide[0]?.y}L${guide[1]?.x} ${guide[1]?.y}`}
                fill="none"
                stroke="#ffedab"
                strokeWidth="2"
                strokeDasharray="3 4"
              />
              <Feather p={guide[0] ?? { x: 0, y: 0 }} />
            </g>
          )}
          {!outside && ink.length > 0 && (
            <g>
              <polyline
                data-bubble-feather-stroke=""
                points={ink.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#f8dda3"
                strokeWidth="2.7"
                strokeLinecap="round"
              />
              <Feather p={ink.at(-1) ?? { x: 0, y: 0 }} />
            </g>
          )}
        </svg>
        {phase === 'garden' && (
          <button
            type="button"
            className="bubble-control"
            data-bubble-control=""
            aria-label={c.control}
            onKeyDown={keyControl}
            onPointerDown={down}
            onPointerMove={(e) => motion(e)}
            onPointerUp={(e) => motion(e, true)}
            onPointerCancel={() => {
              const d = drag.current;
              drag.current = null;
              setInk([]);
              if (d?.saved) dispatch({ undo: true });
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          />
        )}
      </div>
      <div className="bubble-note">
        {!outside &&
          [c.wrong, c.missed, c.start, c.splitNote, c.occupied, c.planted].map(
            (n) => (
              <span key={n} aria-hidden="true">
                {n}
              </span>
            ),
          )}
        <p aria-live="polite">{note}</p>
      </div>
      {(phase === 'garden' || busy) && (
        <div className="bubble-tools">
          <div className="bubble-pair">
            {(['hand', 'feather'] as const).map((tool) => (
              <Button
                key={tool}
                data-bubble-tool={tool}
                aria-pressed={s.tool === tool}
                disabled={busy}
                press={() => selectTool(tool)}
              >
                <Icon name={tool} />
                {c[tool]}
              </Button>
            ))}
          </div>
          <div className="bubble-pair">
            {(['split', 'join'] as const).map((a) => (
              <Button
                key={a}
                data-bubble-action={a}
                disabled={
                  busy || (a === 'join' ? free.length < 2 : !b || b.volume < 2)
                }
                press={(from) => {
                  if (a === 'split') split();
                  else {
                    focus.current = from ? 'after' : null;
                    edit(joinNearest, true);
                  }
                }}
              >
                <Icon name={a} />
                {c[a]}
              </Button>
            ))}
          </div>
          <div className="bubble-directions">
            <Button
              data-bubble-action="select"
              disabled={busy || free.length < 2}
              aria-label={c.select}
              title={c.select}
              press={() => edit((g) => select(g))}
            >
              <Icon name="select" />
            </Button>
            {(Object.keys(nudges) as Direction[]).map((d) => (
              <Button
                key={d}
                data-bubble-action={d}
                disabled={busy}
                aria-label={c[d]}
                title={c[d]}
                press={() => nudge(d)}
              >
                <Icon name={d} />
              </Button>
            ))}
          </div>
          <div className="bubble-pair">
            {(['small', 'large'] as const).map((seat) => (
              <Button
                key={seat}
                data-bubble-action={seat}
                disabled={busy || s.order.includes(seat)}
                press={(from) => cradle(seat, from)}
              >
                <Icon name={seat} />
                {c[seat]}
              </Button>
            ))}
          </div>
        </div>
      )}
      {phase === 'seed' && (
        <div className="bubble-seeds">
          {seeds.map((seed) => (
            <Button
              key={seed}
              data-bubble-seed={seed}
              aria-label={c[seed]}
              title={c[seed]}
              disabled={s.bubbles.some((q) => q.seed === seed)}
              press={(from) => {
                focus.current = from ? 'after' : null;
                edit((g) => plant(g, seed), true);
              }}
            >
              <svg viewBox="-20 -20 40 40" aria-hidden="true">
                <Light seed={seed} />
              </svg>
              {c[seed]}
            </Button>
          ))}
        </div>
      )}
      <div className="bubble-actions">
        {!outside && (
          <Button
            data-bubble-action="undo"
            disabled={busy || !book.past.length}
            press={(from) => {
              focus.current = from ? 'after' : null;
              dispatch({ undo: true });
            }}
          >
            <Icon name="undo" />
            {c.undo}
          </Button>
        )}
        {phase === 'ready' && (
          <Button
            data-bubble-action="raise"
            data-bubble-cue="true"
            press={(from) => {
              focus.current = from ? 'rise' : null;
              edit(beginRise);
            }}
          >
            <Icon name="raise" />
            {c.raise}
          </Button>
        )}
        {phase === 'rising' && (
          <Button
            data-bubble-action="next"
            press={(from) => {
              focus.current = from ? 'rise' : null;
              edit(riseStep);
            }}
          >
            <Icon name="next" />
            {c.next}
          </Button>
        )}
        {phase === 'canopy' && (
          <Button
            data-bubble-action="replay"
            press={(from) => {
              focus.current = from ? 'h2' : null;
              setInk([]);
              dispatch({ reset: true });
            }}
          >
            <Icon name="replay" />
            {c.replay}
          </Button>
        )}
      </div>
    </section>
  );
}
