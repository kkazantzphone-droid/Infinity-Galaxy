import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { hillsCopy } from './copy';
import { Railway, Cup, Marble } from './Railway';
import {
  adjust,
  clamp,
  initial,
  roll,
  stepFrame,
  trace,
  type Bed,
  type Heights,
  type Point,
  type Post,
  type Trip,
} from './rolling';
import workshop from './workshop.webp';
import fairArt from './fair.webp';
import './marble-hills.css';
const beds: Bed[] = ['tulip', 'bell'];
const blank = (): Record<Bed, Heights> => ({
  tulip: initial('tulip'),
  bell: initial('bell'),
});
const icons: Record<string, string> = {
  raise: '↑',
  lower: '↓',
  roll: '▶',
  step: '▷',
  rewind: '↶',
  keep: '✓',
  fair: '✦',
  replay: '↻',
  both: '▤',
  zoom: '⌕',
  p0: '▲',
  p1: '◆',
  p2: '●',
};
type Grip = {
  id: number;
  post: Post;
  from: Point;
  original: Heights;
  selected: Post;
  cue: boolean;
  tap: string;
};
export function MarbleHills({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = hillsCopy(locale),
    motion = useStoryMotion(),
    [bed, choose] = useState<Bed>('tulip'),
    [boards, setBoards] = useState(blank),
    [selected, select] = useState<Post>(1),
    [cue, guide] = useState(true),
    [run, setRun] = useState<Trip | null>(null),
    [frame, seek] = useState(0),
    [manual, pause] = useState(false),
    [epoch, reread] = useState(0),
    [kept, store] = useState<Trip[]>([]),
    [fair, open] = useState(false),
    [watch, encore] = useState<Bed | null>(null),
    [zoom, inspect] = useState(false),
    [ghost, compare] = useState('');
  const hand = useRef<Grip | null>(null),
    section = useRef<HTMLElement>(null),
    previous = useRef(''),
    nextFocus = useRef('');
  const trip = fair ? (kept.find((q) => q.bed === watch) ?? null) : run,
    end = trip ? trip.frames.length - 1 : 0,
    finish = frame >= end;
  const phase = fair
    ? 'fair'
    : kept.length === 2
      ? 'ready'
      : !trip
        ? 'build'
        : finish
          ? trip.result
          : 'run';
  const note = fair
    ? c.show
    : phase === 'ready'
      ? c.ready
      : phase === 'cup'
        ? c.caught
        : phase === 'return'
          ? c.backwards
          : phase === 'run'
            ? c.rolling
            : cue
              ? c.first
              : kept.length && !ghost
                ? c.next
                : c.edit;
  useEffect(() => {
    if (!trip || !motion || manual) return;
    let handle = 0;
    const start = performance.now();
    let i = 0;
    const paint = (time: number) => {
      const elapsed = (time - start) / 1000;
      while (
        i < trip.frames.length - 1 &&
        (trip.frames[i + 1]?.t ?? Infinity) <= elapsed
      )
        i++;
      seek(i);
      if (i < trip.frames.length - 1) handle = requestAnimationFrame(paint);
    };
    handle = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(handle);
  }, [trip, motion, manual, epoch]);
  useLayoutEffect(() => {
    const sig =
      phase + '-' + bed + (fair ? '-' + (watch ?? '') + '-' + finish : '');
    if (previous.current === sig && !nextFocus.current) return;
    const first = !previous.current;
    previous.current = sig;
    const go =
      nextFocus.current ||
      (first || (phase === 'fair' && !watch)
        ? 'h2'
        : phase === 'run'
          ? 'step'
          : phase === 'cup'
            ? 'keep'
            : phase === 'return'
              ? 'rewind'
              : phase === 'ready'
                ? 'fair'
                : phase === 'fair' && watch
                  ? finish
                    ? 'watch-' + watch
                    : 'step'
                  : 'roll');
    nextFocus.current = '';
    section.current
      ?.querySelector<HTMLElement>(
        go === 'h2' ? 'h2' : '[data-hill-action="' + go + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  function setY(post: Post, y: number) {
    setBoards((v) => ({ ...v, [bed]: adjust(v[bed], post, y) }));
    guide(false);
  }
  function play(b: Bed) {
    encore(b);
    seek(0);
    pause(false);
    reread((n) => n + 1);
  }
  function action(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      choose('tulip');
      setBoards(blank());
      select(1);
      guide(true);
      setRun(null);
      seek(0);
      pause(false);
      store([]);
      open(false);
      encore(null);
      inspect(false);
      compare('');
      previous.current = '';
      return;
    }
    if (id === 'watch-tulip' || id === 'watch-bell') {
      play(id === 'watch-tulip' ? 'tulip' : 'bell');
      return;
    }
    if (id === 'zoom') {
      if (!watch) play(kept[0]?.bed ?? 'tulip');
      nextFocus.current = 'both';
      inspect(true);
      return;
    }
    if (id === 'both') {
      inspect(false);
      section.current
        ?.querySelector<HTMLElement>(
          '[data-hill-action="watch-' + (watch ?? 'tulip') + '"]',
        )
        ?.focus({ preventScroll: true });
      return;
    }
    if (id === 'step' && trip) {
      pause(true);
      seek((v) => stepFrame(trip, v));
      return;
    }
    if (id === 'fair' && kept.length === 2) {
      open(true);
      setRun(null);
      encore(null);
      seek(0);
      return;
    }
    if (fair || phase === 'ready') return;
    if (id === 'rewind') {
      if (run) compare(trace(run, frame));
      setRun(null);
      seek(0);
      pause(false);
      guide(false);
      return;
    }
    if (id === 'keep' && phase === 'cup' && run) {
      const next = [...kept, run];
      store(next);
      setRun(null);
      seek(0);
      compare('');
      guide(false);
      if (next.length === 1) {
        choose(bed === 'tulip' ? 'bell' : 'tulip');
        select(1);
      }
      return;
    }
    if (phase !== 'build') return;
    if (id === 'tulip' || id === 'bell') {
      if (!kept.some((t) => t.bed === id)) {
        choose(id);
        compare('');
        select(1);
        guide(false);
      }
      return;
    }
    if (id === 'p0' || id === 'p1' || id === 'p2') {
      select(Number(id[1]) as Post);
      return;
    }
    if (id === 'raise' || id === 'lower') {
      const y = boards[bed][selected] + (id === 'raise' ? -18 : 18);
      if (y <= 88 || y >= 274)
        nextFocus.current = id === 'raise' ? 'lower' : 'raise';
      setY(selected, y);
      return;
    }
    if (id === 'roll') {
      setRun(roll(bed, boards[bed]));
      seek(0);
      pause(false);
      guide(false);
      reread((n) => n + 1);
    }
  }
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : { x: 0, y: 0 };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const node = (e.target as Element).closest<SVGElement>(
      '[data-hill-grip],[data-hill-launch],[data-hill-panel-target]',
    );
    if (!node) return;
    const k = node.getAttribute('data-hill-grip'),
      b = node.getAttribute('data-hill-panel-target'),
      post = (k === null ? selected : Number(k)) as Post;
    hand.current = {
      id: e.pointerId,
      post,
      from: point(e),
      original: boards[bed],
      selected,
      cue,
      tap: b ? 'watch-' + b : k === null ? 'roll' : '',
    };
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (k !== null) select(post);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || e.pointerId !== h.id || h.tap) return;
    setY(h.post, h.original[h.post] + point(e).y - h.from.y);
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel: boolean) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (cancel) {
      if (!h.tap) {
        setBoards((v) => ({ ...v, [bed]: h.original }));
        select(h.selected);
        guide(h.cue);
      }
    } else if (h.tap) {
      const p = point(e);
      if (Math.hypot(p.x - h.from.x, p.y - h.from.y) < 22) action(h.tap);
    } else {
      const p = point(e);
      if (p.y !== h.from.y) move(e);
    }
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (
      phase === 'build' &&
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    ) {
      e.preventDefault();
      select(clamp(selected + (e.key === 'ArrowLeft' ? -1 : 1), 0, 2) as Post);
      return;
    }
    const id = (
      {
        ArrowUp: 'raise',
        ArrowDown: 'lower',
        ' ': phase === 'build' ? 'roll' : 'step',
        Enter: phase === 'build' ? 'roll' : 'step',
      } as Record<string, string>
    )[e.key];
    if (id) {
      e.preventDefault();
      action(id);
    }
  }
  function button(
    id: string,
    label: string,
    disabled = false,
    pressed?: boolean,
  ) {
    const token = beds.find((b) => id === b || id === 'watch-' + b);
    return (
      <StoryButton
        key={id}
        data-hill-action={id}
        aria-label={label}
        title={label}
        disabled={disabled}
        aria-pressed={pressed}
        press={() => action(id)}
      >
        {token ? (
          <svg viewBox="0 0 78 65" aria-hidden="true">
            <Cup bed={token} x={39} y={0} />
          </svg>
        ) : id === 'roll' ? (
          <svg viewBox="-14 -14 28 28" aria-hidden="true">
            <Marble bed={bed} x={0} y={0} angle={0} r={13} />
          </svg>
        ) : (
          <i aria-hidden="true">{icons[id]}</i>
        )}
        <span>{label}</span>
      </StoryButton>
    );
  }
  const current = trip?.frames[frame],
    built = phase === 'build',
    rolling = phase === 'run',
    playableFair = fair && trip && !finish,
    working = phase === 'ready' ? (kept[kept.length - 1] ?? null) : run;
  return (
    <section
      ref={section}
      className="marble-hills"
      data-hill-root=""
      data-hill-phase={phase}
      data-bed={bed}
      data-frame={frame}
      data-last={end}
      data-turn={trip?.turn ?? ''}
      data-watch={watch ?? ''}
      data-order={kept.map((k) => k.bed).join(',')}
      data-selected={selected}
    >
      <header>
        <h2 tabIndex={-1}>{fair ? c.ending : c.title}</h2>
        <StoryButton
          data-hill-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{note}</p>
      <svg
        className="hill-field"
        data-hill-field=""
        viewBox="0 0 600 400"
        aria-label={c.scene}
        role="group"
        tabIndex={0}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e, false)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
      >
        <image
          href={fair ? fairArt : workshop}
          width="600"
          height="400"
          data-hill-art={fair ? 'fair' : 'workshop'}
          pointerEvents="none"
        />
        {fair ? (
          <>
            {kept.map((k, i) => {
              const played = k.bed === watch,
                at = played ? frame : k.frames.length - 1;
              return (
                <g
                  key={k.bed}
                  data-hill-picture={k.bed}
                  transform={
                    'translate(346 ' +
                    (i === 0 ? 135 : 252) +
                    ') scale(.47) translate(-305 -230)'
                  }
                >
                  <Railway
                    bed={k.bed}
                    heights={k.heights}
                    trip={k}
                    frame={at}
                  />
                  <rect
                    x="-65"
                    y="115"
                    width="730"
                    height="210"
                    fill="transparent"
                    data-hill-panel-target={k.bed}
                  />
                </g>
              );
            })}
            {zoom && trip && (
              <g data-hill-zoom={trip.bed} transform="translate(-8 3)">
                <rect
                  x="17"
                  y="64"
                  width="578"
                  height="279"
                  rx="13"
                  fill="#d9e7ce"
                  stroke="#925a37"
                  strokeWidth="5"
                />
                <Railway
                  bed={trip.bed}
                  heights={trip.heights}
                  trip={trip}
                  frame={frame}
                />
              </g>
            )}
          </>
        ) : (
          <Railway
            bed={bed}
            heights={boards[bed]}
            trip={working}
            frame={
              phase === 'ready' && working ? working.frames.length - 1 : frame
            }
            selected={selected}
            active={built}
            cue={built && cue}
            ghost={ghost}
          />
        )}
      </svg>
      {trip && (
        <div className="hill-film">
          <input
            data-hill-film=""
            type="range"
            min="0"
            max={end}
            step="1"
            value={frame}
            aria-label={c.film}
            onChange={(e) => {
              pause(true);
              seek(Number(e.target.value));
            }}
          />
          <output
            data-hill-sample=""
            data-x={current?.x}
            data-floor={current?.floor}
            data-cx={current?.cx}
            data-cy={current?.cy}
            data-speed={current?.speed}
            data-t={current?.t}
            data-distance={current?.distance}
            aria-hidden="true"
          />
        </div>
      )}
      <div className="hill-tools">
        {fair ? (
          <>
            <div>
              {kept.map((k) =>
                button('watch-' + k.bed, c[k.bed], false, k.bed === watch),
              )}
            </div>
            <div>
              {button('step', c.step, !playableFair)}
              {zoom ? button('both', c.both) : button('zoom', c.close)}
              {button('replay', c.replay)}
            </div>
          </>
        ) : phase === 'ready' ? (
          <div>{button('fair', c.fair)}</div>
        ) : built ? (
          <>
            <div>
              {beds.map((b) =>
                button(
                  b,
                  c[b],
                  kept.some((k) => k.bed === b),
                  b === bed,
                ),
              )}
            </div>
            <div>
              {[c.firstPost, c.middlePost, c.lastPost].map((label, i) =>
                button('p' + i, label, false, selected === i),
              )}
            </div>
            <div>
              {button('raise', c.raise, boards[bed][selected] <= 88)}
              {button('lower', c.lower, boards[bed][selected] >= 274)}
              {button('roll', c.roll)}
            </div>
          </>
        ) : (
          <div>
            {button('rewind', c.rewind)}
            {rolling
              ? button('step', c.step)
              : phase === 'cup'
                ? button('keep', c.keep)
                : button('step', c.step, true)}
          </div>
        )}
      </div>
    </section>
  );
}
