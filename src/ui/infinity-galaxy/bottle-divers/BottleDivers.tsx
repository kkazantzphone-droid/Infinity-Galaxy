import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  advance,
  current,
  initial,
  pressure,
  surface,
  toys,
  type Diver,
  type Trip,
} from './buoyancy';
import { diversCopy } from './copy';
import { Bottle, Well, Art, type Piece } from './Toy';
import studio from './studio.webp';
import cabinet from './cabinet.webp';
import './bottle-divers.css';
const divers: Diver[] = ['crab', 'turtle'];
const fresh = () => ({ crab: initial('crab'), turtle: initial('turtle') });
type Side = 'left' | 'right';
function Stamp({ piece }: { piece: Piece }) {
  return (
    <svg viewBox="-25 -44 50 51" aria-hidden="true">
      <Art
        piece={piece}
        x={0}
        y={piece === 'scallop' || piece === 'spiral' ? -36 : 1}
        size={49}
      />
    </svg>
  );
}
function Button({
  id,
  label,
  icon,
  press,
  disabled = false,
  selected,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  press: () => void;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <StoryButton
      data-diver-action={id}
      aria-pressed={selected}
      press={press}
      disabled={disabled}
    >
      <i aria-hidden="true">{icon}</i>
      <span>{label}</span>
    </StoryButton>
  );
}
type Finger = { side: Side; start: number; x: number };
type Hold = {
  original: Trip;
  originalManual: boolean;
  firstCue: boolean;
  start: number;
  value: number;
  moved: boolean;
  multi: boolean;
  fingers: Map<number, Finger>;
};
export function BottleDivers({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = diversCopy(locale),
    motion = useStoryMotion(),
    [all, save] = useState(fresh),
    [id, choose] = useState<Diver>('crab'),
    [kept, keep] = useState<Diver[]>([]),
    [finished, show] = useState(false),
    [manual, pause] = useState(false),
    [cue, guide] = useState(true),
    [early, warn] = useState(false),
    [restart, newRun] = useState(0),
    [play, encore] = useState<{ id: Diver; at: number } | null>(null);
  const trip = all[id],
    f = current(trip),
    phase = finished ? 'museum' : kept.length === 2 ? 'ready' : 'work',
    playing = play?.id;
  const field = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    page = useRef(''),
    nextFocus = useRef<string | null>(null),
    hand = useRef<Hold | null>(null);
  useLayoutEffect(() => {
    const key = phase + ':' + id + (f.mark === 'home' ? ':home' : '');
    if (page.current === key && !nextFocus.current) return;
    const first = !page.current;
    page.current = key;
    const target =
      nextFocus.current ??
      (phase === 'ready'
        ? 'museum'
        : f.mark === 'home'
          ? 'keep'
          : f.s >= 1
            ? 'ease'
            : 'squeeze');
    nextFocus.current = null;
    if (first || phase === 'museum')
      heading.current?.focus({ preventScroll: true });
    else
      root.current
        ?.querySelector<HTMLButtonElement>(
          '[data-diver-action="' + target + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [phase, id, f.s, f.mark]);
  useEffect(() => {
    if (!motion || phase !== 'work' || !trip.running || manual) return;
    let last = 0,
      idle = 0,
      carry = 0;
    const tick = (now: number) => {
      if (last) carry += Math.min(0.1, (now - last) / 1000);
      last = now;
      const count = Math.floor(carry * 40);
      if (count) {
        carry -= count / 40;
        save((a) =>
          a[id].running ? { ...a, [id]: advance(a[id], count) } : a,
        );
      }
      idle = requestAnimationFrame(tick);
    };
    idle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(idle);
  }, [motion, phase, trip.running, manual, id]);
  useEffect(() => {
    if (!motion || !playing) return;
    const frames = all[playing].frames;
    let last = 0,
      clock = 0,
      token = 0;
    const tick = (now: number) => {
      if (last) clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      encore((previous) => {
        if (!previous || previous.id !== playing) return previous;
        let at = previous.at;
        while (
          at + 1 < frames.length &&
          (frames[at + 1]?.t ?? Infinity) <= clock
        )
          at++;
        return at === frames.length - 1
          ? null
          : at === previous.at
            ? previous
            : { id: playing, at };
      });
      token = requestAnimationFrame(tick);
    };
    token = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(token);
  }, [motion, playing, all, restart]);
  function adjust(s: number) {
    const n = Math.max(0, Math.min(1, s));
    const active = document.activeElement?.getAttribute('data-diver-action');
    if (n === 1 && active === 'squeeze') nextFocus.current = 'step';
    if (n === 0 && (active === 'ease' || active === 'open'))
      nextFocus.current = 'step';
    guide(false);
    warn(false);
    save((a) => ({ ...a, [id]: pressure(a[id], n) }));
  }
  function step() {
    pause(true);
    guide(false);
    warn(false);
    save((a) => ({ ...a, [id]: advance(a[id], 30) }));
  }
  function store() {
    if (f.mark !== 'home') {
      warn(true);
      return;
    }
    const ks = [...kept, id];
    keep(ks);
    warn(false);
    guide(false);
    pause(false);
    if (ks.length < 2) choose(id === 'crab' ? 'turtle' : 'crab');
  }
  function switchTo(k: Diver) {
    if (!kept.includes(k)) {
      choose(k);
      pause(false);
      warn(false);
    }
  }
  function watch(k: Diver) {
    if (motion) newRun((n) => n + 1);
    encore((w) => {
      if (!motion && w?.id === k) {
        const frames = all[k].frames;
        const end = Math.min(frames.length - 1, w.at + 30);
        let next = w.at;
        do {
          next++;
          const mark = frames[next]?.mark;
          if (mark === 'catch' || mark === 'bottom' || mark === 'surface')
            break;
        } while (next < end);
        return next >= frames.length - 1 ? null : { id: k, at: next };
      }
      return { id: k, at: 0 };
    });
  }
  function reset() {
    hand.current = null;
    encore(null);
    choose('crab');
    save(fresh());
    keep([]);
    show(false);
    guide(true);
    warn(false);
    pause(false);
  }
  function world(e: PointerEvent<Element>) {
    const matrix = field.current?.getScreenCTM();
    return matrix
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()).x
      : null;
  }
  function rebase(h: Hold) {
    h.start = h.value;
    for (const finger of h.fingers.values()) finger.start = finger.x;
  }
  function down(e: PointerEvent<HTMLDivElement>, side: Side) {
    const x = world(e);
    if (x === null || f.mark === 'home' || e.button !== 0) return;
    const h = hand.current ?? {
      original: trip,
      originalManual: manual,
      firstCue: cue,
      start: f.s,
      value: f.s,
      moved: false,
      multi: false,
      fingers: new Map<number, Finger>(),
    };
    if ([...h.fingers.values()].some((p) => p.side === side)) return;
    rebase(h);
    h.multi ||= h.fingers.size > 0;
    h.fingers.set(e.pointerId, { side, x, start: x });
    hand.current = h;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current,
      pt = h?.fingers.get(e.pointerId),
      x = world(e);
    if (!h || !pt || x === null) return;
    pt.x = x;
    let n = 0;
    for (const p of h.fingers.values())
      n += (p.x - p.start) * (p.side === 'left' ? 1 : -1);
    const amount = Math.max(
      0,
      Math.min(1, h.start + n / (38 * h.fingers.size)),
    );
    if (Math.abs(x - pt.start) > 1) h.moved = true;
    if (Math.abs(h.value - amount) > 0.0001) {
      h.value = amount;
      adjust(amount);
    }
  }
  function up(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current;
    if (!h?.fingers.has(e.pointerId)) return;
    move(e);
    h.fingers.delete(e.pointerId);
    if (h.fingers.size) {
      rebase(h);
      return;
    }
    hand.current = null;
    if (!h.moved && !h.multi) adjust(h.start + 0.25);
  }
  function cancel(e: PointerEvent<HTMLDivElement>) {
    const h = hand.current;
    if (!h?.fingers.has(e.pointerId)) return;
    hand.current = null;
    pause(h.originalManual);
    guide(h.firstCue);
    warn(false);
    save((a) => ({ ...a, [id]: h.original }));
  }
  const note = finished
    ? 'show'
    : phase === 'ready'
      ? 'ready'
      : early
        ? 'empty'
        : f.mark === 'home'
          ? 'homeShell'
          : f.mark === 'catch'
            ? 'catch'
            : f.mark === 'bottom'
              ? 'bottom'
              : f.mark === 'surface'
                ? 'surface'
                : f.mark === 'start'
                  ? kept.length
                    ? 'again'
                    : 'start'
                  : f.y === surface && !trip.running
                    ? 'weak'
                    : f.v < 0 || f.s === 0
                      ? 'rise'
                      : 'dive';
  return (
    <section
      className="bottle-divers"
      data-diver-root=""
      data-phase={phase}
      data-active={id}
      data-order={kept.join(',')}
      data-s={f.s}
      data-mark={f.mark}
      ref={root}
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
          {c.title}
        </h2>
        <Button id="home" label={c.home} press={onHome} icon="🗺" />
      </header>
      <svg
        ref={field}
        data-diver-field=""
        viewBox="0 0 600 400"
        aria-label={c.title}
      >
        <image
          href={finished ? cabinet : studio}
          data-diver-art=""
          width="600"
          height="400"
        />
        {finished ? (
          kept.map((k, i) => {
            const a = all[k],
              at = play?.id === k ? play.at : a.frames.length - 1;
            return (
              <g
                key={k}
                data-diver-mount={k}
                transform={
                  'translate(' + (i === 0 ? 218 : 427) + ' 42) scale(.83)'
                }
              >
                <Well trip={a} at={at} kind={k} chart />
                <foreignObject x="-74" y="70" width="177" height="286">
                  <StoryButton
                    className="diver-clear"
                    aria-label={c.watch + ' · ' + c[k]}
                    press={() => watch(k)}
                  />
                </foreignObject>
              </g>
            );
          })
        ) : (
          <g>
            <Bottle s={f.s} />
            <g transform={'translate(' + toys[id].x + ' 0)'}>
              <Well trip={trip} at={trip.frames.length - 1} kind="work" />
            </g>
            {(['left', 'right'] as const).map((side) => {
              const left = side === 'left',
                x = left ? 182 + 38 * f.s : 518 - 38 * f.s;
              return (
                <g
                  key={side}
                  transform={'translate(' + x + ' 205)'}
                  data-diver-side={side}
                  data-x={x}
                >
                  <path
                    d="M-10 -25Q-13 -32 0 -33Q13 -32 11 -24L11 25Q9 33 0 34Q-11 34 -11 24Z"
                    fill="#df9752"
                    stroke="#674b35"
                    strokeWidth="3"
                  />
                  <path
                    d="M-4 -21v42M3 -21v42"
                    stroke="#ffda91"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {phase === 'work' && (
                    <foreignObject x="-47" y="-49" width="94" height="98">
                      <div
                        data-diver-grip={side}
                        className="diver-grip"
                        onPointerDown={(e) => down(e, side)}
                        onPointerMove={move}
                        onPointerUp={up}
                        onPointerCancel={cancel}
                        onLostPointerCapture={cancel}
                      />
                    </foreignObject>
                  )}
                </g>
              );
            })}
            {cue && (
              <g
                data-diver-cue=""
                pointerEvents="none"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {['#59412c', '#ffed95'].map((col, i) => (
                  <path
                    key={col}
                    stroke={col}
                    strokeWidth={i ? 4.5 : 9}
                    d="M183 205H218M208 196L219 205L208 214"
                  />
                ))}
              </g>
            )}
          </g>
        )}
      </svg>
      <p className="diver-note" aria-live="polite">
        {c[note]}
        {(!motion || manual) && phase === 'work' && trip.running
          ? ' ' + c.manual
          : ''}
      </p>
      {phase === 'work' && (
        <>
          <div className="diver-palette">
            {divers.map((k) => (
              <Button
                id={k}
                key={k}
                label={c[k]}
                icon={<Stamp piece={k} />}
                press={() => switchTo(k)}
                selected={id === k}
                disabled={kept.includes(k)}
              />
            ))}
          </div>
          <div className="diver-tools">
            <Button
              id="squeeze"
              label={c.squeeze}
              icon="⇥⇤"
              press={() => adjust(f.s + 0.25)}
              disabled={f.s >= 1 || f.mark === 'home'}
            />
            <Button
              id="ease"
              label={c.ease}
              icon="⇤⇥"
              press={() => adjust(f.s - 0.25)}
              disabled={f.s <= 0 || f.mark === 'home'}
            />
            <Button
              id="open"
              label={c.open}
              icon="🖐"
              press={() => adjust(0)}
              disabled={f.s === 0 || f.mark === 'home'}
            />
          </div>
          <div className="diver-palette">
            <Button id="step" label={c.step} icon="≋" press={step} />
            <Button
              id="keep"
              label={c.keep}
              icon={<Stamp piece={id === 'crab' ? 'scallop' : 'spiral'} />}
              press={store}
            />
          </div>
        </>
      )}
      {phase === 'ready' && (
        <div className="diver-palette">
          <Button
            id="museum"
            label={c.museum}
            icon="✧"
            press={() => show(true)}
          />
        </div>
      )}
      {finished && (
        <>
          <div className="diver-palette">
            {kept.map((k) => (
              <Button
                key={k}
                id={'watch-' + k}
                label={c.watch + ' · ' + c[k]}
                icon={<Stamp piece={k} />}
                press={() => watch(k)}
              />
            ))}
          </div>
          <div className="diver-tools">
            <Button id="replay" label={c.replay} icon="↻" press={reset} />
          </div>
        </>
      )}
    </section>
  );
}
