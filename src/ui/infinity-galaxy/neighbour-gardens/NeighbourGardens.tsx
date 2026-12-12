import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { gardens, inspectGarden, type Flower } from './plan';
import { gardenCopy } from './copy';
import {
  empty,
  flowers,
  idleBee,
  kinds,
  nearest,
  put,
  touchingCorners,
  type Garden,
  type Point,
} from './planting';
import { GardenField } from './GardenField';
import { Bee, Plots, Sprite } from './Plots';
import art from './beds.webp';
import './gardens.css';
type Trip = {
  kind: Flower | null;
  path: Point[];
  leg: number;
  progress: number;
  pause: number;
};
const rest = (): Trip => ({
  kind: null,
  path: [idleBee],
  leg: 0,
  progress: 0,
  pause: 0,
});
function position(trip: Trip) {
  const a = trip.path[trip.leg] ?? idleBee,
    b = trip.path[trip.leg + 1] ?? a;
  const value = trip.progress;
  return {
    x: a.x + (b.x - a.x) * value,
    y:
      a.y +
      (b.y - a.y) * value -
      Math.sin(Math.PI * value) *
        Math.min(16, Math.hypot(b.x - a.x, b.y - a.y) / 5),
  };
}
function facing(t: Trip) {
  const a = t.path[t.leg] ?? idleBee,
    b = t.path[t.leg + 1] ?? t.path[t.leg - 1];
  return b
    ? (t.leg === t.path.length - 1 ? a.x - b.x : b.x - a.x) < 0
      ? -1
      : 1
    : 1;
}
function travel(t: Trip, dt: number): Trip {
  const a = t.path[t.leg] ?? idleBee,
    b = t.path[t.leg + 1];
  if (!b) return t;
  if (t.pause > 0) return { ...t, pause: Math.max(0, t.pause - dt) };
  const progress = Math.min(
    1,
    t.progress + (dt * 150) / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
  );
  return progress >= 1
    ? { ...t, leg: t.leg + 1, progress: 0, pause: 0.38 }
    : { ...t, progress };
}
function pickPath(start: Point, g: Garden, index: 0 | 1, kind: Flower) {
  const spots = flowers(gardens[index], g).filter((b) => b.kind === kind);
  const path = [start];
  while (spots.length) {
    const src = path[path.length - 1] ?? start;
    const best = nearest(spots, src, Infinity);
    if (!best) break;
    spots.splice(spots.indexOf(best), 1);
    if (Math.hypot(best.head.x - src.x, best.head.y - src.y) > 0.01)
      path.push(best.head);
  }
  return path;
}
export function NeighbourGardens({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const t = gardenCopy(locale),
    motion = useStoryMotion(),
    [kept, setKept] = useState<Garden[]>([]),
    [garden, setGarden] = useState<Garden>(empty),
    [selected, setSelected] = useState<Flower>('star'),
    [tried, setTried] = useState(false),
    [active, setActive] = useState<0 | 1>(0),
    [visits, setVisits] = useState<Trip[]>(() => [rest(), rest()]),
    [held, setHeld] = useState(false);
  const root = useRef<HTMLElement>(null),
    pointerAction = useRef(false),
    done = kept.length === 2,
    idx = kept.length === 0 ? 0 : 1,
    map = gardens[idx],
    result = inspectGarden(map, garden.plants),
    shown = done ? (kept[active] ?? garden) : garden,
    trip = visits[active] ?? rest(),
    running = done && trip.leg < trip.path.length - 1;
  const matches = touchingCorners(map).some(
    (c) => garden.plants[c.a] && garden.plants[c.a] === garden.plants[c.b],
  );
  useLayoutEffect(() => {
    const n = root.current;
    if (!n) return;
    const focus = done ? '[data-visit="0"]' : '[data-kind="star"]';
    if (kept.length || !n.contains(document.activeElement))
      n.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }, [kept.length, done]);
  useEffect(() => {
    if (!motion || held || !running) return;
    let prev = performance.now(),
      frame = 0;
    const tick = (time: number) => {
      const dt = Math.max(0, Math.min(0.1, (time - prev) / 1000));
      prev = Math.max(time, prev);
      setVisits((old) => old.map((v, i) => (i === active ? travel(v, dt) : v)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motion, held, running, active]);
  function plant(cell: number, k: Flower, p?: Point) {
    setGarden((g) => put(g, map, cell, k, p));
    setTried(false);
  }
  function finish() {
    if (!result.complete) {
      setTried(true);
      return;
    }
    setKept([...kept, garden]);
    setGarden(empty());
    setTried(false);
  }
  function look(i: 0 | 1) {
    const plan = kept[i];
    if (!plan) return;
    setActive(i);
    setVisits((old) =>
      old.map((v, j) => {
        if (j !== i) return v;
        const choices = kinds.filter((k) => plan.plants.includes(k)),
          kind =
            choices[(choices.indexOf(v.kind as Flower) + 1) % choices.length];
        if (!kind) return v;
        return {
          kind,
          path: pickPath(position(v), plan, i, kind),
          leg: 0,
          progress: 0,
          pause: 0,
        };
      }),
    );
  }
  function visitAt(p: Point) {
    const flower = nearest(flowers(gardens[active], shown), p, 46);
    setVisits((old) =>
      old.map((v, j) =>
        j === active
          ? {
              kind: flower?.kind ?? v.kind,
              path: [position(v), flower?.head ?? p],
              leg: 1,
              progress: 0,
              pause: 0,
            }
          : v,
      ),
    );
  }
  function next() {
    if (!running) {
      look(active);
      return;
    }
    setVisits((old) =>
      old.map((v, j) =>
        j === active
          ? {
              ...v,
              leg: Math.min(v.leg + 1, v.path.length - 1),
              progress: 0,
              pause: 0.38,
            }
          : v,
      ),
    );
  }
  return (
    <section
      className="tuva"
      ref={root}
      data-neighbour-gardens=""
      lang={locale}
      data-stage={kept.length}
      data-clashes={result.clashes.length}
      data-active-garden={active}
      onPointerDownCapture={() => {
        pointerAction.current = false;
      }}
      onClickCapture={(e) => {
        if (pointerAction.current && e.detail) {
          pointerAction.current = false;
          e.stopPropagation();
          e.preventDefault();
        }
      }}
    >
      <header>
        <img src={art} alt="" />
        <h2>{t.title}</h2>
        <StoryButton data-tuva-home="" aria-label={t.home} press={onHome}>
          ⌂
        </StoryButton>
      </header>
      {done && (
        <div className="tuva-tour">
          {kept.map((g, n) => {
            const index = n === 0 ? 0 : 1,
              v = visits[index] ?? rest();
            return (
              <div key={index} data-kept={g.plants.join(',')}>
                <StoryButton
                  data-visit={index}
                  aria-label={t.visit + ' · ' + t.garden + ' ' + (n + 1)}
                  aria-pressed={active === index}
                  press={() => look(index)}
                >
                  <svg viewBox="130 0 465 425" aria-hidden="true">
                    <Plots
                      map={gardens[index]}
                      garden={g}
                      twilight
                      search={v.kind}
                    />
                    <Bee head={position(v)} facing={facing(v)} />
                  </svg>
                  <span>
                    {t.garden} {n + 1}
                  </span>
                </StoryButton>
              </div>
            );
          })}
        </div>
      )}
      <GardenField
        key={done ? 'tour' : idx}
        map={done ? gardens[active] : map}
        garden={shown}
        labels={t}
        selected={selected}
        twilight={done || idx === 1}
        choose={setSelected}
        plant={plant}
        onHandled={() => {
          pointerAction.current = true;
        }}
        tour={done}
        bee={position(trip)}
        facing={facing(trip)}
        search={trip.kind}
        route={[...trip.path.slice(0, trip.leg + 1), position(trip)]}
        onVisit={visitAt}
        advance={next}
        hold={setHeld}
      />
      <div className="tuva-actions">
        {done ? (
          <>
            <StoryButton data-tuva-next="" aria-label={t.visit} press={next}>
              <svg viewBox="0 0 40 34" aria-hidden="true">
                <Sprite index={4} at={{ x: 19, y: 16 }} size={35} />
              </svg>
              <span>{t.visit}</span>
            </StoryButton>
            <StoryButton
              data-tuva-replay=""
              aria-label={t.again}
              press={() => {
                setKept([]);
                setGarden(empty());
                setSelected('star');
                setTried(false);
                setActive(0);
                setVisits([rest(), rest()]);
              }}
            >
              ↻
            </StoryButton>
          </>
        ) : (
          <StoryButton data-gate="" aria-label={t.finish} press={finish}>
            <svg width="37" height="31" viewBox="0 0 40 34" aria-hidden="true">
              <path
                d="M4 30V6m28 24V6M7 25h23M7 13h23m-21 0v15m7-16v16m7-16v16"
                fill="none"
                stroke="#f9d991"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="m29 7 6-4-1 6"
                fill="none"
                stroke="#a9dab1"
                strokeWidth="2.5"
              />
            </svg>
            <span>{t.finish}</span>
          </StoryButton>
        )}
      </div>
      <p role="status">
        {done
          ? t.end
          : result.clashes.length
            ? t.clash
            : tried
              ? t.empty
              : matches
                ? t.corner
                : t.start}
      </p>
    </section>
  );
}
