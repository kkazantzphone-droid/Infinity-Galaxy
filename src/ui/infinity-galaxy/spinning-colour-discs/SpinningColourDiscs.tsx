import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  adjust,
  drive,
  elapsed,
  make,
  matching,
  mixPaint,
  reflectance,
  target,
  type Job,
  type Dancer,
} from './optics';
import { Field } from './Field';
import { Badge, Performer, Wheel } from './PaperWheel';
import { discCopy } from './copy';
import show from './show.webp';
import './discs.css';
type Words = ReturnType<typeof discCopy>;
type Action =
  | 'spin'
  | 'brake'
  | 'step'
  | 'more'
  | 'less'
  | 'pair'
  | 'keep'
  | 'restore'
  | 'both'
  | 'replay'
  | 'home';
const signs: Record<Action, string> = {
  spin: '⟳',
  brake: '■',
  step: '▹',
  more: '◕',
  less: '◔',
  pair: '◐',
  keep: '✧',
  restore: '⟲',
  both: '▣',
  replay: '↻',
  home: '⌂',
};
const dancers: Dancer[] = ['fox', 'moth'];
const makeJobs = () => ({ fox: make('fox'), moth: make('moth') });
function Button({
  id,
  press,
  w,
  disabled,
}: {
  id: Action;
  press: () => void;
  w: Words;
  disabled?: boolean | undefined;
}) {
  return (
    <StoryButton
      data-disc-action={id}
      disabled={disabled}
      aria-label={w[id]}
      press={press}
    >
      <b aria-hidden="true">{signs[id]}</b>
      <small>{w[id]}</small>
    </StoryButton>
  );
}
function Miniature({ g, slot }: { g: Job; slot: number }) {
  const ink = mixPaint(g.dancer, g.pair, g.fraction),
    left = slot === 0,
    foot = { x: left ? 207 : 447, y: 329 },
    mx = left ? 82 : 339,
    my = 260,
    scale = 0.32;
  return (
    <svg viewBox={left ? '0 0 300 400' : '300 0 300 400'} aria-hidden="true">
      <image href={show} width="600" height="400" />
      <Performer
        dancer={g.dancer}
        foot={foot}
        size={188}
        color={ink}
        kind="kept"
      />
      <g
        transform={`translate(${mx - 310 * scale} ${my - 193 * scale}) scale(${scale})`}
      >
        <Wheel g={{ ...g, omega: 0 }} />
      </g>
      <Badge
        dancer={g.dancer}
        x={mx}
        y={191}
        r={25}
        color={ink}
        kind="receipt"
      />
    </svg>
  );
}
export function SpinningColourDiscs({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const w = discCopy(locale),
    motion = useStoryMotion(),
    [jobs, setJobs] = useState(makeJobs),
    [page, setPage] = useState<Dancer>('fox'),
    [saved, setSaved] = useState<Job[]>([]),
    [zoom, setZoom] = useState<Job | null>(null),
    [frozen, setFrozen] = useState(false),
    [held, setHeld] = useState(false),
    [notice, setNotice] = useState(false);
  const section = useRef<HTMLElement>(null),
    last = useRef<Dancer>('fox'),
    handledPointer = useRef<number | null>(null),
    inspecting = zoom !== null,
    overview = saved.length === 2 && !inspecting,
    g = zoom ?? jobs[page],
    spinning = g.omega !== 0,
    good = matching(g),
    value = reflectance(g.pair, g.fraction);
  const update = useCallback(
    (f: (old: Job) => Job) => {
      if (inspecting) setZoom((v) => (v ? f(v) : v));
      else setJobs((v) => ({ ...v, [page]: f(v[page]) }));
    },
    [inspecting, page],
  );
  useEffect(() => {
    if (!motion || !spinning || held || frozen || overview) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, now - previous) / 1000;
      previous = Math.max(previous, now);
      update((v) => elapsed(v, dt));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [spinning, motion, held, frozen, overview, update, g.dancer]);
  useLayoutEffect(() => {
    const root = section.current;
    if (!root) return;
    let selector = '';
    if (overview) selector = '[data-disc-kept="' + last.current + '"]';
    else if (inspecting) selector = '[data-disc-action=brake]';
    else {
      const el = root.ownerDocument.activeElement;
      if (
        !el ||
        !root.contains(el) ||
        (el instanceof HTMLButtonElement && el.disabled)
      )
        selector = 'h2';
    }
    if (selector)
      root.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }, [overview, inspecting, g.dancer]);
  function commit() {
    setFrozen(false);
    setNotice(false);
  }
  function spin() {
    commit();
    update((v) => drive(v, Math.PI / 2));
  }
  function stop() {
    commit();
    update((v) => ({ ...v, omega: 0 }));
  }
  function change(by: number) {
    commit();
    update((v) => adjust(v, v.fraction + by));
  }
  function keep() {
    if (!good || overview) {
      setNotice(true);
      return;
    }
    if (inspecting) {
      setNotice(false);
      return;
    }
    const next = [
      ...saved,
      { ...g, sample: g.sample ? { ...g.sample } : null },
    ];
    setSaved(next);
    last.current = next[0]?.dancer ?? g.dancer;
    if (next.length === 1) {
      setPage(g.dancer === 'fox' ? 'moth' : 'fox');
      setNotice(false);
      setFrozen(false);
    }
  }
  function restore() {
    const item = saved.find((v) => v.dancer === g.dancer);
    if (item) {
      setZoom({ ...item });
      setFrozen(true);
      setNotice(false);
    }
  }
  function activate(id: Action) {
    switch (id) {
      case 'spin':
        spin();
        break;
      case 'brake':
        stop();
        break;
      case 'step':
        setFrozen(true);
        update((v) => elapsed(v, 0.2));
        break;
      case 'more':
        change(0.05);
        break;
      case 'less':
        change(-0.05);
        break;
      case 'pair':
        commit();
        update((v) => ({
          ...adjust(v, v.fraction),
          pair: v.pair === 0 ? 1 : 0,
        }));
        break;
      case 'keep':
        keep();
        break;
      case 'restore':
        restore();
        break;
      case 'both':
        last.current = g.dancer;
        setZoom(null);
        setNotice(false);
        setFrozen(false);
        break;
      case 'replay':
        setJobs(makeJobs());
        setPage('fox');
        setZoom(null);
        setSaved([]);
        setFrozen(false);
        setNotice(false);
        break;
      case 'home':
        onHome();
        break;
    }
  }
  function control(id: Action, disabled = false) {
    return (
      <Button
        key={id}
        id={id}
        w={w}
        disabled={disabled}
        press={() => activate(id)}
      />
    );
  }
  const msg = overview
    ? w.fair
    : (notice || spinning) && !g.sample
      ? w.try
      : good
        ? inspecting
          ? w.saved
          : w.match
        : g.sample
          ? w.wrong
          : Math.abs(value - target(g.dancer)) <= 0.046
            ? w.try
            : w.ready;
  return (
    <section
      ref={section}
      onPointerDownCapture={() => {
        handledPointer.current = null;
      }}
      onPointerUpCapture={(event) => {
        const field = event.currentTarget.querySelector('svg[data-disc-field]');
        if (field?.hasPointerCapture(event.pointerId))
          handledPointer.current = event.pointerId;
      }}
      onClickCapture={(event) => {
        // A release can replace the whole wheel with a button before Chrome sends its click.
        if (event.detail && handledPointer.current !== null) {
          handledPointer.current = null;
          event.stopPropagation();
          event.preventDefault();
        }
      }}
      className="kaisa"
      data-disc-root=""
      data-phase={overview ? 'fair' : spinning ? 'spin' : 'edit'}
      data-project={g.dancer}
      data-fraction={g.fraction}
      data-pair={g.pair}
      data-shaft={g.shaft}
      data-handle={g.handle}
      data-omega={g.omega}
      data-mix={value}
      data-goal={target(g.dancer)}
      data-sample={g.sample ? (good ? 'match' : 'wrong') : 'none'}
      data-disc-loupe={zoom?.dancer}
      lang={locale}
    >
      <header>
        <h2 tabIndex={-1}>{w.title}</h2>
        <StoryButton data-disc-action="home" aria-label={w.home} press={onHome}>
          ⌂
        </StoryButton>
      </header>
      {overview ? (
        <>
          <div className="kaisa-fair">
            {saved.map((job, slot) => (
              <StoryButton
                key={job.dancer}
                data-disc-kept={job.dancer}
                data-fraction={job.fraction}
                data-pair={job.pair}
                data-shaft={job.shaft}
                data-handle={job.handle}
                data-omega={job.omega}
                data-sample-omega={job.sample?.omega}
                data-mix={reflectance(job.pair, job.fraction)}
                data-ink={mixPaint(job.dancer, job.pair, job.fraction)}
                aria-label={w[job.dancer]}
                press={() => {
                  last.current = job.dancer;
                  setZoom({ ...job });
                  setFrozen(true);
                  setNotice(false);
                }}
              >
                <Miniature g={job} slot={slot} />
                <b>{w[job.dancer]} ⤢</b>
              </StoryButton>
            ))}
          </div>
          {control('replay')}
        </>
      ) : (
        <>
          {!inspecting && (
            <div className="kaisa-projects">
              {dancers.map((d) => (
                <StoryButton
                  key={d}
                  data-disc-project={d}
                  aria-label={w[d]}
                  aria-pressed={page === d}
                  disabled={saved.some((v) => v.dancer === d)}
                  press={() => {
                    setPage(d);
                    setFrozen(false);
                    setNotice(false);
                  }}
                >
                  <svg
                    width="37"
                    height="34"
                    viewBox="0 0 50 43"
                    aria-hidden="true"
                  >
                    <Performer
                      dancer={d}
                      foot={{ x: 24, y: 44 }}
                      size={44}
                      color={d === 'fox' ? '#f7b466' : '#94c9cc'}
                      kind="button"
                    />
                  </svg>
                  <small>{w[d]}</small>
                </StoryButton>
              ))}
            </div>
          )}
          <Field
            key={g.dancer + (inspecting ? 'loupe' : 'work')}
            g={g}
            zoom={inspecting}
            write={(v) => update(() => v)}
            holding={setHeld}
            commit={commit}
            act={(k) => {
              if (k === 'seam') change(value < target(g.dancer) ? 0.05 : -0.05);
              else if (k === 'drive') spin();
              else if (k === 'brake') stop();
              else if (!inspecting) keep();
              else restore();
            }}
            hint={msg}
            first={!good}
          />
          <div className="kaisa-tools">
            {control('less')}
            {control('more')}
            {control('pair')}
            {control('spin')}
            {control('brake')}
            {control('step', !spinning)}
            {inspecting ? control('restore') : control('keep')}
            {inspecting && control('both')}
          </div>
        </>
      )}
      <p role="status">{msg}</p>
    </section>
  );
}
