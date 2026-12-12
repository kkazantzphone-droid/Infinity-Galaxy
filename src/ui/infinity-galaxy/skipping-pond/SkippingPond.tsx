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
import { skippingCopy } from './copy';
import { Cue, HandTarget, Pebble, PitchDial, Shell, Trail } from './Pond';
import {
  dial,
  drawn,
  initial,
  limit,
  nextStep,
  shells,
  skim,
  start,
  water,
  type Lane,
  type Run,
  type Settings,
} from './water';
import pond from './pond.webp';
import lanterns from './lanterns.webp';
import './skipping-pond.css';
type Grip = {
  id: number;
  kind: 'sweep' | 'pitch';
  x: number;
  y: number;
  before: Settings;
};
const lanes = ['scallop', 'spiral'] as const;
const icons = {
  scallop: '🐚',
  spiral: '🌀',
  slate: '🔹',
  amber: '🔶',
  flatter: '▱',
  steeper: '◩',
  shorter: '↤',
  longer: '⟶',
  launch: '⤴',
  step: '▷',
  retry: '↶',
  keep: '✓',
  evening: '🏮',
  watch: '♪',
  replay: '↻',
  home: '🗺',
};
function Button({
  id,
  label,
  icon,
  press,
  selected,
  disabled = false,
  bright = false,
}: {
  id: string;
  label: string;
  icon: string;
  press: () => void;
  selected?: boolean | undefined;
  disabled?: boolean;
  bright?: boolean;
}) {
  return (
    <StoryButton
      data-skip-action={id}
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      className={bright ? 'skip-bright' : ''}
      press={press}
    >
      {id === 'scallop' || id === 'spiral' || id.startsWith('watch-') ? (
        <svg
          className="skipping-token"
          viewBox="-25 -48 50 54"
          aria-hidden="true"
        >
          <Shell
            icon
            x={0}
            y={0}
            kind={id.endsWith('spiral') ? 'spiral' : 'scallop'}
          />
        </svg>
      ) : id === 'slate' || id === 'amber' ? (
        <svg
          className="skipping-token"
          viewBox="-25 -21 50 42"
          aria-hidden="true"
        >
          <Pebble icon skin={id} x={0} y={0} angle={12} />
        </svg>
      ) : (
        <b aria-hidden="true">{icon}</b>
      )}
      <span>{label}</span>
    </StoryButton>
  );
}
export function SkippingPond({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = skippingCopy(locale),
    motion = useStoryMotion();
  const [settings, setSettings] = useState<Settings>(() => initial()),
    [drag, setDrag] = useState<number | null>(null),
    [cue, setCue] = useState(true);
  const [run, setRun] = useState<Run | null>(null),
    [t, setT] = useState(0),
    [saved, setSaved] = useState<Run[]>([]),
    [evening, setEvening] = useState(false);
  const [watch, setWatch] = useState<{ lane: Lane; t: number } | null>(null);
  const hand = useRef<Grip | null>(null),
    field = useRef<SVGSVGElement>(null),
    section = useRef<HTMLElement>(null),
    title = useRef<HTMLHeadingElement>(null),
    lastPhase = useRef('');
  const phase = evening
    ? 'lanterns'
    : saved.length === 2
      ? 'ready'
      : !run
        ? 'aim'
        : t < run.duration
          ? 'flight'
          : run.ring === null
            ? 'miss'
            : 'hit';
  const phaseFocus =
    phase === 'aim'
      ? 'launch'
      : phase === 'flight'
        ? 'step'
        : phase === 'miss'
          ? 'retry'
          : phase === 'hit'
            ? 'keep'
            : phase === 'ready'
              ? 'evening'
              : 'watch-' + (saved[0]?.settings.lane ?? 'scallop');
  useLayoutEffect(() => {
    if (lastPhase.current === phase) return;
    const first = !lastPhase.current;
    lastPhase.current = phase;
    if (first) {
      title.current?.focus({ preventScroll: true });
    } else
      section.current
        ?.querySelector<HTMLButtonElement>(
          '[data-skip-action="' + phaseFocus + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [phase, phaseFocus]);
  const watchLane = watch?.lane;
  useEffect(() => {
    if (!motion || (!watchLane && phase !== 'flight')) return;
    let previous = 0,
      frame = 0;
    const active = watchLane
      ? saved.find((s) => s.settings.lane === watchLane)
      : run;
    if (!active) return;
    const advance = (now: number) => {
      const dt = previous ? Math.min(0.08, (now - previous) / 1000) : 0;
      previous = now;
      if (watchLane)
        setWatch((old) =>
          old && old.lane === watchLane
            ? old.t + dt >= active.duration
              ? null
              : { ...old, t: old.t + dt }
            : old,
        );
      else setT((old) => Math.min(active.duration, old + dt));
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [motion, phase, run, saved, watchLane]);
  function edit(next: Settings) {
    setSettings(next);
  }
  function change(partial: Partial<Settings>) {
    if (phase !== 'aim') return;
    setCue(false);
    edit({ ...settings, ...partial });
  }
  function launch(next = settings) {
    if (phase !== 'aim') return;
    setCue(false);
    setDrag(null);
    setT(0);
    setRun(skim(next));
  }
  function local(e: PointerEvent<SVGSVGElement>) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()?.inverse(),
    );
  }
  function onDown(e: PointerEvent<SVGSVGElement>) {
    const k = (e.target as Element).closest<HTMLElement>('[data-skip-grip]')
      ?.dataset.skipGrip;
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      phase !== 'aim' ||
      hand.current ||
      (k !== 'sweep' && k !== 'pitch')
    )
      return;
    e.preventDefault();
    const p = local(e);
    hand.current = {
      id: e.pointerId,
      kind: k,
      x: p.x,
      y: p.y,
      before: settings,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (k === 'sweep') setDrag(0);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = local(e);
    if (h.kind === 'sweep') {
      const dx = limit(p.x - h.x, 0, 108);
      setDrag(dx);
      return dx;
    }
    const angle = (x: number, y: number) =>
      (Math.atan2(dial.y - y, x - dial.x) * 180) / Math.PI;
    const diff = angle(p.x, p.y) - angle(h.x, h.y);
    edit({ ...h.before, pitch: limit(h.before.pitch + diff, 4, 52) });
    return undefined;
  }
  function release(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const dx = cancel ? undefined : move(e);
    hand.current = null;
    setDrag(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      edit(h.before);
      return;
    }
    if (h.kind === 'sweep' && dx !== undefined && dx > 3) {
      const next = { ...h.before, length: dx };
      edit(next);
      launch(next);
    }
    if (h.kind === 'pitch' && Math.abs(settings.pitch - h.before.pitch) > 0.1)
      setCue(false);
  }
  function retry() {
    setT(0);
    setRun(null);
  }
  function keep() {
    if (!run || phase !== 'hit') return;
    setSaved([...saved, run]);
    if (saved.length === 1) return;
    edit(initial(settings.lane === 'scallop' ? 'spiral' : 'scallop'));
    retry();
  }
  function replay() {
    setSaved([]);
    setRun(null);
    setWatch(null);
    setT(0);
    setCue(true);
    edit(initial());
    setEvening(false);
  }
  function encore(lane: Lane) {
    const s = saved.find((r) => r.settings.lane === lane);
    if (!s) return;
    if (!motion && watch?.lane === lane) {
      const next = nextStep(s, watch.t);
      setWatch(next >= s.duration ? null : { lane, t: next });
    } else setWatch({ lane, t: 0 });
  }
  const rock = drawn(drag ?? 0),
    message =
      phase === 'lanterns'
        ? c.end
        : phase === 'miss' && run && run.contacts.length < 2
          ? c.deep
          : phase === 'aim'
            ? c.aim
            : phase === 'ready'
              ? c.ready
              : phase === 'hit'
                ? c.hit
                : phase === 'flight'
                  ? c.flight
                  : c.miss;
  const aim = phase === 'aim';
  const control = (
    id: keyof typeof icons,
    press: () => void,
    disabled = false,
    selected?: boolean,
    bright = false,
  ) => (
    <Button
      key={id}
      id={id}
      icon={icons[id]}
      label={c[id]}
      press={press}
      disabled={disabled}
      selected={selected}
      bright={bright}
    />
  );
  return (
    <section
      className="skipping-pond"
      ref={section}
      data-skip-root=""
      data-phase={phase}
      data-pitch={settings.pitch}
      data-length={drag ?? settings.length}
      data-order={saved.map((s) => s.settings.lane).join(',')}
      data-time={t}
      data-cue={cue ? 'first' : ''}
    >
      <header>
        <h2 tabIndex={-1} ref={title}>
          {c.title}
        </h2>
        {control('home', onHome)}
      </header>
      <svg
        ref={field}
        data-skip-field=""
        viewBox="0 0 600 400"
        aria-label={c.water}
        onPointerDown={onDown}
        onPointerMove={move}
        onPointerUp={(e) => release(e)}
        onPointerCancel={(e) => release(e, true)}
        onLostPointerCapture={(e) => {
          if (hand.current?.id === e.pointerId) release(e, true);
        }}
      >
        <image
          href={evening ? lanterns : pond}
          width="600"
          height="400"
          data-skip-art=""
          pointerEvents="none"
        />
        {evening ? (
          saved.map((s, i) => {
            const y = i ? 284 : 157,
              l = s.settings.lane;
            return (
              <g
                key={l}
                transform={`translate(41 ${y}) scale(.87) translate(0 -265)`}
              >
                <Trail
                  run={s}
                  time={watch?.lane === l ? watch.t : s.duration}
                  id={l}
                />
                <foreignObject
                  x={shells[l].x - 44}
                  y={water - 65}
                  width="88"
                  height="87"
                >
                  <button
                    type="button"
                    className="skip-shell-hit"
                    aria-label={c.watch + ' · ' + c[l]}
                    onClick={() => encore(l)}
                  />
                </foreignObject>
              </g>
            );
          })
        ) : (
          <>
            {run ? (
              <Trail run={run} time={t} id="work" />
            ) : (
              <>
                <Shell
                  kind={settings.lane}
                  x={shells[settings.lane].x}
                  y={water}
                />
                <g opacity=".8">
                  <path
                    d="M125 220l108 12.96"
                    stroke="#193b42"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M125 220l108 12.96"
                    stroke="#e4dfac"
                    strokeWidth="2"
                    strokeDasharray="3 7"
                  />
                </g>
                {!cue && (
                  <g
                    data-skip-sweep-limit=""
                    transform={`translate(${drawn(settings.length).x} ${drawn(settings.length).y})`}
                    pointerEvents="none"
                  >
                    <path
                      d="M-1 -8L1 8"
                      stroke="#1b4858"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M-1 -8L1 8"
                      stroke="#ffdf91"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>
                )}
                <Pebble
                  skin={settings.skin}
                  x={rock.x}
                  y={rock.y}
                  angle={settings.pitch}
                />
                {cue && aim && <Cue />}
                {aim && <HandTarget kind="sweep" x={start.x} y={start.y} />}
              </>
            )}
            {aim && <PitchDial pitch={settings.pitch} />}
          </>
        )}
      </svg>
      <p className="skipping-message" role="status">
        {message}
      </p>
      {!evening && (
        <>
          <div className="skipping-picks">
            {lanes.map((l) =>
              control(
                l,
                () => change({ lane: l }),
                !aim || saved.some((r) => r.settings.lane === l),
                settings.lane === l,
              ),
            )}
            {(['slate', 'amber'] as const).map((s) =>
              control(s, () => change({ skin: s }), !aim, settings.skin === s),
            )}
          </div>
          <div className="skipping-tuning">
            {control(
              'flatter',
              () => change({ pitch: limit(settings.pitch - 6, 4, 52) }),
              !aim || settings.pitch <= 4,
            )}
            {control(
              'steeper',
              () => change({ pitch: limit(settings.pitch + 6, 4, 52) }),
              !aim || settings.pitch >= 52,
            )}
            {control(
              'shorter',
              () => change({ length: limit(settings.length - 12, 0, 108) }),
              !aim || settings.length <= 0,
            )}
            {control(
              'longer',
              () => change({ length: limit(settings.length + 12, 0, 108) }),
              !aim || settings.length >= 108,
            )}
          </div>
        </>
      )}
      <div className="skipping-main">
        {aim && control('launch', () => launch(), false, undefined, true)}
        {phase === 'flight' &&
          run &&
          control(
            'step',
            () => setT((old) => nextStep(run, old)),
            false,
            undefined,
            true,
          )}
        {(phase === 'hit' || phase === 'miss') && control('retry', retry)}
        {phase === 'hit' && control('keep', keep, false, undefined, true)}
        {phase === 'ready' &&
          control('evening', () => setEvening(true), false, undefined, true)}
        {evening && (
          <>
            {saved.map((s) => (
              <Button
                key={s.settings.lane}
                id={'watch-' + s.settings.lane}
                icon={icons[s.settings.lane]}
                label={c.watch + ' · ' + c[s.settings.lane]}
                press={() => encore(s.settings.lane)}
              />
            ))}
            {control('replay', replay)}
          </>
        )}
      </div>
    </section>
  );
}
