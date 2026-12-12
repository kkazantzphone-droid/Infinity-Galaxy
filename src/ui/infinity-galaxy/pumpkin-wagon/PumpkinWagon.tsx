import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { wagonCopy } from './copy';
import { Crate, Posts, Rig, ProducePicture } from './WagonArt';
import {
  backUp,
  current,
  direction,
  frameAt,
  lead,
  load,
  nearestLoad,
  opening,
  patches,
  picnic,
  track,
  xy,
  type Point,
  type Produce,
  type State,
} from './trail';
import orchard from './orchard.webp';
import meadow from './picnic.webp';
import './wagon.css';
const dirs = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
} as const;
const icons = {
  home: 'M3 8l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 3v21M21 8v21',
  north: 'M16 28V4m-9 10 9-10 9 10',
  south: 'M16 4v24m-9-10 9 10 9-10',
  west: 'M28 16H4m10-9L4 16l10 9',
  east: 'M4 16h24M18 7l10 9-10 9',
  back: 'M27 25v-6Q27 8 7 11m6-7-8 8 9 5',
  load: 'M4 16h25v11H4Zm7-4h12m-7 6V3m-6 7 6-7 6 7',
  picnic: 'M4 13h24l-3 15H7ZM9 13Q16-5 24 13m-13 6 3 5m5-5 3 5',
  play: 'M6 17a11 11 0 1 1 5 9M5 6l1 11 9-2',
  step: 'm4 7 12 9-12 9Zm18 0v18',
  replay: 'M5 18a11 11 0 1 1 5 8M4 7l1 11 9-2',
};
type Id = keyof typeof icons;
function Tool({
  id,
  label,
  press,
  cue,
  crate,
}: {
  id: Id;
  label: string;
  press: () => void;
  cue?: boolean;
  crate?: Produce | null;
}) {
  return (
    <StoryButton
      data-wagon-action={id}
      data-wagon-cue={cue ? id : undefined}
      title={label}
      aria-label={label}
      press={press}
    >
      {crate ? (
        <ProducePicture fruit={crate} alt="" />
      ) : (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path
            d={icons[id]}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {id !== 'home' && !(id in dirs) && <span>{label}</span>}
    </StoryButton>
  );
}
const fruits: Produce[] = ['apple', 'pumpkin'];
type Grip = {
  id: number;
  start: Point;
  old: State;
  kind: 'lead' | 'ground';
  spot: Produce | null;
  finger: boolean;
  slop: number;
};
export function PumpkinWagon({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = wagonCopy(locale),
    motion = useStoryMotion(),
    [s, set] = useState(opening),
    [hitSize, setHitSize] = useState(100),
    [flight, fly] = useState<{ fruit: Produce; k: number } | null>(null),
    logical = useRef(s),
    grip = useRef<Grip | null>(null),
    anim = useRef(0),
    liftAnim = useRef(0),
    title = useRef<HTMLHeadingElement>(null),
    field = useRef<SVGSVGElement>(null),
    section = useRef<HTMLElement>(null);
  const fair = s.phase === 'picnic',
    view = fair ? frameAt(s, s.replay) : { pose: current(s), loads: s.loads },
    p = view.pose,
    near = nearestLoad(s),
    count = s.route.length;
  const ruts = useMemo(
    () => [-1, 1].map((side) => track(s.route, side)),
    [s.route],
  );
  const idx = fair ? Math.round(s.replay * (count - 1)) : count - 1;
  const prefix = useMemo(
    () =>
      fair ? [-1, 1].map((side) => track(s.route.slice(0, idx + 1), side)) : [],
    [fair, s.route, idx],
  );
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [fair]);
  useLayoutEffect(() => {
    const svg = field.current;
    if (!svg) return;
    const resize = new ResizeObserver(() => {
      const m = svg.getScreenCTM();
      if (m) setHitSize(Math.max(50, 46 / Math.hypot(m.a, m.b)));
    });
    resize.observe(svg);
    return () => resize.disconnect();
  }, []);
  useEffect(
    () => () => {
      cancelAnimationFrame(anim.current);
      cancelAnimationFrame(liftAnim.current);
    },
    [],
  );
  useEffect(() => {
    if (!motion) {
      cancelAnimationFrame(anim.current);
    }
  }, [motion]);
  function apply(next: State) {
    logical.current = next;
    set(next);
  }
  const stop = () => cancelAnimationFrame(anim.current);
  function moveTo(q: Point) {
    stop();
    apply(lead(logical.current, q));
  }
  function step(dir: keyof typeof dirs) {
    const n = current(logical.current).nose,
      [dx, dy] = dirs[dir];
    moveTo({ x: n.x + 24 * dx, y: n.y + 24 * dy });
  }
  function gather() {
    const before = logical.current,
      what = nearestLoad(before),
      next = load(before);
    apply(next);
    if (!what || before.loads.length === next.loads.length) return;
    cancelAnimationFrame(liftAnim.current);
    fly(null);
    if (motion) {
      let first: number | undefined;
      const tick = (now: number) => {
        first ??= now;
        const k = Math.min(1, (now - first) / 340);
        fly(k < 1 ? { fruit: what, k } : null);
        if (k < 1) liftAnim.current = requestAnimationFrame(tick);
      };
      liftAnim.current = requestAnimationFrame(tick);
    }
    if (next.loads.length === 2)
      requestAnimationFrame(() =>
        section.current
          ?.querySelector<HTMLButtonElement>('[data-wagon-action="picnic"]')
          ?.focus({ preventScroll: true }),
      );
  }
  function show() {
    stop();
    cancelAnimationFrame(liftAnim.current);
    fly(null);
    apply(picnic(logical.current));
  }
  function replay(t: number) {
    apply({ ...logical.current, replay: t });
  }
  function advance() {
    stop();
    const f = logical.current.replay;
    replay(f >= 1 ? 0 : Math.min(1, f + 0.25));
  }
  function play() {
    stop();
    replay(0);
    if (!motion) return;
    let start: number | undefined;
    const tick = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / 3200);
      replay(t);
      if (t < 1) anim.current = requestAnimationFrame(tick);
    };
    anim.current = requestAnimationFrame(tick);
  }
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
      : null;
  }
  function insidePickup(q: Point, id: Produce) {
    return (
      Math.abs(q.x - patches[id].x) <= hitSize / 2 &&
      Math.abs(q.y - patches[id].y) <= hitSize / 2
    );
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (fair || !e.isPrimary || e.button !== 0 || grip.current) return;
    const q = point(e);
    if (!q) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    const old = logical.current,
      n = current(old).nose,
      target = e.target as Element,
      kind =
        Math.hypot(n.x - q.x, n.y - q.y) < 44 ||
        target.closest('[data-wagon-pony],[data-wagon-bed]')
          ? 'lead'
          : 'ground',
      candidate = nearestLoad(old),
      spot =
        candidate && insidePickup(q, candidate)
          ? candidate
          : target.closest<SVGElement>('[data-wagon-patch]')?.dataset
              .wagonPatch;
    grip.current = {
      id: e.pointerId,
      start: q,
      old,
      kind,
      spot: spot === 'apple' || spot === 'pumpkin' ? spot : null,
      finger: false,
      slop:
        e.pointerType === 'touch' &&
        candidate &&
        spot === candidate &&
        !target.closest('#pippa-actual-rig')
          ? 7 / (e.currentTarget.getScreenCTM()?.a || 1)
          : 3,
    };
  }
  function moved(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      q = point(e);
    if (!g || g.id !== e.pointerId || !q) return;
    if (Math.hypot(q.x - g.start.x, q.y - g.start.y) > g.slop) g.finger = true;
    if (g.kind === 'lead' && g.finger) {
      const n = current(g.old).nose;
      moveTo({ x: n.x + q.x - g.start.x, y: n.y + q.y - g.start.y });
    }
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      q = point(e);
    if (!g || !q || g.id !== e.pointerId) return;
    moved(e);
    if (!g.finger && (g.kind === 'ground' || g.spot)) {
      if (g.spot && nearestLoad(logical.current) === g.spot) {
        if (insidePickup(q, g.spot)) gather();
      } else {
        const n = current(logical.current).nose,
          d = Math.hypot(q.x - n.x, q.y - n.y),
          f = Math.min(1, 32 / Math.max(1, d));
        moveTo({ x: n.x + (q.x - n.x) * f, y: n.y + (q.y - n.y) * f });
      }
    }
    grip.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel() {
    const held = grip.current;
    if (held) {
      grip.current = null;
      apply(held.old);
    }
  }
  const activeFlight = !fair && motion ? flight : null;
  const forward = direction(p.axle, p.hip);
  const noseSide =
    forward.x * (p.nose.y - p.axle.y) - forward.y * (p.nose.x - p.axle.x);
  const top = Math.min(-24, noseSide - 14),
    bottom = Math.max(24, noseSide + 14);
  let flown: Point | null = null;
  if (activeFlight) {
    const fruit = activeFlight.fruit,
      k = activeFlight.k,
      from = patches[fruit],
      front = s.loads.indexOf(fruit) === 0 ? 8.6 : -8.6,
      u = direction(p.axle, p.hip);
    flown = {
      x: (1 - k) * from.x + k * (p.axle.x + u.x * front),
      y:
        (1 - k) * from.y +
        k * (p.axle.y + u.y * front) -
        Math.sin(Math.PI * k) * 19,
    };
  }
  const status = s.result === 'picnic' ? 'arrived' : s.result,
    manifest = fair ? view.loads : s.loads;
  return (
    <section
      ref={section}
      className="pippa-wagon"
      data-pumpkin-wagon=""
      data-wagon-phase={s.phase}
      data-wagon-motion={motion}
      data-wagon-result={s.result}
      data-wagon-loads={s.loads.join(',')}
      data-wagon-caught={s.caught?.part ?? ''}
      data-wagon-frame={idx}
      data-wagon-progress={s.replay}
      data-wagon-frame-count={count}
      data-wagon-loadable={near ?? ''}
    >
      <header>
        <h2 ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        <Tool id="home" label={c.home} press={onHome} />
      </header>
      <svg
        className="wagon-scene"
        ref={field}
        data-wagon-scene=""
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={fair ? c.arrived : c.scene}
        onPointerDown={down}
        onPointerMove={moved}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          if (fair) return;
          const map: Record<string, keyof typeof dirs> = {
            ArrowUp: 'north',
            ArrowDown: 'south',
            ArrowLeft: 'west',
            ArrowRight: 'east',
          };
          const dir = map[e.key];
          if (dir) {
            e.preventDefault();
            step(dir);
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            apply(backUp(logical.current));
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            gather();
          }
        }}
      >
        <image
          data-wagon-art=""
          href={fair ? meadow : orchard}
          width="600"
          height="400"
        />
        {[-1, 1].map((side, i) => (
          <g
            key={side}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline
              data-wagon-track={side}
              points={ruts[i]}
              stroke={fair ? '#847451' : '#916f44'}
              strokeWidth={fair ? 3 : 2.4}
              opacity={fair ? 0.8 : 0.83}
            />
            {fair && (
              <polyline
                data-wagon-travelled={side}
                points={prefix[i]}
                stroke="#f4d396"
                strokeWidth="1.4"
              />
            )}
          </g>
        ))}
        {!fair && (
          <>
            {fruits
              .filter((id) => !s.loads.includes(id))
              .map((id) => (
                <g key={id} data-wagon-patch={id} transform={xy(patches[id])}>
                  {near === id && (
                    <rect
                      data-wagon-pick-zone={id}
                      x={-hitSize / 2}
                      y={-hitSize / 2}
                      width={hitSize}
                      height={hitSize}
                      fill="transparent"
                    />
                  )}
                  <ellipse
                    rx="32"
                    ry="15"
                    cy="12"
                    fill="#809255"
                    opacity=".58"
                  />
                  <Crate id={id} width={47} />
                </g>
              ))}
            <Posts />
          </>
        )}
        {fair && (
          <path
            d={
              'M' +
              p.axle.x +
              ' ' +
              p.axle.y +
              'L' +
              p.hip.x +
              ' ' +
              p.hip.y +
              ' ' +
              p.nose.x +
              ' ' +
              p.nose.y
            }
            fill="none"
            stroke="#fff1b4"
            strokeWidth="47"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity=".48"
          />
        )}
        <g id="pippa-actual-rig">
          <Rig frame={view} hidden={activeFlight?.fruit} />
        </g>
        {activeFlight && flown && (
          <g data-wagon-lifting={activeFlight.fruit} transform={xy(flown)}>
            <Crate id={activeFlight.fruit} width={47 - 30 * activeFlight.k} />
          </g>
        )}
        {s.result === 'start' && (
          <g
            data-wagon-cue="lead"
            transform={xy(p.nose)}
            fill="none"
            strokeLinecap="round"
            pointerEvents="none"
          >
            {['#594b3d', '#fff3a7'].map((col, i) => (
              <g key={col} stroke={col} strokeWidth={i ? 2.8 : 5.7}>
                <path d="M0-8V-36" strokeDasharray="4 5" />
                <path d="m-6-31 6-8 6 8" />
              </g>
            ))}
          </g>
        )}
        {s.caught && (
          <g
            data-wagon-contact={s.caught.post}
            data-wagon-side={s.caught.side}
            transform={xy(s.caught.point)}
            pointerEvents="none"
          >
            <circle r="8" fill="none" stroke="#883e28" strokeWidth="4" />
            <circle r="8" fill="none" stroke="#ffe593" strokeWidth="2" />
            <path
              d="m-8-9-4-4m9 2-1-5m13 7 4-4"
              stroke="#943b28"
              strokeWidth="2.8"
            />
          </g>
        )}
      </svg>
      {fair && (
        <svg
          className="wagon-detail"
          data-wagon-detail=""
          viewBox={'-27 ' + top + ' 126 ' + (bottom - top)}
          aria-hidden="true"
        >
          <ellipse cx="22" cy="12" rx="47" ry="15" fill="#eed5a2" />
          <use
            href="#pippa-actual-rig"
            transform={
              'rotate(' +
              (-Math.atan2(p.hip.y - p.axle.y, p.hip.x - p.axle.x) * 180) /
                Math.PI +
              ') translate(' +
              -p.axle.x +
              ' ' +
              -p.axle.y +
              ')'
            }
          />
        </svg>
      )}
      <div className="wagon-info">
        <p role="status">{c[status]}</p>
        <div className="wagon-receipts">
          {[0, 1].map((i) => (
            <span data-wagon-manifest={i} key={i}>
              {manifest[i] ? (
                <ProducePicture fruit={manifest[i]} alt={c[manifest[i]]} />
              ) : (
                <svg viewBox="0 0 40 34" aria-label={c.empty} role="img">
                  <path
                    d="M3 7l4 20h27l3-20Zm5 6h24M9 21h22"
                    fill="none"
                    stroke="#cda977"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                  />
                </svg>
              )}
            </span>
          ))}
        </div>
      </div>
      {fair ? (
        <div className="wagon-final">
          <Tool id="play" label={c.play} press={play} />
          <Tool id="step" label={c.step} press={advance} />
          <Tool
            id="replay"
            label={c.replay}
            press={() => {
              stop();
              apply(opening());
            }}
          />
        </div>
      ) : (
        <div className="wagon-deck">
          <div className="wagon-pad">
            {(['north', 'west', 'south', 'east'] as const).map((dir) => (
              <Tool key={dir} id={dir} label={c[dir]} press={() => step(dir)} />
            ))}
          </div>
          <div className="wagon-jobs">
            <Tool
              id="back"
              label={c.back}
              cue={!!s.caught}
              press={() => apply(backUp(logical.current))}
            />
            {s.loads.length === 2 ? (
              <Tool id="picnic" label={c.picnic} cue press={show} />
            ) : (
              <Tool
                id="load"
                label={c.load}
                crate={near}
                cue={!!near && !s.caught}
                press={gather}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
