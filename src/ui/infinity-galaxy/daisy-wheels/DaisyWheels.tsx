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
import { daisyCopy } from './copy';
import { Framed, PetalIcon, Table } from './WheelArt';
import {
  choose,
  circle,
  guests,
  hang,
  holes,
  inks,
  liftPen,
  ready,
  roll,
  setHole,
  setInk,
  setWheel,
  start,
  type Hole,
  type Note,
  type Studio,
} from './wheels';
import studio from './studio.webp';
import bandstand from './bandstand.webp';
import bee from './bee.webp';
import butterfly from './butterfly.webp';
import './daisy.css';
const icon = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  step: 'M4 23q7-13 22-13m-7-6 7 6-7 6',
  round: 'M6 17a10 10 0 1 1 3 8M3 8l3 9 8-4',
  pen: 'm5 26 3-10L22 3l6 6-14 14-9 3Zm3-10 6 7',
  hang: 'M3 10h26v17H3Zm3 0 10-7 10 7m-17 13 5-6 5 4 3-3 4 5',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
};
const notes: Note[] = [
  'start',
  'line',
  'circle',
  'up',
  'down',
  'slip',
  'wrong',
  'more',
  'made',
  'next',
  'fair',
];
type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  piece: string;
  angle: number;
  x: number;
  y: number;
  moved: boolean;
  inside: boolean;
  original: Studio;
};
function position(e: E) {
  const c = e.currentTarget.getScreenCTM();
  if (!c) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(c.inverse());
  return { x: p.x, y: p.y };
}
function part(el: Element | null) {
  const d = el?.closest<SVGElement>(
    'g[data-daisy-hole],g[data-daisy-wheel],g[data-daisy-frame]',
  )?.dataset;
  return d?.daisyHole ?? d?.daisyWheel ?? d?.daisyFrame ?? '';
}
function holeIcon(h: Hole) {
  const x = h === 'centre' ? 16 : h === 'middle' ? 20 : 24;
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle
        cx="16"
        cy="16"
        r="13"
        fill="#d5aa72"
        stroke="#67472d"
        strokeWidth="2"
      />
      <circle
        cx={x}
        cy="16"
        r="3.6"
        fill="#513b32"
        stroke="#fbe8b6"
        strokeWidth="1.5"
      />
    </svg>
  );
}
function Control({
  id,
  press,
  label,
  text = false,
  lead = false,
  pressed,
}: {
  id: keyof typeof icon;
  press: () => void;
  label: string;
  text?: boolean;
  lead?: boolean;
  pressed?: boolean;
}) {
  return (
    <StoryButton
      data-daisy-action={id}
      press={press}
      className={lead ? 'daisy-lead' : undefined}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icon[id]}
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
export function DaisyWheels({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [turning, setTurning] = useState(false),
    motion = useStoryMotion();
  const live = useRef(s),
    section = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    timer = useRef<ReturnType<typeof setInterval> | null>(null),
    applied = useRef(0);
  const ui = daisyCopy(locale),
    end = s.phase === 'fair';
  function paint(next: Studio) {
    live.current = next;
    set(next);
  }
  function stop(complete = false) {
    if (timer.current !== null) {
      clearInterval(timer.current);
      timer.current = null;
      if (complete) paint(roll(live.current, circle - applied.current));
      setTurning(false);
    }
  }
  useEffect(
    () => () => {
      if (timer.current !== null) clearInterval(timer.current);
    },
    [],
  );
  useLayoutEffect(() => {
    section.current
      ?.querySelector<HTMLButtonElement>(
        '[data-daisy-action="' + (end ? 'bee' : 'step') + '"]',
      )
      ?.focus({ preventScroll: true });
  }, [end, s.guest]);
  function edit(fn: (old: Studio) => Studio) {
    stop(true);
    paint(fn(live.current));
  }
  function around() {
    stop(true);
    if (!motion) {
      paint(roll(live.current, circle));
      return;
    }
    let tick = 0;
    applied.current = 0;
    setTurning(true);
    timer.current = setInterval(() => {
      tick += 1;
      const wanted = (circle * tick) / 28;
      paint(roll(live.current, wanted - applied.current));
      applied.current = wanted;
      if (tick >= 28) stop();
    }, 22);
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const piece = part(e.target as Element);
    if (!piece) return;
    stop(true);
    const p = position(e);
    grip.current = {
      id: e.pointerId,
      piece,
      angle: Math.atan2(p.y - 176, p.x - 307),
      x: p.x,
      y: p.y,
      moved: false,
      inside: true,
      original: live.current,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId || end) return;
    const p = position(e);
    g.moved ||= Math.hypot(p.x - g.x, p.y - g.y) > 3;
    if (!g.moved) return;
    const a = Math.atan2(p.y - 176, p.x - 307),
      r = Math.hypot(p.x - 307, p.y - 176) / 1.5;
    if (r < 17 || r > 108) {
      if (g.inside) paint({ ...live.current, note: 'slip' });
      g.inside = false;
      g.angle = a;
      return;
    }
    if (!g.inside) {
      g.inside = true;
      g.angle = a;
      return;
    }
    const by = Math.atan2(Math.sin(a - g.angle), Math.cos(a - g.angle));
    g.angle = a;
    paint(roll(live.current, by));
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    if (g.moved) paint(g.original);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = position(e);
    if (p.x < 0 || p.y < 0 || p.x > 620 || p.y > 365) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    if (
      g.moved ||
      part(document.elementFromPoint(e.clientX, e.clientY)) !== g.piece
    )
      return;
    if (g.piece === 'bee' || g.piece === 'butterfly') {
      paint(choose(live.current, g.piece));
      return;
    }
    const hole = holes.find((h) => h === g.piece);
    paint(hole ? setHole(live.current, hole) : roll(live.current, Math.PI / 3));
  }
  return (
    <section
      ref={section}
      className="rosa-daisy"
      data-daisy-wheels=""
      data-daisy-phase={s.phase}
      data-daisy-guest={s.guest}
      data-daisy-gear={s.wheel}
      data-daisy-hole={s.hole}
      data-daisy-ink={s.ink}
      data-daisy-pen={String(s.pen)}
      data-daisy-theta={s.theta}
      data-daisy-note={s.note}
      data-daisy-turning={String(turning)}
      data-daisy-selected={s.selected === 0 ? 'bee' : 'butterfly'}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (!end && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          edit((old) =>
            roll(old, ((e.key === 'ArrowRight' ? 1 : -1) * Math.PI) / 9),
          );
        }
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        <Control id="home" press={onHome} label={ui.home} />
      </header>
      <div className="daisy-stage">
        <img src={end ? bandstand : studio} alt="" draggable={false} />
        <svg
          data-daisy-scene=""
          viewBox="0 0 620 365"
          role="img"
          aria-label={ui.scene}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {end ? (
            s.papers.map((p, i) => (
              <Framed
                key={p.guest}
                paper={p}
                index={i}
                selected={s.selected === i}
              />
            ))
          ) : (
            <Table s={s} />
          )}
        </svg>
      </div>
      {end ? (
        <div className="daisy-row">
          {guests.map((g) => (
            <StoryButton
              key={g}
              data-daisy-action={g}
              press={() => edit((old) => choose(old, g))}
              aria-pressed={s.selected === (g === 'bee' ? 0 : 1)}
              aria-label={ui[g]}
              title={ui[g]}
            >
              <img src={g === 'bee' ? bee : butterfly} alt="" />
            </StoryButton>
          ))}
          <Control
            id="replay"
            press={() => edit(start)}
            label={ui.replay}
            text
          />
        </div>
      ) : (
        <>
          <div className="daisy-row">
            {(['clover', 'aster'] as const).map((w) => (
              <StoryButton
                key={w}
                data-daisy-action={w}
                press={() => edit((old) => setWheel(old, w))}
                aria-pressed={s.wheel === w}
                aria-label={ui[w]}
                title={ui[w]}
              >
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <PetalIcon wheel={w} />
                </svg>
              </StoryButton>
            ))}
            {holes.map((h) => (
              <StoryButton
                key={h}
                data-daisy-action={h}
                press={() => edit((old) => setHole(old, h))}
                aria-pressed={s.hole === h}
                aria-label={ui[h]}
                title={ui[h]}
              >
                {holeIcon(h)}
              </StoryButton>
            ))}
          </div>
          <div className="daisy-row">
            {(['rose', 'blue', 'gold'] as const).map((ink, i) => (
              <StoryButton
                key={ink}
                data-daisy-action={ink}
                press={() => edit((old) => setInk(old, ink))}
                aria-pressed={s.ink === ink}
                aria-label={ui[ink]}
                title={ui[ink]}
              >
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <path
                    d="m3 28 3-10L23 2l6 6-17 17Z"
                    fill={inks[ink]}
                    stroke="#fff1d2"
                    strokeWidth="1.7"
                  />
                  {Array.from({ length: i + 1 }, (_, n) => (
                    <circle
                      key={n}
                      cx={14 + n * 3}
                      cy={17 - n * 3}
                      r="1.1"
                      fill="#fff1d2"
                    />
                  ))}
                </svg>
              </StoryButton>
            ))}
            <Control
              id="pen"
              press={() => edit(liftPen)}
              label={ui.pen}
              pressed={s.pen}
            />
          </div>
          <div className="daisy-row">
            <Control
              id="step"
              press={() => edit((old) => roll(old, Math.PI / 3))}
              label={ui.step}
            />
            <Control
              id="round"
              press={around}
              label={ui.round}
              text
              lead={!ready(s)}
            />
            <Control
              id="hang"
              press={() => edit(hang)}
              label={ui.hang}
              text
              lead={ready(s)}
            />
          </div>
        </>
      )}
      <div className="daisy-hint">
        <p aria-live="polite">{ui[s.note]}</p>
        <p aria-hidden="true">
          {notes.reduce(
            (long, n) => (ui[n].length > long.length ? ui[n] : long),
            '',
          )}
        </p>
      </div>
    </section>
  );
}
