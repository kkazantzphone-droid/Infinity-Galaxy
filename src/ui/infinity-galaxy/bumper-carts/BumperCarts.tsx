import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { bumperCopy } from './copy';
import {
  clampPull,
  initialSetup,
  parked,
  release,
  type Fair,
  type Run,
  type Setup,
} from './roll';
import { Track } from './Track';
import gold from './gold.webp';
import blue from './blue.webp';
import basket from './basket.webp';
import orchard from './orchard.webp';
import tent from './tent.webp';
import './carts.css';
const paths = {
  home: 'M2 9l8-5 11 5 9-5v21l-9 5-11-5-8 5Zm8-5v20m11-15v20',
  spring: 'M2 16h4l3-9 4 18 4-18 4 18 4-18 2 9h3',
  loop: 'M3 16q0-9 7-6l9 5q6 4 2 8-3 3-10-2l-5-3q-3-2-1-5m10 3 6-5q8-5 9 2 1 4-3 7l-4 2',
  pull: 'M28 16H5m9-9-9 9 9 9',
  ease: 'M4 16h23m-9-9 9 9-9 9',
  launch: 'M9 5l17 11-17 11Z',
  keep: 'M4 27V5h20l-5 6 5 6H5',
  again: 'M5 18a11 11 0 1 1 5 8M4 8l1 10 9-3',
  rewind: 'M25 7 11 16l14 9ZM7 7v18',
  impact: 'M2 18h6l4-7 3 12 4-16 4 11h7',
  after: 'M6 7l14 9-14 9Zm18 0v18',
  zoom: 'M19 13a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-1 6 9 9',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={paths[name]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
function motion() {
  return (
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !document.querySelector('.infinity-galaxy[data-motion="off"]')
  );
}
export function BumperCarts({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = bumperCopy(locale),
    root = useRef<HTMLElement>(null),
    drag = useRef<{
      id: number;
      x: number;
      scale: number;
      pull: number;
    } | null>(null);
  const [setup, fit] = useState<Setup>(initialSetup),
    [trial, tryRun] = useState<Run | null>(null),
    [kept, store] = useState<Run[]>([]),
    [index, pick] = useState<Fair>(0),
    [fraction, seek] = useState(0),
    [moving, animate] = useState(false),
    [close, zoom] = useState(false),
    [needsHelp, help] = useState(false);
  const done = kept.length === 2,
    fair: Fair = done ? index : kept.length === 1 ? 1 : 0,
    run = done ? (kept[index] ?? null) : trial;
  const rig = run ?? setup,
    success = !!run && parked(run, fair);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-bumper-picture]' : '[data-bumper-action="launch"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, kept.length]);
  useEffect(() => {
    if (!moving || !run) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const time = motion()
        ? Math.max(0, Math.min(1, (now - start) / 1350))
        : 1;
      seek(time);
      if (time === 1) animate(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving, run]);
  function edit(next: Setup) {
    animate(false);
    tryRun(null);
    seek(0);
    fit(next);
    help(false);
    zoom(false);
  }
  function launch(current: Setup) {
    if (done) return;
    const next = release(current);
    edit(current);
    if (!next) {
      help(true);
      return;
    }
    tryRun(next);
    const movingNow = motion();
    seek(movingNow ? 0 : 1);
    animate(movingNow);
  }
  function frame(f: number) {
    animate(false);
    seek(f);
  }
  function replay() {
    const canMove = motion();
    animate(canMove);
    seek(0);
  }
  function save() {
    if (done) return;
    if (!trial || !parked(trial, fair)) {
      help(true);
      if (trial) frame(1);
      return;
    }
    store([...kept, trial]);
    animate(false);
    help(false);
    zoom(false);
    if (fair === 0) {
      tryRun(null);
      fit(initialSetup());
      seek(0);
    } else {
      pick(1);
      seek(1);
    }
  }
  function reset() {
    animate(false);
    store([]);
    tryRun(null);
    fit(initialSetup());
    seek(0);
    pick(0);
    zoom(false);
    help(false);
  }
  function pressSpring(e: PointerEvent<SVGGElement>) {
    if (!e.isPrimary || e.button !== 0 || drag.current || trial || done) return;
    const transform = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!transform) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      scale: transform.inverse().a / 3.2,
      pull: setup.pull,
    };
  }
  const drawn = (clientX: number, gesture: NonNullable<typeof drag.current>) =>
    clampPull(gesture.pull + (gesture.x - clientX) * gesture.scale);
  function cancel(id: number) {
    const g = drag.current;
    if (g?.id !== id) return;
    drag.current = null;
    fit({ ...setup, pull: g.pull });
  }
  const touch = {
    onPointerDown: pressSpring,
    onPointerMove: (e: PointerEvent<SVGGElement>) => {
      const g = drag.current;
      if (g?.id === e.pointerId) fit({ ...setup, pull: drawn(e.clientX, g) });
    },
    onPointerUp: (e: PointerEvent<SVGGElement>) => {
      const g = drag.current;
      if (g?.id === e.pointerId) {
        const pull = drawn(e.clientX, g);
        drag.current = null;
        launch({ ...setup, pull });
      }
    },
    onPointerCancel: (e: PointerEvent<SVGGElement>) => cancel(e.pointerId),
    onLostPointerCapture: (e: PointerEvent<SVGGElement>) => cancel(e.pointerId),
  };
  const runButton = (
    name: string,
    text: string,
    icon: keyof typeof paths,
    fn: () => void,
    cue = false,
    label = false,
  ) => (
    <StoryButton
      data-bumper-action={name}
      data-bumper-cue={cue}
      aria-label={text}
      title={text}
      press={fn}
    >
      <Icon name={icon} />
      {label && <span>{text}</span>}
    </StoryButton>
  );
  const notice = done
    ? c.final
    : run
      ? moving
        ? fair
          ? c.picnic
          : c.parade
        : success
          ? c.ready
          : run.gear !== (fair ? 'loop' : 'spring')
            ? fair
              ? c.loopHint
              : c.springHint
            : c.short
      : needsHelp
        ? fair
          ? c.picnic
          : c.parade
        : c.first;
  return (
    <section
      className="bumper-story"
      lang={locale}
      ref={root}
      data-bumper-story=""
      data-bumper-fair={fair}
      data-bumper-final={done}
      data-bumper-pull={rig.pull}
      data-bumper-gear={rig.gear}
      data-bumper-good={success}
      data-bumper-time={fraction}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {runButton('home', c.home, 'home', onHome)}
      </header>
      <div className="bumper-scene" role="group" aria-label={c.scene}>
        <Track
          fair={fair}
          setup={rig}
          run={run}
          fraction={fraction}
          close={close}
          {...(!run ? { drag: touch } : {})}
        />
      </div>
      {!done && (
        <div className="bumper-tools">
          {(['spring', 'loop'] as const).map((g) => (
            <StoryButton
              key={g}
              aria-label={c[g]}
              title={c[g]}
              aria-pressed={rig.gear === g}
              data-bumper-gear-choice={g}
              data-bumper-cue={needsHelp && g === (fair ? 'loop' : 'spring')}
              press={() => edit({ ...setup, gear: g })}
            >
              <Icon name={g} />
            </StoryButton>
          ))}
          {(['back', 'front'] as const).map((k) => {
            const loaded = k === 'front' ? rig.frontLoaded : rig.backLoaded;
            return (
              <StoryButton
                key={k}
                className="bumper-cargo"
                aria-label={c[k]}
                title={c[k]}
                aria-pressed={loaded}
                data-bumper-cargo={k}
                press={() =>
                  edit({
                    ...setup,
                    [k === 'front' ? 'frontLoaded' : 'backLoaded']: !loaded,
                  })
                }
              >
                <img alt="" src={k === 'front' ? blue : gold} />
                <img className="bumper-basket" alt="" src={basket} />
              </StoryButton>
            );
          })}
        </div>
      )}
      {done && (
        <div className="bumper-tools">
          {([0, 1] as const).map((i) => (
            <StoryButton
              key={i}
              data-bumper-picture={i}
              aria-pressed={index === i}
              aria-label={i ? c.tent : c.fair}
              title={i ? c.tent : c.fair}
              press={() => {
                pick(i);
                frame(1);
                zoom(false);
              }}
            >
              <img src={i ? tent : orchard} alt="" />
            </StoryButton>
          ))}
          {runButton('zoom', c.scene, 'zoom', () => zoom(!close))}
          {runButton('again', c.again, 'again', reset)}
        </div>
      )}
      {!run ? (
        <div className="bumper-tools">
          {runButton(
            'pull',
            c.pull,
            'pull',
            () => edit({ ...setup, pull: clampPull(setup.pull + 1) }),
            needsHelp,
          )}
          {runButton('ease', c.ease, 'ease', () =>
            edit({ ...setup, pull: clampPull(setup.pull - 1) }),
          )}
          {runButton(
            'launch',
            c.launch,
            'launch',
            () => launch(setup),
            false,
            true,
          )}
          {runButton('keep', c.keep, 'keep', save)}
        </div>
      ) : (
        <div className="bumper-tools">
          {runButton('rewind', c.rewind, 'rewind', () => frame(0))}
          {runButton('impact', c.impact, 'impact', () =>
            frame(run.impact / run.stop),
          )}
          {runButton('after', c.after, 'after', () => frame(1))}
          {done ? (
            runButton('rerun', c.rerun, 'launch', replay)
          ) : (
            <>
              {runButton(
                'setup',
                c.setup,
                'again',
                () => edit(setup),
                !success,
              )}
              {runButton('keep', c.keep, 'keep', save, success)}
            </>
          )}
        </div>
      )}
      <div className="bumper-hint">
        {(done
          ? [c.final]
          : [
              c.first,
              c.parade,
              c.picnic,
              c.short,
              c.springHint,
              c.loopHint,
              c.ready,
            ]
        ).map((t) => (
          <p aria-hidden="true" key={t}>
            {t}
          </p>
        ))}
        <p role="status">{notice}</p>
      </div>
    </section>
  );
}
