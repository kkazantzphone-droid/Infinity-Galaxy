import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { nestingCopy } from './copy';
import {
  Base,
  Cap,
  ClosedToy,
  Exhibit,
  Mouth,
  PaintLibrary,
  Token,
} from './Dolls';
import {
  X,
  Y,
  PARK,
  angle,
  centre,
  clamp,
  close,
  contactPoint,
  families,
  fitLid,
  floorDepth,
  exhibitPositions,
  type Revealed,
  fresh,
  liftCap,
  moveToy,
  outer,
  seat,
  sizes,
  small,
  twist,
  twistAndSeat,
  type Family,
  type FamilyToy,
  type Point,
} from './nesting';
import workArt from './work.webp';
import fairArt from './fair.webp';
import './nesting.css';
type Note =
  | 'first'
  | 'fit'
  | 'rim'
  | 'align'
  | 'turn'
  | 'closed'
  | 'ready'
  | 'fair'
  | 'found';
type Grip = 'cap' | 'toy' | 'turn' | 'reveal';
type OpenStep = 1 | 2 | 3 | 4;
type Display = { open: number; placed: Revealed };
type Gesture = {
  id: number;
  kind: Grip | 'owl' | 'fox';
  start: Point;
  original: FamilyToy;
  live: FamilyToy;
  note: Note;
  result: Note;
  display: Display;
  origin: Point;
  last: Point;
  moved: boolean;
};
const empty = () => ({ owl: fresh('owl'), fox: fresh('fox') });
const shut = (): Record<Family, Display> => ({
  owl: { open: 0, placed: {} },
  fox: { open: 0, placed: {} },
});
const midpoint = { x: X, y: Y };
const guests = { owl: '🦉', fox: '🦊' };
const noteFor = (t: FamilyToy): Note =>
  t.phase === 'lift'
    ? 'first'
    : t.phase === 'align' && t.cap.x === X && t.cap.y === Y
      ? 'turn'
      : t.phase;
const useful = (t: FamilyToy) =>
  t.phase === 'lift'
    ? 'lift'
    : t.phase === 'fit'
      ? 'above'
      : t.phase === 'align'
        ? t.cap.x === X && t.cap.y === Y
          ? 'turn-left'
          : 'close'
        : t.level === 1
          ? 'next'
          : 'keep';
