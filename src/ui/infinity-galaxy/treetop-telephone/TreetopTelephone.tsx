import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { phoneCopy } from './copy';
import {
  clamp,
  distance,
  neighbours,
  reelCentre,
  route,
  type Point,
} from './cord';
import { MemoryLine, PhoneLine } from './PhoneLine';
import { initial, workshop } from './workshop';
import canopy from './canopy.webp';
import burrow from './burrow.webp';
import village from './village.webp';
import './phone.css';
const paths = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  left: 'M28 16H5m9-9-9 9 9 9',
  right: 'M4 16h23m-9-9 9 9-9 9',
  up: 'M16 28V5m-9 9 9-9 9 9',
  down: 'M16 4v23m-9-9 9 9 9-9',
  wind: 'M7 11a11 11 0 1 1-1 10M5 4v9h9m2 3 6-4',
  unwind: 'M25 11a11 11 0 1 0 1 10m1-17v9h-9m-2 3-6-4',
  send: 'M5 11l14-5v20L5 21Zm19-2q8 6 0 14m3-18 3-2',
  step: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Z',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 20h8l6-8h12M3 14h6m13 7h7',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  playRobin: 'M3 24q1-12 9-12 6-9 11-2l6 1-6 4q-5 12-14 8l-5 4',
  playMouse: 'M3 22q3-11 13-9 1-8 7-6 7 3 2 8l5 4-4 2Q14 29 3 22Z',
};
type Tool = keyof typeof paths | 'one' | 'two' | 'three';
type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  part: string;
  at: Point;
  end: Point;
  length: number;
  last: number;
  angle: number;
  moved: boolean;
};
const countKeys = ['one', 'two', 'three'] as const;
export function TreetopTelephone({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(workshop, undefined, initial),
    ui = phoneCopy(locale),
    motion = useStoryMotion();
  const svg = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null);
  const cord = useMemo(() => route(s.line, s.who), [s.line, s.who]),
    end = s.phase === 'village',
    run = s.phase === 'sending' || (end && s.playing !== null);
  useEffect(() => {
    if (!run || !motion) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now(),
        dt = clamp((now - last) / 900, 0, 0.15);
      last = now;
      act({ type: 'step', by: dt });
    }, 35);
    return () => window.clearInterval(id);
  }, [motion, run]);
  const target =
    s.phase === 'heard'
      ? s.saved.mouse
        ? 'show'
        : 'next'
      : end
        ? 'play-robin'
        : s.phase === 'sending'
          ? 'step'
          : 'send';
  useLayoutEffect(() => {
    const control = root.current?.querySelector<HTMLButtonElement>(
      '[data-phone-action="' + target + '"]',
    );
    control?.focus({ preventScroll: true });
  }, [target, s.who]);
  function local(e: E): Point {
    const basis = e.currentTarget.getScreenCTM();
    if (!basis) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      basis.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  const actor = (el: Element | null) =>
    el?.closest<SVGElement>('[data-phone-part],[data-phone-keepsake]')?.dataset;
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const data = actor(e.target as Element),
      part = data?.phonePart ?? data?.phoneKeepsake;
    if (!part || !(s.phase === 'rig' || end)) return;
    const at = local(e);
    grip.current = {
      id: e.pointerId,
      part,
      at,
      end: { ...s.line.end },
      length: s.line.length,
      last: Math.atan2(at.y - reelCentre.y, at.x - reelCentre.x),
      angle: 0,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function track(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = local(e);
    g.moved ||= distance(p, g.at) > 5;
    if (g.part === 'receiver' && g.moved)
      act({
        type: 'place',
        p: { x: g.end.x + p.x - g.at.x, y: g.end.y + p.y - g.at.y },
      });
    if (g.part === 'reel' && g.moved && distance(p, reelCentre) > 8) {
      const angle = Math.atan2(p.y - reelCentre.y, p.x - reelCentre.x);
      const delta = angle - g.last;
      g.angle += Math.atan2(Math.sin(delta), Math.cos(delta));
      g.last = angle;
      act({ type: 'length', value: Math.round(g.length - g.angle * 25) });
    }
  }
  function restore(g: Grip) {
    if (!g.moved) return;
    if (g.part === 'receiver') act({ type: 'place', p: g.end });
    if (g.part === 'reel') act({ type: 'length', value: g.length });
  }
  function cancel(e: E) {
    const g = grip.current;
    if (g && g.id === e.pointerId) {
      grip.current = null;
      restore(g);
    }
  }
  function release(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    track(e);
    grip.current = null;
    const p = local(e),
      data = actor(document.elementFromPoint(e.clientX, e.clientY)),
      same = (data?.phonePart ?? data?.phoneKeepsake) === g.part;
    const inside = p.x >= 0 && p.x <= 620 && p.y >= 0 && p.y <= 365;
    if (!inside) {
      restore(g);
      return;
    }
    if (g.moved || !same) return;
    if (g.part === 'sender') act({ type: 'send' });
    else if (g.part === 'reel') act({ type: 'turn', turns: -1 });
    else if (g.part === 'robin' || g.part === 'mouse')
      act({ type: 'play', who: g.part });
  }
  function move(x: number, y: number) {
    act({ type: 'place', p: { x: s.line.end.x + x, y: s.line.end.y + y } });
  }
  function button(
    id: Tool,
    fn: () => void,
    text = false,
    lead = false,
    pressed?: boolean,
  ) {
    const n = countKeys.indexOf(id as (typeof countKeys)[number]) + 1;
    const key =
      id === 'playRobin'
        ? 'play-robin'
        : id === 'playMouse'
          ? 'play-mouse'
          : id;
    return (
      <StoryButton
        key={id}
        data-phone-action={key}
        aria-label={ui[id]}
        aria-pressed={pressed}
        title={ui[id]}
        className={lead ? 'phone-lead' : undefined}
        press={fn}
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          {n ? (
            Array.from({ length: n }, (_, i) => (
              <circle
                key={i}
                cx={16 + (i - (n - 1) / 2) * 10}
                cy="16"
                r="3.6"
                fill="currentColor"
              />
            ))
          ) : (
            <path
              d={paths[id as keyof typeof paths]}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        {text && <span>{ui[id]}</span>}
      </StoryButton>
    );
  }
  const hint = end
    ? ui.village
    : s.phase === 'heard'
      ? ui.heard
      : s.phase === 'sending'
        ? ui.moving
        : s.result === 'slack'
          ? ui.slack
          : s.result === 'twig'
            ? s.who === 'robin'
              ? ui.twigUp
              : ui.twigDown
            : s.touched
              ? ui.ready
              : ui.start;
  return (
    <section
      className="pax-telephone"
      ref={root}
      data-treetop-telephone=""
      data-phone-neighbour={s.who}
      data-phone-phase={s.phase}
      data-phone-result={s.result}
      data-phone-length={s.line.length}
      data-phone-x={s.line.end.x}
      data-phone-y={s.line.end.y}
      data-phone-beats={s.line.beats}
      data-phone-progress={s.progress}
      data-phone-playing={s.playing ?? ''}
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
        {button('home', onHome)}
      </header>
      <div className="phone-stage">
        <img
          src={end ? village : s.who === 'robin' ? canopy : burrow}
          draggable={false}
          alt=""
        />
        <svg
          viewBox="0 0 620 365"
          role="group"
          data-phone-scene=""
          aria-label={end ? ui.village : ui.scene}
          ref={svg}
          tabIndex={s.phase === 'rig' ? 0 : -1}
          onPointerDown={down}
          onPointerMove={track}
          onPointerUp={release}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (s.phase !== 'rig') return;
            const moves: Record<string, [number, number]> = {
              ArrowUp: [0, -32],
              ArrowDown: [0, 32],
              ArrowLeft: [-16, 0],
              ArrowRight: [16, 0],
            };
            const direction = moves[e.key];
            if (direction) {
              e.preventDefault();
              move(...direction);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: 'send' });
            }
          }}
        >
          {end ? (
            neighbours.map((who) => {
              const line = s.saved[who];
              if (!line) return null;
              return (
                <MemoryLine
                  key={who}
                  who={who}
                  line={line}
                  cord={route(line, who)}
                  progress={s.playing === who ? s.progress : null}
                  selected={s.playing === who}
                />
              );
            })
          ) : (
            <PhoneLine
              who={s.who}
              line={s.line}
              cord={cord}
              result={s.result}
              progress={s.phase === 'sending' ? s.progress : null}
            />
          )}
        </svg>
        {!end && <span className="phone-name">{ui[s.who]}</span>}
      </div>
      <div className="phone-status">
        {[
          ui.start,
          ui.ready,
          ui.slack,
          ui.twigUp,
          ui.twigDown,
          ui.moving,
          ui.heard,
          ui.village,
        ].map((line) => (
          <span key={line} aria-hidden="true">
            {line}
          </span>
        ))}
        <p role="status">{hint}</p>
      </div>
      {s.phase === 'rig' && (
        <>
          <div className="phone-row">
            {button('up', () => move(0, -32))}
            {button('down', () => move(0, 32))}
            {button('left', () => move(-16, 0))}
            {button('right', () => move(16, 0))}
            {button(
              'wind',
              () => act({ type: 'turn', turns: -1 }),
              true,
              s.result === 'slack',
            )}
            {button('unwind', () => act({ type: 'turn', turns: 1 }))}
          </div>
          <div className="phone-row">
            {countKeys.map((id, i) =>
              button(
                id,
                () => act({ type: 'beats', value: i + 1 }),
                false,
                false,
                s.line.beats === i + 1,
              ),
            )}
            {button('send', () => act({ type: 'send' }), true, true)}
          </div>
        </>
      )}
      {run && (
        <div className="phone-row">
          {button('step', () => act({ type: 'step', by: 0.25 }), true, true)}
        </div>
      )}
      {s.phase === 'heard' && (
        <div className="phone-row">
          {s.saved.mouse
            ? button('show', () => act({ type: 'show' }), true, true)
            : button('next', () => act({ type: 'next' }), true, true)}
        </div>
      )}
      {end && (
        <div className="phone-row">
          {button(
            'playRobin',
            () => act({ type: 'play', who: 'robin' }),
            true,
            s.playing === 'robin',
          )}
          {button(
            'playMouse',
            () => act({ type: 'play', who: 'mouse' }),
            true,
            s.playing === 'mouse',
          )}
          {button('replay', () => act({ type: 'replay' }), true)}
        </div>
      )}
    </section>
  );
}
