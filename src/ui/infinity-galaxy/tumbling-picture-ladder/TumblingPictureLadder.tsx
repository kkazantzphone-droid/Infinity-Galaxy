import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { Field } from './Field';
import { Print, Toy } from './Toy';
import {
  advance,
  begin,
  count,
  make,
  picture,
  reverse,
  type Setup,
  type Project,
} from './hinges';
import { ladderCopy } from './copy';
import show from './show.webp';
import './ladder.css';
type Words = ReturnType<typeof ladderCopy>;
type Action =
  | 'tip'
  | 'step'
  | 'reverse'
  | 'release'
  | 'keep'
  | 'short'
  | 'deep'
  | 'ink'
  | 'now'
  | 'restore'
  | 'both'
  | 'replay'
  | 'home';
const projects: Project[] = ['garden', 'harbour'];
const initial = () => ({ garden: make('garden'), harbour: make('harbour') });
function Icon({ name }: { name: Action }) {
  const symbols: Record<Action, string> = {
    tip: '⤵',
    step: '▸',
    reverse: '⇄',
    release: '↝',
    keep: '✓',
    short: '◒',
    deep: '◕',
    ink: '▥',
    now: '✋',
    restore: '⟲',
    both: '▣',
    replay: '↻',
    home: '⌂',
  };
  return <span aria-hidden="true">{symbols[name]}</span>;
}
function Control({
  id,
  press,
  words,
  disabled,
  selected,
}: {
  id: Action;
  press: () => void;
  words: Words;
  disabled?: boolean | undefined;
  selected?: boolean | undefined;
}) {
  return (
    <StoryButton
      data-ladder-action={id}
      disabled={disabled}
      aria-pressed={selected}
      press={press}
      aria-label={words[id]}
    >
      <Icon name={id} />
      <small>{words[id]}</small>
    </StoryButton>
  );
}
function Mini({ name }: { name: 'rabbit' | 'flower' | 'whale' | 'boat' }) {
  return (
    <svg viewBox="0 0 42 39" width="42" height="39" aria-hidden="true">
      <Print x={3} y={2} width={36} height={35} name={name} />
    </svg>
  );
}
function SceneButton({
  children,
  selected,
  press,
  project,
  name,
  disabled,
}: {
  children: ReactNode;
  selected: boolean;
  press: () => void;
  project: Project;
  name: string;
  disabled: boolean;
}) {
  return (
    <StoryButton
      data-ladder-project={project}
      aria-pressed={selected}
      aria-label={name}
      disabled={disabled}
      press={press}
    >
      {children}
      <small>{name}</small>
    </StoryButton>
  );
}
export function TumblingPictureLadder({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const words = ladderCopy(locale),
    motion = useStoryMotion(),
    [jobs, setJobs] = useState(initial),
    [page, setPage] = useState<Project>('garden'),
    [saved, setSaved] = useState<Setup[]>([]),
    [zoom, setZoom] = useState<Setup | null>(null),
    [weak, setWeak] = useState(false);
  const root = useRef<HTMLElement>(null),
    last = useRef<Project>('garden'),
    fair = saved.length === 2,
    job = zoom ?? jobs[page],
    inspecting = zoom !== null,
    overview = fair && !inspecting;
  const update = useCallback(
    (fn: (current: Setup) => Setup) => {
      if (inspecting) setZoom((v) => (v ? fn(v) : v));
      else setJobs((v) => ({ ...v, [page]: fn(v[page]) }));
    },
    [page, inspecting],
  );
  useEffect(() => {
    if (!motion || job.phase !== 'running' || overview) return;
    let frame = 0,
      previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, now - previous);
      previous = Math.max(now, previous);
      update((v) => advance(v, dt / 880));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [motion, job.phase, overview, job.project, update]);
  useLayoutEffect(() => {
    const active = root.current?.ownerDocument.activeElement,
      scope = root.current;
    if (!scope) return;
    let key = '';
    if (overview) key = '[data-ladder-kept="' + last.current + '"]';
    else if (inspecting && job.phase === 'caught')
      key = '[data-ladder-action=release]';
    else if (job.phase === 'caught') key = '[data-ladder-action=keep]';
    else if (job.phase === 'end') key = '[data-ladder-action=reverse]';
    else if (job.phase === 'running' && !motion)
      key = '[data-ladder-action=step]';
    else if (
      !active ||
      !scope.contains(active) ||
      (active instanceof HTMLButtonElement && active.disabled)
    )
      key = 'h2';
    if (key)
      scope.querySelector<HTMLElement>(key)?.focus({ preventScroll: true });
  }, [job.phase, job.project, overview, inspecting, motion]);
  function configure(changes: Partial<Pick<Setup, 'stop' | 'angle' | 'ink'>>) {
    setWeak(false);
    update((g) => {
      const next = { ...g, ...changes };
      return g.phase === 'running' && ('stop' in changes || 'angle' in changes)
        ? begin(next)
        : next;
    });
  }
  function select(i: number) {
    configure({ stop: i });
  }
  function play() {
    setWeak(false);
    update((g) => begin(g));
  }
  function keep() {
    if (job.phase !== 'caught' || fair) return;
    const stop = Math.min(3, Math.floor(job.progress)),
      next = [...saved, { ...job, stop, angle: job.progress - stop }];
    setSaved(next);
    last.current = next[0]?.project ?? job.project;
    if (next.length === 1) {
      setPage(job.project === 'garden' ? 'harbour' : 'garden');
      setWeak(false);
    }
  }
  function restore() {
    const source = saved.find((item) => item.project === job.project);
    if (source) setZoom({ ...source });
    setWeak(false);
  }
  function leave() {
    last.current = job.project;
    setZoom(null);
    setWeak(false);
  }
  function reset() {
    setJobs(initial());
    setSaved([]);
    setPage('garden');
    setZoom(null);
    setWeak(false);
  }
  const text = overview
    ? words.fair
    : weak
      ? words.weak
      : job.phase === 'running' && !motion
        ? words.manual
        : words[job.phase];
  return (
    <section
      ref={root}
      className="rikke"
      data-ladder-root=""
      data-project={job.project}
      data-phase={overview ? 'fair' : job.phase}
      data-progress={job.progress}
      data-direction={job.direction}
      data-catch={job.stop}
      data-angle={job.angle}
      data-ink={job.ink}
      data-goal={job.goal}
      data-ladder-loupe={zoom?.project}
      lang={locale}
    >
      <header>
        <h2 tabIndex={-1}>{words.title}</h2>
        <StoryButton
          data-ladder-action="home"
          aria-label={words.home}
          press={onHome}
        >
          ⌂
        </StoryButton>
      </header>
      {overview ? (
        <>
          <div
            className="rikke-fair"
            style={{ backgroundImage: 'url(' + show + ')' }}
          >
            {saved.map((s) => (
              <StoryButton
                key={s.project}
                data-ladder-kept={s.project}
                data-progress={s.progress}
                data-direction={s.direction}
                data-catch={s.stop}
                data-angle={s.angle}
                data-ink={s.ink}
                aria-label={words[s.project]}
                press={() => {
                  last.current = s.project;
                  setZoom({ ...s });
                  setWeak(false);
                }}
              >
                <svg viewBox="172 26 290 329" aria-hidden="true">
                  <Toy g={s} />
                </svg>
                <b>{words[s.project]} ⤢</b>
              </StoryButton>
            ))}
          </div>
          <Control id="replay" words={words} press={reset} />
        </>
      ) : (
        <>
          {!inspecting && (
            <div className="rikke-projects">
              {projects.map((pr) => (
                <SceneButton
                  key={pr}
                  project={pr}
                  selected={pr === page}
                  name={words[pr]}
                  disabled={saved.some((v) => v.project === pr)}
                  press={() => {
                    setPage(pr);
                    setWeak(false);
                  }}
                >
                  <Mini name={pr === 'garden' ? 'rabbit' : 'boat'} />
                </SceneButton>
              ))}
            </div>
          )}
          <Field
            key={job.project + (inspecting ? 'zoom' : 'play')}
            g={job}
            zoom={inspecting}
            update={(v) => update(() => v)}
            select={select}
            hint={text}
            weak={setWeak}
          />
          <div className="rikke-catches">
            {Array.from({ length: count }, (_, i) => {
              const pic = picture(job.project, i, job.angle > 0.5);
              return (
                <StoryButton
                  key={i}
                  data-ladder-select={i}
                  aria-pressed={job.stop === i}
                  aria-label={
                    words.catch + ' · ' + words[pic] + ' · ' + words.position[i]
                  }
                  press={() => select(i)}
                >
                  <svg viewBox="0 0 58 34" aria-hidden="true">
                    <Print name={pic} x={7} y={2} width={31} height={30} />
                    {[0, 1, 2, 3].map((n) => (
                      <rect
                        key={n}
                        x="44"
                        y={3 + n * 7}
                        width="7"
                        height="5"
                        rx="1"
                        fill={i === n ? '#ffeaa0' : '#718381'}
                      />
                    ))}
                  </svg>
                </StoryButton>
              );
            })}
          </div>
          <div className="rikke-tools">
            <Control
              id="reverse"
              words={words}
              press={() => {
                setWeak(false);
                update(reverse);
              }}
            />
            {job.phase === 'caught' ? (
              <Control id="release" words={words} press={play} />
            ) : (
              <Control
                id="tip"
                words={words}
                press={play}
                disabled={job.phase !== 'ready'}
              />
            )}
            <Control
              id="step"
              words={words}
              disabled={job.phase !== 'running'}
              press={() => update((g) => advance(g, 0.25))}
            />
            {job.phase === 'running' ? (
              <Control
                id="now"
                words={words}
                disabled={job.progress < 0.11 || job.progress > 3.89}
                press={() => update((g) => ({ ...g, phase: 'caught' }))}
              />
            ) : !inspecting ? (
              <Control
                id="keep"
                words={words}
                disabled={job.phase !== 'caught'}
                press={keep}
              />
            ) : (
              <Control id="restore" words={words} press={restore} />
            )}
            <Control
              id="short"
              words={words}
              selected={job.angle === 0.35}
              press={() => configure({ angle: 0.35 })}
            />
            <Control
              id="deep"
              words={words}
              selected={job.angle === 0.67}
              press={() => configure({ angle: 0.67 })}
            />
            <Control
              id="ink"
              words={words}
              press={() =>
                configure({ ink: job.ink === 'coral' ? 'blue' : 'coral' })
              }
            />
            {inspecting && <Control id="both" words={words} press={leave} />}
          </div>
        </>
      )}
      <p role="status">{text}</p>
    </section>
  );
}
