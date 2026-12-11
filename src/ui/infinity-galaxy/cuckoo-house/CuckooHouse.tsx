import { useLayoutEffect, useReducer, useRef, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { BirdArt, Handle, WoodenHouse } from './WoodenHouse';
import {
  grips,
  opening,
  parts,
  windowFor,
  workshop,
  type Bird,
  type Part,
  type Rig,
  type Point,
} from './joinery';
import { useBirdsong } from './song';
import { cuckooCopy } from './copy';
import workshopArt from './workshop.webp';
import houseArt from './house.webp';
import './cuckoo.css';
const icons = {
  home: 'M3 7l9-4 9 4 8-4v22l-8 4-9-4-9 4ZM12 3v22M21 7v22',
  left: 'M28 16H5m8-8-8 8 8 8',
  right: 'M4 16h23m-8-8 8 8-8 8',
  up: 'M16 28V4m-8 8 8-8 8 8',
  down: 'M16 4v24m-8-8 8 8 8-8',
  sing: 'M7 23a4 3 0 1 1-4-3h4V8l14-4v15a4 3 0 1 1-4-3h4M7 12l14-4',
  show: 'M3 14 16 3l13 11M7 13v15h18V13M13 28V17h6v11',
  replay: 'M5 17a11 11 0 1 1 6 10M4 7v11h10',
  sound: 'M3 12h6l6-6v20l-6-6H3Zm16-1q6 5 0 10m3-15q12 10 0 20',
  mute: 'M3 12h6l6-6v20l-6-6H3Zm17 0 8 8m0-8-8 8',
};
const birds: Bird[] = ['gold', 'blue'];
const resultKeys = [
  'start',
  'adjust',
  'blocked',
  'early',
  'next',
  'ready',
  'house',
  'song',
] as const;
function Control({
  name,
  icon,
  label,
  press,
  text = false,
  lead = false,
  pressed,
}: {
  name: string;
  icon: keyof typeof icons;
  label: string;
  press: () => void;
  text?: boolean;
  lead?: boolean;
  pressed?: boolean;
}) {
  return (
    <StoryButton
      data-cuckoo-action={name}
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      className={lead ? 'cuckoo-lead' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[icon]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{label}</span>}
    </StoryButton>
  );
}
function Portrait({ bird }: { bird: Bird }) {
  return (
    <svg viewBox="-20 -32 40 38" aria-hidden="true">
      <BirdArt bird={bird} size={38} />
    </svg>
  );
}
type Hold = { id: number; part: Part; at: Point; rig: Rig; moved: boolean };
export function CuckooHouse({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(workshop, opening),
    { sound, toggle, chirp } = useBirdsong(),
    ui = cuckooCopy(locale);
  const heading = useRef<HTMLHeadingElement>(null),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hold | null>(null);
  const end = s.phase === 'house',
    work = s.phase === 'work',
    rig = s.rigs[s.bird],
    window = windowFor(rig),
    vertical = s.part === 'fork';
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [end]);
  useLayoutEffect(() => {
    if (s.phase === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-cuckoo-action="show"]')
        ?.focus({ preventScroll: true });
    else if (s.phase === 'work' && s.order.length)
      root.current
        ?.querySelector<SVGSVGElement>('[data-cuckoo-scene]')
        ?.focus({ preventScroll: true });
  }, [s.phase, s.order.length]);
  function sing() {
    if (window) chirp(s.bird);
    act({ type: 'sing' });
  }
  function by(d: number) {
    act({ type: 'move', part: s.part, to: rig[s.part] + d });
  }
  type E = PointerEvent<SVGSVGElement>;
  function point(e: E) {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: E) {
    if (!work || !e.isPrimary || e.button !== 0 || hand.current) return;
    const p = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!p || !scale) return;
    const hit = (e.target as Element)
      .closest('[data-cuckoo-piece]')
      ?.getAttribute('data-cuckoo-piece');
    const possible = parts
      .map((part) => ({
        part,
        d: Math.hypot(
          p.x - grips[part].x - (part === 'fork' ? 0 : rig[part]),
          p.y - grips[part].y + (part === 'fork' ? rig.fork : 0),
        ),
      }))
      .sort((a, b) => a.d - b.d);
    const picked =
      parts.find((part) => part === hit) ??
      (possible[0] && possible[0].d <= Math.max(14, 22 / scale)
        ? possible[0].part
        : null);
    if (!picked) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = { id: e.pointerId, part: picked, at: p, rig, moved: false };
    act({ type: 'part', part: picked });
  }
  function change(e: E, finish: boolean) {
    const h = hand.current,
      p = point(e);
    if (!h || h.id !== e.pointerId || !p) return;
    const delta = h.part === 'fork' ? h.at.y - p.y : p.x - h.at.x;
    h.moved ||=
      Math.abs(delta) * (e.currentTarget.getScreenCTM()?.a ?? 1) >= 2.5;
    if (h.moved) act({ type: 'move', part: h.part, to: h.rig[h.part] + delta });
    if (finish) hand.current = null;
  }
  function cancel(e: E) {
    const h = hand.current;
    if (h && h.id === e.pointerId) {
      hand.current = null;
      if (h.moved) act({ type: 'restore', rig: h.rig });
    }
  }
  return (
    <section
      ref={root}
      className="tansy-house"
      data-cuckoo-house=""
      data-cuckoo-phase={s.phase}
      data-cuckoo-bird={s.bird}
      data-cuckoo-part={s.part}
      data-cuckoo-result={s.result}
      data-cuckoo-order={s.order.join(',')}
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
        <Control name="home" icon="home" label={ui.home} press={onHome} />
      </header>
      <div className="cuckoo-stage">
        <img
          src={end ? houseArt : workshopArt}
          data-cuckoo-art=""
          alt=""
          draggable={false}
        />
        <svg
          data-cuckoo-scene=""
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
            if (!work) return;
            const d = vertical
              ? e.key === 'ArrowUp'
                ? 12
                : e.key === 'ArrowDown'
                  ? -12
                  : 0
              : e.key === 'ArrowRight'
                ? 12
                : e.key === 'ArrowLeft'
                  ? -12
                  : 0;
            if (d) {
              e.preventDefault();
              e.stopPropagation();
              by(d);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              sing();
            }
          }}
        >
          {(end ? s.order : [s.bird]).map((bird, i) => {
            const cfg = s.rigs[bird],
              w = windowFor(cfg);
            return (
              <g
                key={bird}
                data-cuckoo-display={bird}
                data-cuckoo-side={w ?? ''}
                data-cuckoo-roof={cfg.roof}
                data-cuckoo-fork={cfg.fork}
                data-cuckoo-perch={cfg.perch}
                transform={
                  end
                    ? 'translate(' +
                      (i === 0 ? 205.5 : 416.5) +
                      ' 220) scale(.43) translate(-350 -191)'
                    : undefined
                }
              >
                <WoodenHouse
                  bird={bird}
                  rig={cfg}
                  selected={work ? s.part : null}
                  contact={work ? s.contact : null}
                  guide={
                    work &&
                    !w &&
                    ['start', 'next', 'blocked', 'early'].includes(s.result)
                  }
                  singing={end ? s.sung === bird : !!w}
                  final={end}
                />
              </g>
            );
          })}
        </svg>
      </div>
      <div className="cuckoo-status">
        <p role="status">{ui[s.result]}</p>
        {resultKeys.map((id) => (
          <span key={id} aria-hidden="true">
            {ui[id]}
          </span>
        ))}
      </div>
      {work && (
        <div className="cuckoo-tools">
          <div>
            {birds.map((bird) => (
              <StoryButton
                key={bird}
                data-cuckoo-select-bird={bird}
                title={ui[bird]}
                aria-label={ui[bird]}
                aria-pressed={s.bird === bird}
                disabled={s.order.includes(bird)}
                press={() => act({ type: 'bird', bird })}
              >
                <Portrait bird={bird} />
                {s.order.includes(bird) && <b aria-hidden="true">✓</b>}
              </StoryButton>
            ))}
          </div>
          <div>
            {parts.map((part) => (
              <StoryButton
                key={part}
                data-cuckoo-part={part}
                title={ui[part]}
                aria-label={ui[part]}
                aria-pressed={s.part === part}
                press={() => act({ type: 'part', part })}
              >
                <svg aria-hidden="true" viewBox="-15 -15 30 30">
                  <Handle part={part} />
                </svg>
              </StoryButton>
            ))}
          </div>
          <div>
            <Control
              name="minus"
              icon={vertical ? 'down' : 'left'}
              label={vertical ? ui.down : ui.left}
              press={() => by(-12)}
            />
            <Control
              name="plus"
              icon={vertical ? 'up' : 'right'}
              label={vertical ? ui.up : ui.right}
              press={() => by(12)}
            />
          </div>
        </div>
      )}
      <div className="cuckoo-actions">
        {work ? (
          <Control
            name="sing"
            icon="sing"
            label={ui.sing}
            press={sing}
            text
            lead={!!window}
          />
        ) : s.phase === 'ready' ? (
          <Control
            name="show"
            icon="show"
            label={ui.show}
            press={() => act({ type: 'show' })}
            text
            lead
          />
        ) : (
          <>
            {s.order.map((bird) => (
              <StoryButton
                key={bird}
                data-cuckoo-encore={bird}
                aria-label={ui.sing + ' · ' + ui[bird]}
                title={ui.sing + ' · ' + ui[bird]}
                aria-pressed={s.sung === bird}
                press={() => {
                  chirp(bird);
                  act({ type: 'encore', bird });
                }}
              >
                <Portrait bird={bird} />
                <span aria-hidden="true">♫</span>
              </StoryButton>
            ))}
            <Control
              name="sound"
              icon={sound ? 'sound' : 'mute'}
              label={sound ? ui.mute : ui.listen}
              pressed={sound}
              press={toggle}
            />
            <Control
              name="replay"
              icon="replay"
              label={ui.replay}
              press={() => {
                if (sound) toggle();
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