const shifted = (p: Point, x: number, y: number) => ({
  x: p.x + x,
  y: p.y + y,
});
const revealPoints = (t: FamilyToy, d: Display) => {
  const g = exhibitPositions(t, d.open, d.placed);
  const candidates = [
    {
      point: g.outerCap,
      anchor: shifted(g.outerCap, 0, -52),
      dest: { x: 497, y: 137 },
    },
    {
      point: g.midBase,
      anchor: shifted(g.midBase, 0, -20),
      dest: { x: 253, y: 239 },
    },
    {
      point: g.midCap,
      anchor: shifted(g.midCap, 0, -31),
      dest: { x: 157, y: 148 },
    },
    {
      point: g.tiny,
      anchor: shifted(g.tiny, 0, -10),
      dest: { x: 283, y: 139 },
    },
  ] as const;
  return candidates[Math.min(3, Math.floor(d.open))] ?? candidates[0];
};
function Arrow({ from, to }: { from: Point; to: Point }) {
  const theta = Math.atan2(to.y - from.y, to.x - from.x),
    delta = Math.hypot(to.x - from.x, to.y - from.y);
  return (
    <g
      data-nest-cue=""
      transform={`translate(${from.x} ${from.y}) rotate(${(theta * 180) / Math.PI})`}
      pointerEvents="none"
    >
      <path
        d={`M0 0Q${delta / 2} -13 ${delta} 0l-10 -8m10 8 -13 3`}
        fill="none"
        stroke="#413626"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={`M0 0Q${delta / 2} -13 ${delta} 0l-10 -8m10 8 -13 3`}
        fill="none"
        stroke="#ffe58c"
        strokeWidth="3.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle r="5" fill="#ffe58c" stroke="#553716" strokeWidth="2" />
    </g>
  );
}
function Action({
  name,
  label,
  icon,
  press,
  disabled = false,
  selected,
  iconOnly = false,
}: {
  name: string;
  label: string;
  icon: ReactNode;
  press: () => void;
  disabled?: boolean;
  selected?: boolean;
  iconOnly?: boolean;
}) {
  return (
    <StoryButton
      data-nest-action={name}
      aria-label={label}
      aria-pressed={selected}
      title={label}
      press={press}
      disabled={disabled}
    >
      <span aria-hidden="true">{icon}</span>
      {!iconOnly && <b>{label}</b>}
    </StoryButton>
  );
}
export function NestingFamilies({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = nestingCopy(locale),
    [toys, setToys] = useState(empty),
    [family, select] = useState<Family>('owl'),
    [kept, keep] = useState<Family[]>([]),
    [fair, visit] = useState(false),
    [zoom, inspect] = useState<Family | null>(null),
    [views, setViews] = useState(shut),
    [note, say] = useState<Note>('first'),
    [held, holding] = useState(false),
    [scale, resize] = useState(1);
  const [history, save] = useState<Record<Family, FamilyToy[]>>({
    owl: [],
    fox: [],
  });
  const root = useRef<HTMLElement>(null),
    field = useRef<SVGSVGElement>(null),
    grab = useRef<Gesture | null>(null),
    focus = useRef('title');
  const t = toys[family],
    ready = kept.length === 2,
    phase = fair ? 'fair' : ready ? 'ready' : t.phase,
    s = sizes[t.level],
    child = sizes[small(t.level)],
    capGrip = shifted(t.cap, 0, -s.top * 0.49),
    childGrip = shifted(t.toy, 0, -(child.top + child.base) * 0.5);
  const phi = ((angle(t.yaw) + 90) % 180) - 90,
    turnGrip = shifted(t.cap, s.r * Math.sin((phi * Math.PI) / 180), -6);
  const handleRadius = 23 / scale;
  const write = (v: FamilyToy) => setToys((all) => ({ ...all, [family]: v }));
  const setView = (d: Display) => {
    if (zoom) setViews((all) => ({ ...all, [zoom]: d }));
  };
  const remember = (v: FamilyToy) =>
    save((all) => ({ ...all, [family]: [...all[family].slice(-39), v] }));
  const state = (v: FamilyToy, n = noteFor(v), next?: string) => {
    if (grab.current) return;
    remember(t);
    if (next) focus.current = next;
    write(v);
    say(n);
  };
  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const measure = () => {
      const v = el.getScreenCTM()?.a;
      if (v) resize(v);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!focus.current) return;
    const n = focus.current;
    focus.current = '';
    root.current
      ?.querySelector<HTMLElement>(
        n === 'title' ? 'h2' : `button[data-nest-action="${n}"]:not(:disabled)`,
      )
      ?.focus({ preventScroll: true });
  });
  function restart() {
    grab.current = null;
    focus.current = 'lift';
    setToys(empty());
    save({ owl: [], fox: [] });
    select('owl');
    keep([]);
    visit(false);
    inspect(null);
    setViews(shut());
    say('first');
    holding(false);
  }
  function choose(f: Family) {
    if (grab.current) return;
    if (fair) {
      inspect(f);
      focus.current = views[f].open === 4 ? 'shut' : 'open';
      say(views[f].open === 4 ? 'found' : 'fair');
    } else if (!kept.includes(f)) {
      select(f);
      say(noteFor(toys[f]));
      focus.current = useful(toys[f]);
    }
  }
  function undo() {
    const a = history[family],
      last = a.at(-1);
    if (last && !grab.current) {
      save((all) => ({ ...all, [family]: a.slice(0, -1) }));
      focus.current = useful(last);
      write(last);
      say(noteFor(last));
    }
  }
  function lower(x: number, y: number) {
    const m = moveToy(t, { x, y }),
      v = seat(m.toy);
    state(
      v,
      v.phase === 'align' ? 'align' : m.blocked ? 'rim' : 'fit',
      v.phase === 'align' ? 'close' : undefined,
    );
  }
  function changeOpen(n: number) {
    if (!zoom || grab.current) return;
    const d = views[zoom],
      target = clamp(Math.round(d.open) + n, 0, 4),
      placed = { ...d.placed };
    if (n < 0) delete placed[(target + 1) as OpenStep];
    setView({ open: target, placed });
    say(target === 4 ? 'found' : 'fair');
    focus.current =
      target === 0 ? 'open' : target === 4 ? 'shut' : n > 0 ? 'open' : 'shut';
  }
  function keepFamily() {
    if (t.level !== 2 || t.phase !== 'closed') return;
    const next = [...kept, family],
      other = family === 'owl' ? 'fox' : 'owl';
    keep(next);
    if (next.length === 2) {
      say('ready');
      focus.current = 'show';
    } else {
      select(other);
      say(noteFor(toys[other]));
      focus.current = useful(toys[other]);
    }
  }
  const showFair = () => {
    visit(true);
    inspect(null);
    say('fair');
    focus.current = kept[0] ?? 'owl';
  };
  const world = (e: PointerEvent<SVGSVGElement>) => {
    const box = field.current?.getScreenCTM();
    if (!box) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(box.inverse());
    return { x: p.x, y: p.y };
  };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (grab.current || e.button !== 0) return;
    const kind = (e.target as Element).closest<SVGElement>('[data-nest-grip]')
      ?.dataset.nestGrip as Gesture['kind'] | undefined;
    if (!kind) return;
    const p = world(e);
    const display = zoom ? views[zoom] : { open: 0, placed: {} },
      origin =
        kind === 'reveal' && zoom
          ? revealPoints(toys[zoom], display).point
          : kind === 'toy'
            ? t.toy
            : t.cap;
    grab.current = {
      kind,
      id: e.pointerId,
      start: p,
      original: t,
      live: t,
      note,
      result: note,
      display,
      origin,
      last: p,
      moved: false,
    };
    holding(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function motion(e: PointerEvent<SVGSVGElement>) {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const p = world(e),
      dx = p.x - g.start.x,
      dy = p.y - g.start.y;
    g.last = p;
    if (Math.hypot(dx, dy) > 2) g.moved = true;
    if (!g.moved) return;
    if (g.kind === 'owl' || g.kind === 'fox') return;
    if (g.kind === 'reveal') {
      if (!zoom) return;
      const k = (g.display.open + 1) as OpenStep;
      const point = shifted(g.origin, dx, dy);
      setView({
        open: g.display.open + 0.5,
        placed: { ...g.display.placed, [k]: point },
      });
      return;
    }
    if (g.kind === 'cap') {
      g.live = liftCap(g.live, shifted(g.origin, dx, dy));
      g.result = noteFor(g.live);
    }
    if (g.kind === 'toy') {
      const m = moveToy(g.live, shifted(g.origin, dx, dy));
      g.live = m.toy;
      g.result = m.blocked ? 'rim' : 'fit';
    }
    if (g.kind === 'turn') {
      const r = sizes[g.original.level].r,
        from = Math.asin(clamp((g.start.x - g.origin.x) / r, -1, 1)),
        to = Math.asin(clamp((p.x - g.origin.x) / r, -1, 1));
      g.live = twist(g.original, ((to - from) * 180) / Math.PI);
      g.result = 'turn';
    }
    write(g.live);
    say(g.result);
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    let g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) motion(e);
    g = grab.current;
    if (!g) return;
    grab.current = null;
    holding(false);
    if (field.current?.hasPointerCapture(e.pointerId))
      field.current.releasePointerCapture(e.pointerId);
    if (cancel) {
      if (g.kind === 'reveal') setView(g.display);
      else write(g.original);
      say(g.note);
      return;
    }
    if (g.kind === 'owl' || g.kind === 'fox') {
      if (!g.moved) choose(g.kind);
      return;
    }
    if (g.kind === 'reveal') {
      if (!zoom) return;
      const dy = g.last.y - g.start.y,
        dx = g.last.x - g.start.x,
        k = (g.display.open + 1) as OpenStep;
      if (dy < -38) {
        setView({
          open: k,
          placed: { ...g.display.placed, [k]: shifted(g.origin, dx, dy) },
        });
        say(k === 4 ? 'found' : 'fair');
        focus.current = k === 4 ? 'shut' : 'open';
      } else setView(g.display);
      return;
    }
    if (!g.moved) return;
    let v = g.live;
    if (g.kind === 'toy') v = seat(v);
    else if (g.kind === 'turn' || (g.kind === 'cap' && v.phase === 'align'))
      v = close(v);
    remember(g.original);
    write(v);
    say(v.phase !== g.live.phase ? noteFor(v) : g.result);
    if (v.phase !== g.original.phase) focus.current = useful(v);
  }
  const hit = (name: Gesture['kind'], p: Point, r = handleRadius) => (
    <circle
      data-nest-grip={name}
      cx={p.x}
      cy={p.y}
      r={r}
      fill="transparent"
      cursor="grab"
    />
  );
  const options = families.map((f) => (
    <Action
      key={f}
      name={f}
      label={c[f]}
      icon={guests[f]}
      press={() => choose(f)}
      selected={fair ? zoom === f : f === family}
      disabled={!fair && kept.includes(f)}
    />
  ));
  const capSet = t.cap.x === X && t.cap.y === Y,
    disp = zoom ? views[zoom] : null,
    closing = () => {
      const v = fitLid(t);
      state(v, noteFor(v), useful(v));
    };
  return (
    <section
      ref={root}
      className="nesting-families"
      data-nest-root=""
      data-phase={phase}
      data-family={family}
      data-level={t.level}
      data-result={note}
      data-zoom={zoom ?? ''}
      data-open={disp?.open ?? 0}
    >
      <header>
        <h2 tabIndex={-1}>{c.title}</h2>
        <Action name="home" label={c.home} icon="⌂" press={onHome} iconOnly />
      </header>
      <p aria-live="polite">{c[note]}</p>
      <svg
        ref={field}
        data-nest-field=""
        className="nest-field"
        aria-label={c.field}
        viewBox="0 0 600 400"
        onPointerDown={down}
        onPointerMove={motion}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
      >
        <PaintLibrary />
        <image
          href={fair ? fairArt : workArt}
          width="600"
          height="400"
          preserveAspectRatio="xMidYMid slice"
        />
        {!fair && !ready && (
          <>
            <ellipse
              cx="508"
              cy="155"
              rx="43"
              ry="7"
              fill="#9b6949"
              stroke="#efc775"
              strokeWidth="3"
            />
            <ellipse
              cx={X}
              cy={Y + s.base + 3}
              rx={s.r * 0.89}
              ry="6"
              fill="#66462c"
              opacity=".4"
            />
            <Mouth size={t.level} p={midpoint} />
            <g data-nest-part="toy" data-x={t.toy.x} data-y={t.toy.y}>
              <ClosedToy t={t} size={small(t.level)} foot={t.toy} />
            </g>
            <Base family={family} size={t.level} p={midpoint} />
            <g
              data-nest-part="cap"
              data-x={t.cap.x}
              data-y={t.cap.y}
              data-angle={angle(t.yaw)}
            >
              <Cap
                family={family}
                size={t.level}
                p={t.cap}
                yaw={t.yaw}
                raised={!capSet}
              />
            </g>
            {note === 'rim' && (
              <g
                transform={`translate(${contactPoint(t.level, t.toy).x} ${contactPoint(t.level, t.toy).y})`}
              >
                <circle r="9" stroke="#fff1a4" strokeWidth="3" fill="#b34b35" />
                <path d="M-3 -3 3 3m0 -6 -6 6" stroke="#fff" strokeWidth="2" />
              </g>
            )}
            {!held && t.phase === 'lift' && (
              <Arrow from={capGrip} to={shifted(PARK, 0, -s.top * 0.49)} />
            )}
            {!held && t.phase === 'fit' && Math.abs(t.toy.x - X) > 85 && (
              <Arrow from={childGrip} to={shifted(childGrip, 47, -46)} />
            )}
            {!held &&
              t.phase === 'align' &&
              (capSet ? (
                <Arrow
                  from={turnGrip}
                  to={shifted(
                    turnGrip,
                    -Math.sign(Math.sin((phi * Math.PI) / 180) || 1) * 44,
                    0,
                  )}
                />
              ) : (
                <Arrow from={capGrip} to={shifted(capGrip, -48, 32)} />
              ))}
            {t.phase !== 'closed' &&
              hit('cap', capGrip, Math.max(handleRadius, s.r * 0.65))}
            {t.phase === 'fit' &&
              hit('toy', childGrip, Math.max(handleRadius, child.r * 0.9))}
            {t.phase === 'align' && capSet && hit('turn', turnGrip)}
          </>
        )}
        {ready &&
          !fair &&
          [0, 1].map((i) => {
            const f = kept[i] ?? 'owl';
            return (
              <g
                key={f}
                transform={`translate(${i ? 438 : 213} 277) scale(.78) translate(-389 -322)`}
              >
                <Exhibit t={toys[f]} openness={0} />
              </g>
            );
          })}
        {fair &&
          (zoom ? [zoom] : kept).map((f, i) => {
            const chosen = zoom === f,
              d = chosen ? views[f] : { open: 0, placed: {} },
              plinth = kept.indexOf(f) === 0 ? 172 : 448;
            return (
              <g
                key={f}
                data-nest-display={f}
                data-charm={toys[f].charm}
                data-open={d.open}
                data-zoom={chosen}
                transform={
                  chosen
                    ? ''
                    : `translate(${plinth} 261) scale(.7) translate(-389 -322)`
                }
              >
                <Exhibit t={toys[f]} openness={d.open} placed={d.placed} />
                {chosen && d.open < 4 && Number.isInteger(d.open) && !held && (
                  <Arrow
                    from={revealPoints(toys[f], d).anchor}
                    to={shifted(
                      revealPoints(toys[f], d).anchor,
                      d.open % 2 === 0 ? 38 : -36,
                      -50,
                    )}
                  />
                )}
                {chosen &&
                  d.open < 4 &&
                  hit(
                    'reveal',
                    revealPoints(toys[f], d).anchor,
                    Math.max(handleRadius, 40),
                  )}
                {!chosen && (
                  <rect
                    data-nest-grip={f}
                    x="309"
                    y="126"
                    width="160"
                    height="198"
                    rx="30"
                    fill="transparent"
                    cursor="pointer"
                    aria-label={c[f]}
                    data-slot={i}
                  />
                )}
              </g>
            );
          })}
      </svg>
      <div className="nest-controls">
        {!fair && !ready && (
          <>
            <div>
              {options}
              <Action
                name="undo"
                label={c.undo}
                icon="↶"
                press={undo}
                disabled={history[family].length === 0}
              />
            </div>
            {t.phase === 'lift' && (
              <>
                <div>
                  <Action
                    name="lift"
                    label={c.lift}
                    icon="⇧"
                    press={() => state(liftCap(t, PARK), 'fit', 'above')}
                  />
                </div>
              </>
            )}
            {t.phase === 'fit' && (
              <>
                <div>
                  <Action
                    name="above"
                    label={c.above}
                    icon="⌒"
                    press={() => state(centre(t), 'fit', 'insert')}
                  />
                  <Action
                    name="insert"
                    label={c.insert}
                    icon="⇣"
                    press={() => lower(t.toy.x, Y + floorDepth(t.level) + 4)}
                  />
                </div>
                <div>
                  <Action
                    name="left"
                    label={c.left}
                    icon="←"
                    press={() => lower(t.toy.x - 8, t.toy.y)}
                    iconOnly
                  />
                  <Action
                    name="up"
                    label={c.up}
                    icon="↑"
                    press={() => lower(t.toy.x, t.toy.y - 20)}
                    iconOnly
                  />
                  <Action
                    name="down"
                    label={c.down}
                    icon="↓"
                    press={() => lower(t.toy.x, t.toy.y + 18)}
                    iconOnly
                  />
                  <Action
                    name="right"
                    label={c.right}
                    icon="→"
                    press={() => lower(t.toy.x + 8, t.toy.y)}
                    iconOnly
                  />
                </div>
              </>
            )}
            {t.level === 1 && (t.phase === 'lift' || t.phase === 'fit') && (
              <div>
                {(['star', 'heart', 'leaf'] as const).map((ch) => (
                  <Action
                    key={ch}
                    name={ch}
                    label={c[ch]}
                    icon={
                      <svg viewBox="-16 -16 32 32">
                        <Token kind={ch} />
                      </svg>
                    }
                    press={() => state({ ...t, charm: ch })}
                    selected={t.charm === ch}
                  />
                ))}
              </div>
            )}
            {t.phase === 'align' && (
              <>
                <div>
                  <Action
                    name="close"
                    label={c.close}
                    icon="⇩"
                    press={closing}
                  />
                </div>
                <div>
                  {([-1, 1] as const).map((sign) => (
                    <Action
                      key={sign < 0 ? 'turn-left' : 'turn-right'}
                      name={sign < 0 ? 'turn-left' : 'turn-right'}
                      label={sign < 0 ? c.turnLeft : c.turnRight}
                      icon={sign < 0 ? '↶' : '↷'}
                      press={() => {
                        const v = twistAndSeat(t, sign * 30);
                        state(
                          v,
                          noteFor(v),
                          v.phase === 'closed' ? useful(v) : undefined,
                        );
                      }}
                    />
                  ))}
                </div>
              </>
            )}
            {t.phase === 'closed' && (
              <div>
                {t.level === 1 ? (
                  <Action
                    name="next"
                    label={c.next}
                    icon="🪆"
                    press={() => state(outer(t), 'first', 'lift')}
                  />
                ) : (
                  <Action
                    name="keep"
                    label={c.keep}
                    icon="♡"
                    press={keepFamily}
                  />
                )}
              </div>
            )}
          </>
        )}
        {ready && !fair && (
          <div>
            <Action name="show" label={c.show} icon="✧" press={showFair} />
          </div>
        )}
        {fair && (
          <>
            <div>{options}</div>
            {zoom && disp && (
              <div>
                <Action
                  name="open"
                  label={c.open}
                  icon="⇧"
                  press={() => changeOpen(1)}
                  disabled={disp.open >= 4}
                />
                <Action
                  name="shut"
                  label={c.shut}
                  icon="⇩"
                  press={() => changeOpen(-1)}
                  disabled={disp.open <= 0}
                />
                <Action
                  name="both"
                  label={c.both}
                  icon="🪆"
                  press={() => {
                    focus.current = zoom;
                    inspect(null);
                    say('fair');
                  }}
                />
              </div>
            )}
            <div>
              <Action name="again" label={c.again} icon="↶" press={restart} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
