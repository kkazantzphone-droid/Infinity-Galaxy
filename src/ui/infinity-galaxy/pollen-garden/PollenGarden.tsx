import { useLayoutEffect, useReducer, useRef, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  flowers,
  stations,
  nearest,
  stationInfo,
  dist,
  start,
  count,
  other,
  bothReady,
  garden,
  type Station,
  type Garden,
  type Flower,
  type Point,
} from './pollen';
import { VisitIcon, Meadow, Pod } from './FlowerArt';
import { pollenCopy } from './copy';
import meadowArt from './meadow.webp';
import afternoon from './afternoon.webp';
import nursery from './nursery.webp';
import './garden.css';
const paths = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  show: 'M3 26q14-18 25-18Q25 23 3 26Zm4-3q10-2 17-11',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
};
const labels = {
  'amber-dust': 'amberDust',
  'rose-dust': 'roseDust',
  'amber-centre': 'amberCentre',
  'rose-centre': 'roseCentre',
} as const;
const notes = [
  'start',
  'brushed',
  'empty',
  'own',
  'grew',
  'ready',
  'keep',
  'nursery',
] as const;
type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  part: string;
  at: Point;
  initial: Garden;
  moved: boolean;
};
const isStation = (id: string): id is Station => stations.some((s) => s === id);
export function PollenGarden({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(garden, undefined, start),
    ui = pollenCopy(locale);
  const frame = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    end = s.phase === 'nursery',
    ready = bothReady(s);
  const focus = end ? 'pod-amber' : 'amber-dust';
  useLayoutEffect(() => {
    frame.current
      ?.querySelector<HTMLButtonElement>('[data-pollen-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
  }, [focus]);
  function point(e: E) {
    const basis = e.currentTarget.getScreenCTM();
    if (!basis) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      basis.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function pick(el: Element | null) {
    const d = el?.closest<SVGElement>(
      '[data-pollen-bee],[data-pollen-station],[data-pollen-pod]',
    )?.dataset;
    return d?.pollenBee !== undefined
      ? 'bee'
      : (d?.pollenStation ?? d?.pollenPod ?? '');
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const part = pick(e.target as Element);
    if (!part) return;
    grip.current = {
      id: e.pointerId,
      part,
      at: point(e),
      initial: s,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function track(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = point(e);
    g.moved ||= dist(g.at, p) > 4;
    if (g.part === 'bee' && g.moved)
      act({
        type: 'fly',
        to: {
          x: g.initial.bee.p.x + p.x - g.at.x,
          y: g.initial.bee.p.y + p.y - g.at.y,
        },
      });
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    if (g.moved && g.part === 'bee') act({ type: 'restore', state: g.initial });
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    track(e);
    grip.current = null;
    const p = point(e),
      inside = p.x >= 0 && p.x <= 620 && p.y >= 0 && p.y <= 365,
      same = pick(document.elementFromPoint(e.clientX, e.clientY)) === g.part;
    if (!inside) {
      if (g.part === 'bee' && g.moved)
        act({ type: 'restore', state: g.initial });
      return;
    }
    if (g.moved || !same) return;
    if (isStation(g.part)) {
      act({ type: 'visit', station: g.part });
      return;
    }
    if (g.part === 'amber' || g.part === 'rose')
      act({ type: 'pod', flower: g.part });
    if (g.part === 'bee') {
      const closest = nearest(p),
        first = s.fur[0];
      const suggested: Station = first
        ? `${other(first.flower)}-centre`
        : count(s, 'rose') < 3
          ? 'amber-dust'
          : 'rose-dust';
      act({
        type: 'visit',
        station: dist(p, stationInfo(closest).point) < 55 ? closest : suggested,
      });
    }
  }
  const action = (
    id: keyof typeof paths,
    fn: () => void,
    text = false,
    lead = false,
  ) => (
    <StoryButton
      data-pollen-action={id}
      aria-label={ui[id]}
      title={ui[id]}
      className={lead ? 'pollen-lead' : undefined}
      press={fn}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={paths[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{ui[id]}</span>}
    </StoryButton>
  );
  function podButton(flower: Flower) {
    const label = flower === 'amber' ? ui.podAmber : ui.podRose;
    return (
      <StoryButton
        key={flower}
        data-pollen-action={'pod-' + flower}
        aria-label={label}
        title={label}
        aria-pressed={s.opened[flower]}
        press={() => act({ type: 'pod', flower })}
      >
        <svg viewBox="0 0 34 32" aria-hidden="true">
          <VisitIcon
            station={flower === 'amber' ? 'amber-centre' : 'rose-centre'}
          />
        </svg>
      </StoryButton>
    );
  }
  return (
    <section
      ref={frame}
      className="aya-pollen"
      data-pollen-garden=""
      data-pollen-phase={s.phase}
      data-pollen-fur={s.fur.length}
      data-pollen-count-amber={count(s, 'amber')}
      data-pollen-count-rose={count(s, 'rose')}
      data-pollen-note={s.note}
      data-pollen-x={s.bee.p.x}
      data-pollen-y={s.bee.p.y}
      data-pollen-facing={s.bee.facing}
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
        {action('home', onHome)}
      </header>
      <div className="pollen-stage">
        <img
          src={end ? nursery : s.seeds.length ? afternoon : meadowArt}
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 620 365"
          role="group"
          data-pollen-scene=""
          aria-label={end ? ui.nursery : ui.scene}
          tabIndex={end ? -1 : 0}
          onPointerDown={down}
          onPointerMove={track}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (end) return;
            const directions: Record<string, [number, number]> = {
                ArrowUp: [0, -14],
                ArrowDown: [0, 14],
                ArrowLeft: [-14, 0],
                ArrowRight: [14, 0],
              },
              d = directions[e.key];
            if (d) {
              e.preventDefault();
              act({
                type: 'fly',
                to: { x: s.bee.p.x + d[0], y: s.bee.p.y + d[1] },
              });
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: 'visit', station: nearest(s.bee.p) });
            }
          }}
        >
          {end ? (
            flowers.map((flower) => <Pod key={flower} s={s} flower={flower} />)
          ) : (
            <Meadow s={s} />
          )}
        </svg>
      </div>
      <div className="pollen-status">
        {notes.map((n) => (
          <span key={n} aria-hidden="true">
            {ui[n]}
          </span>
        ))}
        <p role="status">{ui[s.note]}</p>
      </div>
      {!end ? (
        <div className="pollen-row">
          {stations.map((name) => (
            <StoryButton
              key={name}
              data-pollen-action={name}
              aria-label={ui[labels[name]]}
              title={ui[labels[name]]}
              press={() => act({ type: 'visit', station: name })}
            >
              <svg viewBox="0 0 34 32" aria-hidden="true">
                <VisitIcon station={name} />
              </svg>
            </StoryButton>
          ))}
          {action('show', () => act({ type: 'show' }), true, ready)}
        </div>
      ) : (
        <div className="pollen-row">
          {flowers.map(podButton)}
          {action('replay', () => act({ type: 'replay' }), true)}
        </div>
      )}
    </section>
  );
}
