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
import { topCopy } from './copy';
import { Badge, TopBench } from './TopBench';
import {
  clamp,
  lastFrame,
  opening,
  play,
  position,
  type Bed,
  type Point,
  type Setup,
} from './spin';
import table from './table.webp';
import fair from './fair.webp';
import './tops.css';

const icons = {
  home: 'M3 7l9-4 9 4 8-4v22l-8 4-9-4-9 4ZM12 3v22M21 7v22',
  inner: 'M28 21H4m8-6-8 6 8 6M22 6a5 5 0 1 0 .1 0',
  outer: 'M4 21h24m-8-6 8 6-8 6M8 6a5 5 0 1 0 .1 0',
  less: 'M29 10H8m5-5-5 5 5 5M3 24q9-9 17-2 7 6 8-1',
  more: 'M5 10h22m-5-5 5 5-5 5M3 24q9-9 17-2 7 6 8-1',
  left: 'M28 16H5m8-8-8 8 8 8',
  right: 'M4 16h23m-8-8 8 8-8 8',
  up: 'M16 28V4m-8 8 8-8 8 8',
  down: 'M16 4v24m-8-8 8 8 8-8',
  launch: 'M9 5l18 11-18 11Z',
  step: 'm4 8 10 8L4 24Zm13 0 10 8-10 8Z',
  rewrap: 'M5 17a11 11 0 1 1 6 10M4 7v11h10',
  keep: 'M5 17l7 7L28 7',
  show: 'M10 8a6 6 0 0 1 12 0M6 9h20l-3 15H9Zm5 18h10',
  replay: 'M5 17a11 11 0 1 1 6 10M4 7v11h10',
};
type Id = keyof typeof icons;
function Control({
  id,
  label,
  press,
  text = false,
  lead = false,
}: {
  id: Id;
  label: string;
  press: () => void;
  text?: boolean;
  lead?: boolean;
}) {
  return (
    <StoryButton
      data-top-action={id}
      title={label}
      aria-label={label}
      className={lead ? 'top-lead' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{label}</span>}
    </StoryButton>
  );
}
type Hold = {
  id: number;
  kind: 'ballast' | 'cord' | 'place';
  start: Point;
  setup: Setup;
  moved: boolean;
};
const names: Bed[] = ['daisy', 'lantern'];
const moveKeys = ['left', 'up', 'down', 'right'] as const;
const delta = {
  left: [-12, 0],
  up: [0, -12],
  down: [0, 12],
  right: [12, 0],
} as const;
const statusKeys = [
  'startDaisy',
  'startLantern',
  'short',
  'out',
  'still',
  'spinning',
  'winDaisy',
  'winLantern',
  'ready',
  'fair',
] as const;
export function SpinningTops({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(play, opening),
    [encore, setEncore] = useState<{ bed: Bed; frame: number } | null>(null);
  const host = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    hold = useRef<Hold | null>(null);
  const ui = topCopy(locale),
    motion = useStoryMotion(),
    setup = s.setups[s.bed],
    work = s.phase === 'work',
    end = s.phase === 'fair',
    daisy = s.bed === 'daisy';
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [end]);
  useLayoutEffect(() => {
    const id =
      s.phase === 'ready'
        ? 'show'
        : s.phase === 'rest'
          ? s.run?.won
            ? 'keep'
            : 'rewrap'
          : s.phase === 'spin'
            ? 'step'
            : null;
    if (id)
      host.current
        ?.querySelector<HTMLButtonElement>('[data-top-action="' + id + '"]')
        ?.focus({ preventScroll: true });
    else if (s.phase === 'work' && document.activeElement !== heading.current)
      host.current
        ?.querySelector<SVGSVGElement>('[data-top-scene]')
        ?.focus({ preventScroll: true });
  }, [s.phase, s.order.length, s.run?.won]);
  const running =
    s.phase === 'spin'
      ? s.run
      : end && encore && encore.frame < lastFrame
        ? s.earned[encore.bed]
        : null;
  const replaying = end ? encore?.bed : null;
  useEffect(() => {
    if (!motion || !running) return;
    const dt = (((running.frames[0]?.speed ?? 1) / 3.4) * 1000) / lastFrame;
    let t = performance.now(),
      raf = 0;
    const animate = (now: number) => {
      const n = Math.floor((now - t) / dt);
      if (n > 0) {
        t += n * dt;
        if (replaying)
          setEncore((old) =>
            old && old.bed === replaying
              ? { ...old, frame: Math.min(lastFrame, old.frame + n) }
              : old,
          );
        else act({ type: 'advance', by: n });
      }
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [motion, running, replaying]);
  const status = end
    ? 'fair'
    : s.phase === 'ready'
      ? 'ready'
      : s.phase === 'spin'
        ? 'spinning'
        : s.phase === 'rest'
          ? s.run?.won
            ? daisy
              ? 'winDaisy'
              : 'winLantern'
            : !s.run?.strong
              ? 'short'
              : daisy
                ? 'out'
                : 'still'
          : daisy
            ? 'startDaisy'
            : 'startLantern';
  const set = (p: Setup) => act({ type: 'setup', setup: p });
  function adjust(
    id: 'inner' | 'outer' | 'less' | 'more' | (typeof moveKeys)[number],
  ) {
    if (id === 'inner' || id === 'outer')
      set({ ...setup, bead: setup.bead + (id === 'outer' ? 0.25 : -0.25) });
    else if (id === 'less' || id === 'more')
      set({ ...setup, pull: setup.pull + (id === 'more' ? 0.25 : -0.25) });
    else
      set({ ...setup, x: setup.x + delta[id][0], y: setup.y + delta[id][1] });
  }
  type E = PointerEvent<SVGSVGElement>;
  function point(e: E) {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: E) {
    if (!work || !e.isPrimary || e.button !== 0 || hold.current) return;
    const p = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!p || !scale) return;
    const candidates = [
      {
        kind: 'cord' as const,
        x: setup.x + 58 + 90 * setup.pull,
        y: setup.y + 4,
      },
      {
        kind: 'ballast' as const,
        x: setup.x + 3 + 40 * setup.bead,
        y: setup.y - 29,
      },
      { kind: 'place' as const, x: setup.x - 19, y: setup.y - 20 },
    ];
    const ranked = candidates
      .map((c) => ({ kind: c.kind, d: Math.hypot(p.x - c.x, p.y - c.y) }))
      .sort((a, b) => a.d - b.d);
    const closest = ranked[0];
    if (!closest || closest.d > Math.max(20, 22 / scale)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hold.current = {
      id: e.pointerId,
      kind: closest.kind,
      start: p,
      setup,
      moved: false,
    };
  }
  function change(e: E, finish: boolean) {
    const h = hold.current,
      p = point(e);
    if (!h || h.id !== e.pointerId || !p) return;
    const dx = p.x - h.start.x,
      dy = p.y - h.start.y;
    h.moved ||=
      Math.hypot(dx, dy) * (e.currentTarget.getScreenCTM()?.a ?? 1) >= 2.5;
    if (h.moved) {
      const result =
        h.kind === 'ballast'
          ? { ...h.setup, bead: h.setup.bead + dx / 40 }
          : h.kind === 'cord'
            ? { ...h.setup, pull: h.setup.pull + dx / 90 }
            : { ...h.setup, x: h.setup.x + dx, y: h.setup.y + dy };
      set(position(result));
      if (finish && h.kind === 'cord') act({ type: 'launch' });
    }
    if (finish) hold.current = null;
  }
  function cancel(e: E) {
    const h = hold.current;
    if (h && h.id === e.pointerId) {
      hold.current = null;
      if (h.moved) set(h.setup);
    }
  }
  function watch(bed: Bed) {
    if (!motion && encore?.bed === bed && encore.frame < lastFrame) {
      setEncore({ ...encore, frame: clamp(encore.frame + 12, 0, lastFrame) });
    } else setEncore({ bed, frame: 0 });
  }
  const controls = (
    ids: readonly (
      'inner' | 'outer' | 'less' | 'more' | (typeof moveKeys)[number]
    )[],
  ) =>
    ids.map((id) => (
      <Control key={id} id={id} label={ui[id]} press={() => adjust(id)} />
    ));
  return (
    <section
      ref={host}
      className="suki-tops"
      data-spinning-tops=""
      data-top-phase={s.phase}
      data-top-bed={s.bed}
      data-top-order={s.order.join(',')}
      data-top-result={status}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {end ? ui.ending : ui.title}
        </h2>
        <Control id="home" label={ui.home} press={onHome} />
      </header>
      <div className="suki-stage">
        <img
          data-top-art=""
          src={end ? fair : table}
          alt=""
          draggable={false}
        />
        <svg
          data-top-scene=""
          viewBox="0 0 600 400"
          tabIndex={0}
          role="group"
          aria-label={ui.field}
          onPointerDown={down}
          onPointerMove={(e) => change(e, false)}
          onPointerUp={(e) => change(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (s.phase === 'spin' && ['Enter', ' '].includes(e.key)) {
              e.preventDefault();
              act({ type: 'advance', by: 12 });
              return;
            }
            if (!work) return;
            const keys: Readonly<Record<string, Parameters<typeof adjust>[0]>> =
              {
                ArrowLeft: 'left',
                ArrowRight: 'right',
                ArrowUp: 'up',
                ArrowDown: 'down',
                '[': 'inner',
                ']': 'outer',
                '+': 'more',
                '-': 'less',
              };
            const key = keys[e.key];
            if (key) {
              e.preventDefault();
              e.stopPropagation();
              adjust(key);
            } else if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              act({ type: 'launch' });
            }
          }}
        >
          {(end
            ? s.order
            : [s.phase === 'ready' ? (s.order[1] ?? s.bed) : s.bed]
          ).map((bed, i) => {
            const r =
                end || s.phase === 'ready' ? (s.earned[bed] ?? null) : s.run,
              cfg = r?.setup ?? s.setups[bed];
            const frame = end
              ? encore?.bed === bed
                ? encore.frame
                : lastFrame
              : s.phase === 'ready'
                ? lastFrame
                : s.frame;
            return (
              <g
                key={bed}
                data-top-display={bed}
                data-top-pull={cfg.pull}
                data-top-ballast={cfg.bead}
                transform={
                  end
                    ? 'translate(' +
                      (i === 0 ? 202 : 455) +
                      ' 223) scale(.80) translate(-350 -212)'
                    : undefined
                }
              >
                {end && r && frame < lastFrame && (
                  <path
                    d={r.frames
                      .map((p, j) => (j ? 'L' : 'M') + p.x + ' ' + p.y)
                      .join(' ')}
                    fill="none"
                    stroke="#ffe2aa"
                    opacity=".34"
                    strokeWidth="3"
                    strokeDasharray="3 5"
                  />
                )}
                <TopBench
                  bed={bed}
                  setup={cfg}
                  run={r}
                  frame={frame}
                  work={work}
                  cue={work && cfg.pull < 0.15}
                  small={end}
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="suki-status">
        <p role="status">{ui[status]}</p>
        {statusKeys.map((id) => (
          <span key={id} aria-hidden="true">
            {ui[id]}
          </span>
        ))}
      </div>
      {work && (
        <div className="suki-tools">
          <div>
            {names.map((bed) => (
              <StoryButton
                key={bed}
                data-top-bed={bed}
                title={ui[bed]}
                aria-label={ui[bed]}
                aria-pressed={bed === s.bed}
                disabled={!!s.earned[bed]}
                press={() => act({ type: 'bed', bed })}
              >
                <svg viewBox="-16 -16 32 32" aria-hidden="true">
                  <Badge bed={bed} />
                </svg>
                {s.earned[bed] && <b aria-hidden="true">✓</b>}
              </StoryButton>
            ))}
          </div>
          <div>{controls(['inner', 'outer'])}</div>
          <div>{controls(['less', 'more'])}</div>
          <div>{controls(moveKeys)}</div>
        </div>
      )}
      <div className="suki-actions">
        {work ? (
          <Control
            id="launch"
            label={ui.launch}
            press={() => act({ type: 'launch' })}
            text
          />
        ) : s.phase === 'spin' ? (
          <Control
            id="step"
            label={ui.step}
            press={() => act({ type: 'advance', by: 12 })}
            lead={!motion}
            text
          />
        ) : s.phase === 'rest' ? (
          <>
            <Control
              id="rewrap"
              label={ui.rewrap}
              press={() => act({ type: 'rewrap' })}
              lead={!s.run?.won}
              text
            />
            {s.run?.won && (
              <Control
                id="keep"
                label={ui.keep}
                press={() => act({ type: 'keep' })}
                lead
                text
              />
            )}
          </>
        ) : s.phase === 'ready' ? (
          <Control
            id="show"
            label={ui.show}
            press={() => act({ type: 'show' })}
            lead
            text
          />
        ) : (
          <>
            {s.order.map((bed) => (
              <StoryButton
                key={bed}
                data-top-encore={bed}
                title={ui.encore + ' · ' + ui[bed]}
                aria-label={ui.encore + ' · ' + ui[bed]}
                press={() => watch(bed)}
              >
                <svg viewBox="-18 -18 36 36" aria-hidden="true">
                  <Badge bed={bed} />
                </svg>
                ▷
              </StoryButton>
            ))}
            <Control
              id="replay"
              label={ui.replay}
              press={() => {
                setEncore(null);
                act({ type: 'replay' });
              }}
              text
            />
          </>
        )}
      </div>
    </section>
  );
}
