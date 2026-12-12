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
import { skiffCopy } from './copy';
import { Pond } from './Pond';
import { piers } from './art';
import {
  launch,
  notch,
  dab,
  blot,
  berthed,
  clip,
  onCork,
  spread,
  type Stage,
  type P,
  type Trip,
  type Pose,
} from './water';
import './skiffs.css';
type Move = {
  at: P;
  kind: 'dab' | 'blot';
  frames: Pose[];
  trip: Trip;
  amount: number;
};
type Finger = {
  id: number;
  inv: DOMMatrix;
  p: DOMPoint;
  start: P;
  live: P;
  free: boolean;
  touchingWand: boolean;
  distance: number;
};
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  top: 'm4 5 15 11m-3-7 5 8-9-1',
  middle: 'M3 16h19m-6-6 7 6-7 6',
  bottom: 'M4 27l16-12m-7 1 9-3-5 8',
  water: 'M2 14q4-6 8 0t8 0 8 0M3 23q4-6 8 0t8 0 8 0',
  repeat: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  blot: 'm6 11 15-6 8 10-18 12-9-9ZM8 15l11 6',
  undo: 'm4 10 8-7v5h5a10 10 0 1 1-8 16m-5-14 8 7v-5',
  keep: 'M4 16l8 9L28 7',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
  first: 'M6 4v24m19-23L9 16l16 11z',
  step: 'm4 7 12 9-12 9zm14 0 12 9-12 9z',
};
const hints = [
  'start',
  'steer',
  'weak',
  'open',
  'dry',
  'docked',
  'look',
] as const;
type Words = ReturnType<typeof skiffCopy>;
type Key = keyof typeof icons;
function Control({
  k,
  c,
  press,
  disabled = false,
}: {
  k: Key;
  c: Words;
  press: () => void;
  disabled?: boolean;
}) {
  return (
    <StoryButton data-skiff-action={k} disabled={disabled} press={press}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={icons[k]} />
      </svg>
      {c[k]}
    </StoryButton>
  );
}
export function SoapSkiffs({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = skiffCopy(locale),
    motion = useStoryMotion(),
    root = useRef<HTMLElement>(null),
    hand = useRef<Finger | null>(null);
  const [book, save] = useState<Move[][]>([]),
    [index, select] = useState<Stage>(0),
    [moves, record] = useState<Move[]>([]),
    [shown, show] = useState(0),
    [held, hold] = useState<P | null>(null),
    [film, roll] = useState<Move | null>(null),
    [frame, seek] = useState(0),
    [hint, say] = useState<(typeof hints)[number]>('start');
  const done = book.length === 2,
    stage = done ? index : book.length === 0 ? 0 : 1,
    saved = book[stage] ?? [],
    rows = done ? saved.slice(0, shown) : moves,
    trip = rows.at(-1)?.trip ?? launch(stage),
    pose = film?.frames[frame] ?? trip.boat,
    tip = held ?? notch(stage, pose, 1),
    arrived = !film && berthed(stage, pose),
    last = rows.at(-1),
    tracks = rows.filter((m) => m.kind === 'dab').map((m) => m.frames),
    drawn = film ? [...tracks, film.frames.slice(0, frame + 1)] : tracks;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-skiff-picture]' : '[data-skiff-action="middle"]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, done]);
  useEffect(() => {
    if (!film) return;
    const start = performance.now();
    let handle = 0,
      n = 0;
    function tick(now: number) {
      if (!film) return;
      n = motion
        ? Math.max(
            n,
            Math.min(film.frames.length - 1, Math.floor((now - start) / 24)),
          )
        : film.frames.length - 1;
      seek(n);
      if (n >= film.frames.length - 1) {
        record((s) => [...s, film]);
        roll(null);
      } else handle = requestAnimationFrame(tick);
    }
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [film, motion]);
  function apply(point: P) {
    const at = { x: point.x, y: point.y };
    if (done || film) return;
    if (onCork(stage, trip.boat, at)) {
      say('dry');
      return;
    }
    const shot = dab(stage, trip, at),
      m: Move = {
        at,
        kind: 'dab',
        frames: shot.frames,
        trip: shot.trip,
        amount: shot.added,
      };
    const dist = Math.hypot(
      trip.boat.x - m.trip.boat.x,
      trip.boat.y - m.trip.boat.y,
    );
    say(shot.added < 0.54 ? 'weak' : dist < 3 ? 'open' : 'steer');
    if (motion) {
      seek(0);
      roll(m);
    } else record([...moves, m]);
  }
  const act = (k: Key) => {
    if (k === 'home') {
      onHome();
      return;
    }
    if (k === 'again') {
      save([]);
      record([]);
      select(0);
      show(0);
      hold(null);
      say('start');
      return;
    }
    if (k === 'first') {
      show(0);
      return;
    }
    if (k === 'step') {
      show(Math.min(saved.length, shown + 1));
      return;
    }
    if (film || done) return;
    if (k === 'undo') {
      record(moves.slice(0, -1));
      say('steer');
      return;
    }
    if (k === 'keep') {
      if (!arrived) return;
      const all = [...book, moves];
      save(all);
      if (book.length === 0) {
        record([]);
        say('start');
      } else {
        select(0);
        show(all[0]?.length ?? 0);
      }
      return;
    }
    if (k === 'blot') {
      if (last) {
        record([
          ...moves,
          {
            at: last.at,
            kind: 'blot',
            frames: [],
            trip: blot(trip, last.at),
            amount: 0,
          },
        ]);
        say('steer');
      }
      return;
    }
    if (k === 'repeat') {
      if (last) apply(last.at);
      return;
    }
    apply(
      k === 'water'
        ? { x: 63, y: 62 }
        : notch(stage, trip.boat, k === 'top' ? 0 : k === 'bottom' ? 2 : 1),
    );
  };
  function down(e: PointerEvent<SVGSVGElement>) {
    if (done || film || hand.current || e.button !== 0) return;
    const node = (e.target as Element).closest<SVGElement>(
      '[data-skiff-grip],[data-skiff-water]',
    );
    const m = e.currentTarget.getScreenCTM();
    if (!node || !m) return;
    const inv = m.inverse(),
      p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inv),
      free = node.hasAttribute('data-skiff-water');
    const pointer = new DOMPoint(e.clientX, e.clientY);
    const touchingWand =
      !free &&
      Array.from(
        e.currentTarget.querySelectorAll<SVGGeometryElement>(
          '[data-skiff-wand] > path, [data-skiff-wand] > ellipse',
        ),
      ).some((shape) => {
        const matrix = shape.getScreenCTM();
        if (!matrix) return false;
        const local = pointer.matrixTransform(matrix.inverse());
        return [
          [0, 0],
          [2, 0],
          [-2, 0],
          [0, 2],
          [0, -2],
        ].some(([x = 0, y = 0]) => {
          const nearby = new DOMPoint(local.x + x, local.y + y);
          return (
            shape.isPointInStroke(nearby) ||
            (shape.tagName === 'ellipse' && shape.isPointInFill(nearby))
          );
        });
      });
    hand.current = {
      id: e.pointerId,
      inv,
      p,
      start: tip,
      live: free ? p : tip,
      free,
      touchingWand,
      distance: 0,
    };
    hold(free ? p : tip);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inv),
      dx = p.x - h.p.x,
      dy = p.y - h.p.y;
    h.distance = Math.max(h.distance, Math.hypot(dx, dy));
    h.live = {
      x: clip(h.free ? p.x : h.start.x + dx, 4, 536),
      y: clip(h.free ? p.y : h.start.y + dy, 4, 321),
    };
    hold(h.live);
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    hold(null);
    apply(!h.free && !h.touchingWand && h.distance < 5 ? h.p : h.live);
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (hand.current?.id === e.pointerId) {
      hand.current = null;
      hold(null);
    }
  }
  const toolbar = (k: Key, disabled = false) => (
    <Control key={k} c={c} k={k} disabled={disabled} press={() => act(k)} />
  );
  return (
    <section
      className="sanna-skiffs"
      data-skiff-story=""
      ref={root}
      data-skiff-stage={done ? 2 : stage}
      data-skiff-vessel={stage}
      data-skiff-count={rows.length}
      data-skiff-add={last?.amount ?? 0}
      data-skiff-ready={arrived}
      data-skiff-busy={!!film}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {toolbar('home')}
      </header>
      {done && (
        <div className="sanna-tools">
          {book.map((story, i) => (
            <StoryButton
              key={i}
              data-skiff-picture={i}
              aria-pressed={i === index}
              press={() => {
                select(i === 0 ? 0 : 1);
                show(story.length);
              }}
            >
              <img src={piers[i === 0 ? 0 : 1]} alt="" />
              {i ? c.bird : c.duck}
            </StoryButton>
          ))}
        </div>
      )}
      <Pond
        stage={stage}
        trip={
          film
            ? {
                boat: pose,
                patches: spread(
                  [
                    ...trip.patches,
                    { ...film.at, age: 0, amount: film.amount },
                  ],
                  frame * 0.06,
                ),
              }
            : trip
        }
        pose={pose}
        tip={tip}
        tracks={drawn}
        done={done}
        arrived={arrived}
        label={c.scene}
        wand={c.wand}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {done ? (
        <div className="sanna-tools">
          {toolbar('first', !shown)}
          {toolbar('step', shown >= saved.length)}
          {toolbar('again')}
        </div>
      ) : (
        <>
          <div className="sanna-tools">
            {(['top', 'middle', 'bottom', 'water'] as const).map((k) =>
              toolbar(k, !!film),
            )}
          </div>
          <div className="sanna-tools">
            {toolbar('repeat', !last || !!film)}
            {toolbar('blot', !last || !!film)}
            {toolbar('undo', !last || !!film)}
            {arrived && toolbar('keep')}
          </div>
        </>
      )}
      <div className="sanna-hint">
        {hints.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[done ? 'look' : arrived ? 'docked' : hint]}</p>
      </div>
    </section>
  );
}
