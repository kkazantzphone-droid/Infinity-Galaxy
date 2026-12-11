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
import { patchCopy } from './copy';
import {
  centre,
  clamp,
  localAngle,
  norm,
  radius,
  mend,
  start,
  type Point,
  type State,
  type Shape,
} from './tube';
import { Patch, Picnic, TubeArt } from './TubeArt';
import bathArt from './bath.webp';
import benchArt from './bench.webp';
import lane from './lane.webp';
import './patch.css';
const paths = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  pump: 'M8 3h16m-8 0v9m-5 0h10v15H11Zm-5 17h21',
  cw: 'M6 22a11 11 0 1 1 20-9m-8-4 9 5 1-10',
  ccw: 'M26 22A11 11 0 1 0 6 13m8-4-9 5-1-10',
  chalk: 'm5 22 14-17 8 6-14 17-9 2Zm12-13 7 6',
  lift: 'M3 23q7 9 13 3t13-3M16 21V4m-7 8 7-8 7 8',
  dry: 'm3 20 12-15 14 8-10 15Z M8 18l11 6',
  patch: 'M5 10q8-10 17-5 11 9 3 19-9 9-18-1-4-5-2-13Zm5 7 5 5 9-12',
  undo: 'M6 13h12a8 8 0 0 1 0 16m-7-22-6 6 6 6',
  bath: 'M3 20h26l-4 8H7ZM16 3v14m-6-6 6 7 6-7',
  inspect: 'M4 13a9 9 0 1 1 18 0 9 9 0 0 1-18 0Zm16 7 9 9M8 13l4 4 7-9',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 24l5-13h16l5 13ZM9 11l7-7 7 7',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  rideRabbit:
    'M3 24q0-8 7-9-2-12 2-12 3 0 3 10 2-14 5-12 3 2-1 13 10-1 10 7-4 8-15 6Z',
  rideHedgehog: 'm2 23 3-10 3 3 3-8 3 4 4-7 3 9 5 2 4 5-6 4Q13 30 2 23Z',
  travel: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Z',
};
type Tool = keyof typeof paths | 'leaf' | 'flower';
type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  part: string;
  at: Point;
  last: number;
  start: State;
  turn: number;
  deep: number;
  moved: boolean;
};
const length = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
const notes = [
  'start',
  'inflate',
  'turn',
  'bubbles',
  'chalked',
  'find',
  'wet',
  'dry',
  'slipped',
  'stuck',
  'test',
  'scan',
  'leaks',
  'fixed',
  'finish',
] as const;
export function BubblePatch({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(mend, undefined, () => start()),
    [push, setPush] = useState(0),
    [held, setHeld] = useState<{ name: string; p: Point } | null>(null);
  const root = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    motion = useStoryMotion(),
    ui = patchCopy(locale);
  const bath = s.stage === 'bath',
    bench = s.stage === 'bench',
    picnic = s.stage === 'picnic',
    riding = !!s.riding;
  useEffect(() => {
    if (!motion || (!bath && !riding)) return;
    let previous = performance.now();
    const tick = window.setInterval(
      () => {
        const now = performance.now(),
          dt = clamp((now - previous) / 1000, 0, 0.4);
        previous = now;
        if (document.hidden || grip.current) return;
        if (bath) act({ type: 'time', dt });
        else act({ type: 'travel', by: dt * 0.64 });
      },
      bath ? 250 : 32,
    );
    return () => window.clearInterval(tick);
  }, [motion, bath, riding]);
  const focus =
    s.stage === 'ready'
      ? s.who === 'rabbit'
        ? 'next'
        : 'show'
      : picnic
        ? 'ride-rabbit'
        : bench
          ? 'dry'
          : 'pump';
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>('[data-patch-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
  }, [focus, s.who]);
  function local(e: E): Point {
    const basis = e.currentTarget.getScreenCTM();
    if (!basis) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      basis.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function part(el: Element | null) {
    const node = el?.closest<SVGElement>(
      '[data-patch-jet],[data-patch-pump],[data-patch-cloth],[data-patch-pick],[data-patch-ring],[data-patch-keepsake]',
    );
    if (!node) return '';
    const d = node.dataset;
    return d.patchJet !== undefined
      ? 'jet:' + d.at
      : d.patchPump !== undefined
        ? 'pump'
        : d.patchCloth !== undefined
          ? 'cloth'
          : (d.patchPick ?? d.patchKeepsake ?? 'ring');
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current || s.stage === 'ready')
      return;
    const name = part(e.target as Element);
    if (!name) return;
    const at = local(e);
    grip.current = {
      id: e.pointerId,
      part: name,
      at,
      last: localAngle(at),
      start: s,
      turn: 0,
      deep: 0,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function track(e: E) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    const p = local(e);
    g.moved ||= length(g.at, p) > 5;
    if (!g.moved) return;
    if (g.part === 'ring' || g.part.startsWith('jet:')) {
      // Crossing the axle gives no meaningful turn. Resume at the new bearing.
      const angle = localAngle(p),
        delta = norm(angle - g.last + 180) - 180;
      g.last = angle;
      if (length(p, centre) > 24) {
        g.turn += delta;
        act({ type: 'turn', by: delta });
      }
    } else if (g.part === 'pump') {
      const depth = clamp(p.y - g.at.y, 0, 42);
      g.deep = Math.max(g.deep, depth);
      setPush(depth);
    } else if (['leaf', 'flower', 'cloth'].includes(g.part))
      setHeld({ name: g.part, p });
  }
  function reset() {
    setHeld(null);
    setPush(0);
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    grip.current = null;
    reset();
    if (g.moved) act({ type: 'recover', state: g.start });
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || e.pointerId !== g.id) return;
    track(e);
    grip.current = null;
    reset();
    const p = local(e),
      inside = p.x >= 0 && p.x <= 620 && p.y >= 0 && p.y <= 365;
    if (!inside) {
      act({ type: 'recover', state: g.start });
      return;
    }
    const release = part(document.elementFromPoint(e.clientX, e.clientY)),
      same = g.part === release;
    const onRim = Math.abs(length(p, centre) - radius(s.pressure)) <= 26,
      at = norm(localAngle(p) - s.rotation);
    if (g.part === 'pump') {
      if ((!g.moved && same) || g.deep >= 8)
        act({ type: 'pump', by: g.moved ? g.deep * 0.8 : 26 });
    } else if (g.part === 'ring' || g.part.startsWith('jet:')) {
      if (g.moved || !same) return;
      if (bath)
        act({
          type: 'chalk',
          at: g.part.startsWith('jet:') ? Number(g.part.slice(4)) : at,
        });
      else if (bench) act({ type: 'patch', at });
    } else if (g.part === 'cloth') {
      if ((!g.moved && same) || (g.moved && onRim)) act({ type: 'dry' });
    } else if (g.part === 'flower' || g.part === 'leaf') {
      if (!g.moved && same) act({ type: 'shape', shape: g.part });
      else if (g.moved && onRim) {
        act({ type: 'shape', shape: g.part });
        act({ type: 'patch', at });
      }
    } else if (
      !g.moved &&
      same &&
      (g.part === 'rabbit' || g.part === 'hedgehog')
    )
      act({ type: 'ride', rider: g.part });
  }
  function button(
    id: Tool,
    fn: () => void,
    text = false,
    lead = false,
    pressed?: boolean,
  ) {
    const label = id === 'dry' ? ui.wipe : ui[id],
      key =
        id === 'rideRabbit'
          ? 'ride-rabbit'
          : id === 'rideHedgehog'
            ? 'ride-hedgehog'
            : id;
    return (
      <StoryButton
        key={id}
        data-patch-action={key}
        aria-label={label}
        title={label}
        aria-pressed={pressed}
        className={lead ? 'patch-lead' : undefined}
        press={fn}
      >
        <svg
          viewBox={
            id === 'leaf' || id === 'flower' ? '-17 -17 34 34' : '0 0 32 32'
          }
          aria-hidden="true"
        >
          {id === 'leaf' || id === 'flower' ? (
            <Patch shape={id} />
          ) : (
            <path
              d={paths[id]}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        {text && <span>{label}</span>}
      </StoryButton>
    );
  }
  return (
    <section
      ref={root}
      className="mira-patch"
      data-bubble-patch=""
      data-patch-stage={s.stage}
      data-patch-rider={s.who}
      data-patch-rotation={s.rotation}
      data-patch-pressure={s.pressure}
      data-patch-mark={s.mark ?? ''}
      data-patch-note={s.note}
      data-patch-mask={s.mask}
      data-patch-count={s.patches.length}
      data-patch-dry={s.dry}
      data-patch-riding={s.riding ?? ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{picnic ? ui.ending : ui.title}</h2>
        {button('home', onHome)}
      </header>
      <div className="patch-stage">
        <img
          src={picnic ? lane : bath ? bathArt : benchArt}
          alt=""
          draggable={false}
        />
        <svg
          data-patch-scene=""
          viewBox="0 0 620 365"
          role="group"
          aria-label={picnic ? ui.finish : ui.scene}
          tabIndex={bath || bench ? 0 : -1}
          onPointerDown={down}
          onPointerMove={track}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!bath && !bench) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              e.preventDefault();
              act({ type: 'turn', by: e.key === 'ArrowRight' ? 30 : -30 });
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: bath ? 'chalk' : 'patch' });
            }
          }}
        >
          {picnic ? (
            <Picnic s={s} />
          ) : (
            <TubeArt s={s} push={push} held={held} />
          )}
        </svg>
        {!picnic && <span className="patch-name">{ui[s.who]}</span>}
      </div>
      <div className="patch-status">
        {notes.map((n) => (
          <span key={n} aria-hidden="true">
            {ui[n]}
          </span>
        ))}
        <p role="status">{ui[s.note]}</p>
      </div>
      {bath && (
        <>
          <div className="patch-row">
            {button(
              'pump',
              () => act({ type: 'pump', by: 26 }),
              true,
              s.note === 'start' || s.note === 'inflate',
            )}
            {button('ccw', () => act({ type: 'turn', by: -30 }))}
            {button('cw', () => act({ type: 'turn', by: 30 }))}
            {button(
              'chalk',
              () => act({ type: 'chalk' }),
              true,
              s.note === 'bubbles',
            )}
          </div>
          <div className="patch-row">
            {button('lift', () => act({ type: 'lift' }), true, s.mark !== null)}
            {s.testing &&
              button('inspect', () => act({ type: 'inspect' }), true)}
          </div>
        </>
      )}
      {bench && (
        <>
          <div className="patch-row">
            {button('dry', () => act({ type: 'dry' }), true, !s.dry)}
            {(['leaf', 'flower'] as Shape[]).map((shape) =>
              button(
                shape,
                () => act({ type: 'shape', shape }),
                false,
                false,
                s.shape === shape,
              ),
            )}
            {button('patch', () => act({ type: 'patch' }), true, s.dry)}
          </div>
          <div className="patch-row">
            {button('undo', () => act({ type: 'undo' }))}
            {button(
              'bath',
              () => act({ type: 'bath' }),
              true,
              s.patches.length > 0,
            )}
          </div>
        </>
      )}
      {s.stage === 'ready' && (
        <div className="patch-row">
          {s.who === 'rabbit'
            ? button('next', () => act({ type: 'next' }), true, true)
            : button('show', () => act({ type: 'show' }), true, true)}
        </div>
      )}
      {picnic && (
        <div className="patch-row">
          {button(
            'rideRabbit',
            () => act({ type: 'ride', rider: 'rabbit' }),
            true,
          )}
          {button(
            'rideHedgehog',
            () => act({ type: 'ride', rider: 'hedgehog' }),
            true,
          )}
          {riding &&
            button(
              'travel',
              () => act({ type: 'travel', by: 0.25 }),
              true,
              true,
            )}
          {button('replay', () => act({ type: 'replay' }), true)}
        </div>
      )}
    </section>
  );
}
