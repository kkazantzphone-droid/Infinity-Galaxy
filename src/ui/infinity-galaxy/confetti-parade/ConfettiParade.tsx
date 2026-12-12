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
import { confettiCopy } from './copy';
import {
  Balloon,
  Banner,
  BrassLeaf,
  ContactShadow,
  Felt,
  Inks,
  Tissue,
} from './PaperArt';
import {
  decorated,
  discharge,
  dist,
  flags,
  heldCount,
  kinds,
  move,
  peg,
  pose,
  projection,
  settle,
  start,
  touchOnWay,
  undo,
  type Flag,
  type Kind,
  type Paper,
  type Point,
  type State,
} from './paper';
import booth from './booth.webp';
import parade from './parade.webp';
import './confetti.css';
type Command =
  | 'home'
  | 'rub'
  | 'ground'
  | 'undo'
  | 'step'
  | 'parade'
  | 'replay'
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | Flag;
const symbols: Record<Command, string> = {
  home: 'M3 8l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 3v21M21 8v21',
  rub: 'M3 18q4-3 8 0t8 0 9 0v9H3ZM4 8h20l-5-4m5 4-5 4',
  ground: 'M4 27 23 9m-17 12Q2 3 27 3q5 18-14 21z',
  undo: 'M5 10 2 17l8 3m-7-3q20-18 25 8',
  step: 'm4 7 12 9-12 9Zm18 0v18',
  parade: 'M6 29V4m1 1q8-5 13 0 4 3 10 0v13q-6 3-10 0-5-4-13 0',
  replay: 'M5 18a11 11 0 1 1 5 8M4 7l1 11 9-2',
  up: 'M16 28V4m-9 10 9-10 9 10',
  down: 'M16 4v24m-9-10 9 10 9-10',
  left: 'M28 16H4m10-9L4 16l10 9',
  right: 'M4 16h24l-10-9m10 9-10 9',
  sun: 'M16 9a7 7 0 1 0 .1 0ZM16 2v3m0 22v3M2 16h3m22 0h3M5 5l3 3m16 16 3 3M5 27l3-3M24 8l3-3',
  moon: 'M22 4C8-1 0 18 10 26q11 9 20-5-11 5-16-5-2-6 8-12Z',
};
const shifts = {
  up: [0, -16],
  down: [0, 16],
  left: [-16, 0],
  right: [16, 0],
} as const;
const isFlag = (v: string | null): v is Flag => v === 'sun' || v === 'moon';
function Icon({ id }: { id: Command }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={symbols[id]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function Piece({
  p,
  s,
  local = false,
}: {
  p: Paper;
  s: State;
  local?: boolean;
}) {
  const w = pose(p, s),
    x = local && p.state === 'pasted' ? p.local.x : w.x,
    y = local && p.state === 'pasted' ? p.local.y : w.y - w.z;
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') rotate(' + w.angle + ')'}
      data-confetti-piece={p.kind}
      data-state={p.state}
      data-x={w.x}
      data-y={w.y}
      data-height={w.z}
      data-angle={w.angle}
      data-flag={p.state === 'pasted' ? p.flag : undefined}
      data-local-x={p.state === 'pasted' ? p.local.x : undefined}
      data-local-y={p.state === 'pasted' ? p.local.y : undefined}
    >
      <Tissue kind={p.kind} />
    </g>
  );
}
const notes = {
  start: 'start',
  rub: 'charged',
  weak: 'weak',
  carry: 'carry',
  ground: 'grounded',
  fall: 'fall',
  miss: 'miss',
  one: 'one',
  both: 'both',
  undo: 'peeled',
} as const;
type Grip = {
  id: number;
  mode: 'balloon' | 'leaf' | 'board' | 'flag';
  flag: Flag | null;
  start: Point;
  old: State;
  oldLeaf: Point;
  offset: Point;
  target: Point;
  moved: boolean;
  contact: boolean;
};
export function ConfettiParade({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = confettiCopy(locale),
    motion = useStoryMotion(),
    [s, show] = useState(start),
    [night, evening] = useState(false),
    [leaf, drawLeaf] = useState(peg),
    [helper, help] = useState(false),
    [wave, waveAt] = useState<{ f: Flag; t: number } | null>(null);
  const state = useRef(s),
    leafRef = useRef(leaf),
    element = useRef<SVGSVGElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    raf = useRef(0),
    reduced = useRef(!motion);
  const falling = s.pieces.some((p) => p.state === 'falling'),
    carry = heldCount(s) > 0,
    complete = decorated(s).length === 2,
    canUndo = s.pieces.some((p) => p.state === 'pasted'),
    liveWave = !!wave && wave.t < 1;
  function apply(v: State) {
    state.current = v;
    show(v);
  }
  function setLeaf(p: Point) {
    leafRef.current = p;
    drawLeaf(p);
  }
  function stopHelper() {
    cancelAnimationFrame(raf.current);
    help(false);
  }
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [night]);
  useEffect(() => {
    reduced.current = !motion;
  }, [motion]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => {
    if (!motion || (!falling && !liveWave)) return;
    let frame = 0,
      prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, Math.min(0.09, (now - prev) / 1000));
      prev = Math.max(prev, now);
      if (falling) apply(settle(state.current, dt));
      if (liveWave)
        waveAt((w) => (w ? { ...w, t: Math.min(1, w.t + dt / 0.95) } : w));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [falling, liveWave, motion]);
  const wasFalling = useRef(false);
  const waveFlag = wave?.f;
  useLayoutEffect(() => {
    if (!section.current?.contains(document.activeElement)) {
      let next: Command = carry ? 'sun' : 'rub';
      if (night) next = waveFlag ?? 'replay';
      else if (falling) next = 'step';
      else if (wasFalling.current && complete) next = 'parade';
      section.current
        ?.querySelector<HTMLButtonElement>(
          '[data-confetti-action="' + next + '"]',
        )
        ?.focus({ preventScroll: true });
    }
    wasFalling.current = falling;
  }, [falling, complete, carry, night, liveWave, waveFlag]);
  function steer(p: Point) {
    setLeaf(peg);
    apply(move(state.current, p));
  }
  function aimPaper(k: Kind) {
    const bit = state.current.pieces.find(
      (p) => p.kind === k && p.state === 'free',
    );
    if (bit && bit.state === 'free') steer({ x: bit.p.x, y: bit.p.y - 56 });
  }
  function aimFlag(f: Flag) {
    const p = flags[f];
    steer({ x: p.x + 45, y: p.y + 64 - 56 });
  }
  function rub() {
    stopHelper();
    setLeaf(peg);
    const before = state.current;
    const targets: Point[] = [];
    if (
      before.b.x < 110 ||
      before.b.x > 240 ||
      before.b.y < 86 ||
      before.b.y > 139
    )
      targets.push(
        { x: before.b.x, y: 182 },
        { x: 175, y: 182 },
        { x: 175, y: 112 },
      );
    targets.push({ x: 234, y: 112 }, { x: 112, y: 112 });
    const route: Point[] = [];
    let from = before.b;
    for (const to of targets) {
      const n = Math.max(1, Math.ceil(dist(from, to) / 5));
      for (let i = 1; i <= n; i++)
        route.push({
          x: from.x + ((to.x - from.x) * i) / n,
          y: from.y + ((to.y - from.y) * i) / n,
        });
      from = to;
    }
    let index = 0;
    let epoch: number | undefined;
    help(true);
    function frame(now: number) {
      epoch ??= now;
      const until = reduced.current
        ? route.length
        : Math.min(
            route.length,
            Math.floor(((now - epoch) * route.length) / 650) + 1,
          );
      let current = state.current;
      while (index < until) {
        const p = route[index++];
        if (p) current = move(current, p);
      }
      apply(current);
      if (
        index < route.length &&
        !current.pieces.some((p) => p.state === 'falling')
      )
        raf.current = requestAnimationFrame(frame);
      else help(false);
    }
    if (reduced.current) frame(0);
    else raf.current = requestAnimationFrame(frame);
  }
  function touchLeaf() {
    stopHelper();
    const b = state.current.b,
      hit = touchOnWay(b, leafRef.current, b) ?? { x: b.x - 37, y: b.y + 16 };
    setLeaf(hit);
    apply(discharge(state.current));
  }
  function replay() {
    stopHelper();
    grip.current = null;
    apply(start());
    setLeaf(peg);
    waveAt(null);
    evening(false);
  }
  function run(id: Command) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      replay();
      return;
    }
    if (id === 'step') {
      if (night)
        waveAt((w) => (w ? { ...w, t: Math.min(1, w.t + 0.25) } : null));
      else apply(settle(state.current, 0.24));
      return;
    }
    if (night) {
      if (isFlag(id)) waveAt({ f: id, t: 0 });
      return;
    }
    if (falling) return;
    if (id === 'rub') rub();
    else if (id === 'ground') touchLeaf();
    else if (id === 'undo') {
      stopHelper();
      setLeaf(peg);
      apply(undo(state.current));
    } else if (id === 'parade' && complete) {
      stopHelper();
      evening(true);
    } else if (isFlag(id)) {
      stopHelper();
      aimFlag(id);
    } else if (id in shifts) {
      const [x, y] = shifts[id as keyof typeof shifts];
      stopHelper();
      steer({ x: state.current.b.x + x, y: state.current.b.y + y });
    }
  }
  function point(e: PointerEvent<SVGSVGElement>): Point | null {
    const m = element.current?.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0 || grip.current || falling) return;
    const p = point(e);
    if (!p) return;
    stopHelper();
    const target = e.target as Element,
      raw =
        target
          .closest('[data-confetti-flag]')
          ?.getAttribute('data-confetti-flag') ?? null,
      f = isFlag(raw) ? raw : null;
    if (night && !f) return;
    const b = state.current.b,
      l = leafRef.current,
      r = 23 / (element.current?.getScreenCTM()?.a ?? 1),
      dl = dist(p, l),
      db = dist(p, b);
    const directLeaf = !!target.closest('[data-confetti-ground]'),
      directBalloon = !!target.closest('[data-confetti-balloon]');
    const mode = night
      ? 'flag'
      : directLeaf
        ? 'leaf'
        : directBalloon
          ? 'balloon'
          : dl <= r && dl < db
            ? 'leaf'
            : db <= r
              ? 'balloon'
              : 'board';
    let dest = { x: p.x, y: p.y - 56 };
    if (mode === 'board' && !f) {
      const candidates = state.current.pieces
          .filter(
            (v): v is Extract<Paper, { state: 'free' }> => v.state === 'free',
          )
          .map((v) => ({ v, dist: dist(p, v.p) }))
          .sort((a, b) => a.dist - b.dist),
        first = candidates[0];
      if (first && first.dist <= r)
        dest = { x: first.v.p.x, y: first.v.p.y - 56 };
      else if (target.closest('[data-confetti-felt]'))
        dest = { x: p.x, y: p.y - 26 };
    }
    grip.current = {
      id: e.pointerId,
      mode,
      flag: f,
      start: p,
      old: state.current,
      oldLeaf: l,
      offset: {
        x: p.x - (mode === 'leaf' ? l.x : b.x),
        y: p.y - (mode === 'leaf' ? l.y : b.y),
      },
      target: dest,
      moved: false,
      contact: false,
    };
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      p = point(e);
    if (!g || !p || g.id !== e.pointerId || g.contact) return;
    if (dist(p, g.start) > 2) g.moved = true;
    if (!g.moved) return;
    if (g.mode === 'balloon')
      steer({ x: p.x - g.offset.x, y: p.y - g.offset.y });
    if (g.mode === 'board') steer({ x: p.x, y: p.y - 56 });
    if (g.mode === 'leaf') {
      const next = { x: p.x - g.offset.x, y: p.y - g.offset.y },
        hit = touchOnWay(state.current.b, leafRef.current, next);
      setLeaf(hit ?? next);
      if (hit) {
        g.contact = true;
        apply(discharge(state.current));
      }
    }
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    if (!cancel) drag(e);
    grip.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      apply(g.old);
      setLeaf(g.oldLeaf);
      return;
    }
    if (!g.moved) {
      if (
        g.mode === 'balloon' &&
        s.b.x >= 110 &&
        s.b.x <= 240 &&
        s.b.y >= 86 &&
        s.b.y <= 139
      )
        rub();
      if (g.mode === 'flag' && g.flag) run(g.flag);
      if (g.mode === 'board') steer(g.target);
      if (g.mode === 'leaf') touchLeaf();
    } else if (g.mode === 'leaf' && !g.contact) setLeaf(peg);
  }
  const snapshot = s.pieces.filter((p) => p.state !== 'pasted'),
    floor = projection(s.b);
  const button = (id: Command, disabled = false) => (
    <StoryButton
      key={id}
      data-confetti-action={id}
      aria-label={c[id]}
      title={c[id]}
      disabled={disabled}
      press={() => run(id)}
    >
      <Icon id={id} />
      {!(id in shifts) && id !== 'home' && <span>{c[id]}</span>}
    </StoryButton>
  );
  return (
    <section
      ref={section}
      className="nori-confetti"
      data-confetti-parade=""
      data-confetti-phase={night ? 'parade' : 'booth'}
      data-confetti-charge={s.q}
      data-confetti-rubbed={s.rubbed}
      data-confetti-result={s.note}
      data-confetti-helper={helper ? 'moving' : 'idle'}
    >
      <header>
        <h2 tabIndex={-1} ref={heading}>
          {c.title}
        </h2>
        {button('home')}
      </header>
      <svg
        ref={element}
        className="confetti-field"
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        data-confetti-field=""
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          const key: Record<string, Command> = {
            ArrowUp: 'up',
            ArrowDown: 'down',
            ArrowLeft: 'left',
            ArrowRight: 'right',
            ' ': night ? 'step' : falling ? 'step' : 'ground',
            Enter: night ? 'sun' : falling ? 'step' : 'rub',
          };
          const id = key[e.key];
          if (id) {
            e.preventDefault();
            run(id);
          }
        }}
      >
        <image
          href={night ? parade : booth}
          width="600"
          height="400"
          data-confetti-art=""
        />
        <Inks />
        {!night && <Felt />}
        {(['sun', 'moon'] as const).map((f) => (
          <Banner
            key={f}
            flag={f}
            final={night}
            shear={
              night && wave?.f === f ? Math.sin(wave.t * 2 * Math.PI) * 0.17 : 0
            }
          >
            {s.pieces
              .filter(
                (p): p is Extract<Paper, { state: 'pasted' }> =>
                  p.state === 'pasted' && p.flag === f,
              )
              .sort((a, b) => a.order - b.order)
              .map((p) => (
                <Piece key={p.kind} p={p} s={s} local />
              ))}
          </Banner>
        ))}
        {!night && (
          <>
            <ellipse
              data-confetti-balloon-shadow=""
              cx={floor.x}
              cy={floor.y}
              rx="22"
              ry="7"
              fill="#795847"
              opacity=".23"
            />
            {snapshot.map((p) => {
              const w = pose(p, s);
              return <ContactShadow key={p.kind} x={w.x} y={w.y} z={w.z} />;
            })}
            {snapshot
              .filter((p) => p.state === 'free')
              .map((p) => (
                <Piece key={p.kind} p={p} s={s} />
              ))}
            <Balloon b={s.b} q={s.q} cue={s.note === 'start'} />
            {snapshot
              .filter((p) => p.state !== 'free')
              .map((p) => (
                <Piece key={p.kind} p={p} s={s} />
              ))}
            <BrassLeaf
              position={leaf}
              connected={s.q === 0 && dist(leaf, peg) > 1}
            />
          </>
        )}
      </svg>
      <p className="confetti-instruction" aria-live="polite">
        {night ? c.ending : c[notes[s.note]]}
      </p>
      {night ? (
        <div className="confetti-tools">
          {button('sun')}
          {button('moon')}
          {liveWave && button('step')}
          {button('replay')}
        </div>
      ) : (
        <>
          <div className="confetti-picks">
            {carry ? (
              <>
                {button('sun', falling)}
                {button('moon', falling)}
              </>
            ) : (
              kinds
                .filter((k) =>
                  s.pieces.some((p) => p.kind === k && p.state === 'free'),
                )
                .map((k) => (
                  <StoryButton
                    key={k}
                    disabled={falling}
                    data-confetti-aim={k}
                    aria-label={c[k === 'moon' ? 'crescent' : k]}
                    title={c[k === 'moon' ? 'crescent' : k]}
                    press={() => {
                      stopHelper();
                      aimPaper(k);
                    }}
                  >
                    <svg viewBox="-18 -18 36 36" aria-hidden="true">
                      <Tissue kind={k} />
                    </svg>
                  </StoryButton>
                ))
            )}
          </div>
          <div className="confetti-deck">
            <div className="confetti-pad">
              {(['up', 'left', 'down', 'right'] as const).map((id) =>
                button(id, falling),
              )}
            </div>
            <div className="confetti-tools">
              {falling ? (
                button('step')
              ) : (
                <>
                  {button('rub')}
                  {button('ground')}
                  {canUndo && button('undo')}
                  {complete && button('parade')}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
