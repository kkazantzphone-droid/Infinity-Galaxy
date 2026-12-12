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
import { cometCopy } from './copy';
import { Badge, BoardFilm, Guide, Moon, TokenArt } from './Theatre';
import {
  ends,
  fly,
  initialMoon,
  line,
  mount,
  moveMoon,
  stars,
  start,
  step,
  type Flight,
  type Point,
  type Star,
} from './gravity';
import table from './table.webp';
import sky from './sky.webp';
import './comet-ribbons.css';
const icon = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
  launch: '☄',
  step: '▷',
  rewind: '↶',
  keep: '✓',
  show: '✦',
  home: '🗺',
  replay: '↻',
};
type Action = keyof typeof icon | 'watch-gold' | 'watch-ice';
function Button({
  id,
  label,
  press,
  disabled = false,
  bright = false,
}: {
  id: Action;
  label: string;
  press: () => void;
  disabled?: boolean;
  bright?: boolean;
}) {
  return (
    <StoryButton
      data-comet-action={id}
      aria-label={label}
      disabled={disabled}
      className={bright ? 'comet-bright' : ''}
      press={press}
    >
      {id === 'watch-gold' || id === 'watch-ice' || id === 'launch' ? (
        <svg aria-hidden="true" viewBox="-25 -25 50 54">
          <TokenArt
            kind={
              id === 'launch' ? 'comet' : id === 'watch-gold' ? 'gold' : 'ice'
            }
            x={id === 'launch' ? 12 : 0}
            y={0}
            size={60}
          />
        </svg>
      ) : (
        <b aria-hidden="true">{icon[id]}</b>
      )}
      <span>{label}</span>
    </StoryButton>
  );
}
export function CometRibbons({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = cometCopy(locale),
    motion = useStoryMotion(),
    [moon, setMoon] = useState<Point>(initialMoon),
    [cue, setCue] = useState(true),
    [run, setRun] = useState<Flight | null>(null),
    [frame, seek] = useState(0),
    [manual, pause] = useState(false),
    [lastTrail, compare] = useState(''),
    [kept, store] = useState<Flight[]>([]),
    [finished, open] = useState(false),
    [watch, encore] = useState<{ star: Star; frame: number } | null>(null);
  const hand = useRef<{ id: number; start: Point; p: Point } | null>(null),
    section = useRef<HTMLElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    last = useRef('');
  const known = kept.some((s) => s.hit === run?.hit),
    end = run ? run.frames.length - 1 : 0;
  const phase = finished
    ? 'show'
    : kept.length === 2
      ? 'ready'
      : !run
        ? 'aim'
        : frame < end
          ? 'flight'
          : run.hit && !known
            ? 'hit'
            : 'miss';
  const focus =
    phase === 'aim'
      ? 'launch'
      : phase === 'flight'
        ? 'step'
        : phase === 'hit'
          ? 'keep'
          : phase === 'miss'
            ? 'rewind'
            : phase === 'ready'
              ? 'show'
              : 'watch-' + kept[0]?.hit;
  useLayoutEffect(() => {
    if (last.current === phase) return;
    const first = !last.current;
    last.current = phase;
    if (first) {
      heading.current?.focus({ preventScroll: true });
    } else if (!document.activeElement?.matches('[data-comet-scrub]:enabled'))
      section.current
        ?.querySelector<HTMLButtonElement>(
          '[data-comet-action="' + focus + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [phase, focus]);
  const watching = watch?.star;
  useEffect(() => {
    if (!motion || (!watching && (phase !== 'flight' || manual))) return;
    const film = watching ? kept.find((v) => v.hit === watching) : run;
    if (!film) return;
    let lastTime = 0,
      id = 0,
      fraction = 0;
    const tick = (now: number) => {
      const span = lastTime ? Math.min(0.08, (now - lastTime) / 1000) : 0;
      lastTime = now;
      fraction += span * 88;
      const n = Math.floor(fraction);
      fraction -= n;
      if (n) {
        if (watching)
          encore((s) =>
            s && s.star === watching
              ? s.frame + n >= film.frames.length - 1
                ? null
                : { ...s, frame: s.frame + n }
              : s,
          );
        else seek((f) => Math.min(film.frames.length - 1, f + n));
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [motion, manual, phase, watching, run, kept]);
  function nudge(dx: number, dy: number) {
    if (phase !== 'aim') return;
    setCue(false);
    setMoon((p) => moveMoon({ x: p.x + dx, y: p.y + dy }));
  }
  function local(e: PointerEvent<SVGSVGElement>): Point {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()?.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      phase !== 'aim' ||
      !e.isPrimary ||
      e.button !== 0 ||
      hand.current ||
      !(e.target as Element).closest('[data-comet-grip]')
    )
      return;
    e.preventDefault();
    hand.current = { id: e.pointerId, start: moon, p: local(e) };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = local(e);
    setMoon(
      moveMoon({ x: h.start.x + p.x - h.p.x, y: h.start.y + p.y - h.p.y }),
    );
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    if (cancel) setMoon(h.start);
    else {
      move(e);
      const p = local(e);
      if (Math.hypot(p.x - h.p.x, p.y - h.p.y) > 2) setCue(false);
    }
    hand.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function launch() {
    if (phase !== 'aim') return;
    setCue(false);
    seek(0);
    pause(false);
    setRun(fly(moon));
  }
  function rewind() {
    if (!run) return;
    compare(line(run, frame));
    setRun(null);
    seek(0);
    pause(false);
  }
  function keep() {
    if (!run || !run.hit || phase !== 'hit') return;
    store([...kept, run]);
    if (!kept.length) rewind();
  }
  function replay() {
    setMoon(initialMoon);
    setRun(null);
    seek(0);
    pause(false);
    compare('');
    store([]);
    open(false);
    encore(null);
    setCue(true);
  }
  function repeat(star: Star) {
    const film = kept.find((s) => s.hit === star);
    if (!film) return;
    if (!motion && watch?.star === star) {
      const f = step(film, watch.frame);
      encore(f >= film.frames.length - 1 ? null : { star, frame: f });
    } else encore({ star, frame: 0 });
  }
  const result = run?.hit
    ? known
      ? 'known'
      : 'star'
    : run?.end === 'moon'
      ? 'moon'
      : 'past';
  const message =
    phase === 'show'
      ? c.finish
      : phase === 'ready'
        ? c.ready
        : phase === 'aim'
          ? c.aim
          : phase === 'flight'
            ? c.flight
            : phase === 'hit'
              ? c.hit
              : result === 'known'
                ? c.known
                : result === 'moon'
                  ? c.moon
                  : c.miss;
  const aiming = phase === 'aim',
    editing = !!run && phase !== 'ready' && !finished,
    lit = kept.flatMap((s) => (s.hit ? [s.hit] : []));
  return (
    <section
      className="comet-ribbons"
      ref={section}
      data-comet-root=""
      data-phase={phase}
      data-frame={frame}
      data-moon-x={moon.x}
      data-moon-y={moon.y}
      data-result={run ? result : ''}
      data-order={lit.join(',')}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2 ref={heading} tabIndex={-1}>
          {c.title}
        </h2>
        <Button id="home" label={c.home} press={onHome} />
      </header>
      <svg
        data-comet-field=""
        viewBox="0 0 600 400"
        aria-label={c.scene}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => {
          if (hand.current?.id === e.pointerId) up(e, true);
        }}
      >
        <image
          data-comet-art=""
          href={finished ? sky : table}
          width="600"
          height="400"
          pointerEvents="none"
        />
        {finished ? (
          kept.map((film, i) => {
            const star = film.hit;
            if (!star) return null;
            const m = mount(film, i),
              p = stars[star];
            return (
              <g
                key={star}
                data-comet-mount={star}
                transform={`translate(${m.x} ${m.y}) scale(${m.scale})`}
              >
                <BoardFilm
                  run={film}
                  frame={
                    watch?.star === star ? watch.frame : film.frames.length - 1
                  }
                  id={star}
                />
                <foreignObject
                  x={p.x - 47 / m.scale}
                  y={p.y - 47 / m.scale}
                  width={94 / m.scale}
                  height={94 / m.scale}
                >
                  <StoryButton
                    className="comet-scene-button"
                    aria-label={c[star]}
                    press={() => repeat(star)}
                  />
                </foreignObject>
              </g>
            );
          })
        ) : run ? (
          <BoardFilm run={run} frame={frame} id="work" kept={lit} />
        ) : (
          <>
            {lastTrail && (
              <path
                data-comet-ghost=""
                d={lastTrail}
                fill="none"
                stroke="#c8c0ce"
                opacity=".58"
                strokeWidth="2"
                strokeDasharray="3 7"
              />
            )}
            {ends.map((s) => (
              <Badge key={s} id={s} lit={lit.includes(s)} />
            ))}
            <g
              data-comet-launcher=""
              transform={`translate(${start.x} ${start.y})`}
            >
              <path
                d="M-34 7q16 12 38 3"
                fill="none"
                stroke="#aa8a54"
                strokeWidth="4"
              />
              <TokenArt kind="comet" x={0} y={0} size={62} />
              <foreignObject x="-47" y="-47" width="94" height="94">
                <StoryButton
                  className="comet-scene-button"
                  aria-label={c.launch}
                  press={launch}
                />
              </foreignObject>
            </g>
            <Moon p={moon} grab />
            {cue && <Guide p={moon} />}
          </>
        )}
      </svg>
      <p className="comet-note" role="status">
        {message}
      </p>
      {!finished && (
        <>
          <div className="comet-compass">
            {(['left', 'up', 'down', 'right'] as const).map((dir, i) => (
              <Button
                key={dir}
                id={dir}
                label={c[dir]}
                disabled={!aiming}
                press={() =>
                  nudge([-24, 0, 0, 24][i] ?? 0, [0, -20, 20, 0][i] ?? 0)
                }
              />
            ))}
          </div>
          <div className="comet-player">
            <label>
              <span aria-hidden="true">◁</span>
              <input
                data-comet-scrub=""
                type="range"
                min="0"
                max={end || 1}
                step="1"
                value={frame}
                aria-label={c.scrub}
                disabled={!editing}
                onChange={(e) => {
                  pause(true);
                  seek(Number(e.target.value));
                }}
              />
              <span aria-hidden="true">▷</span>
            </label>
          </div>
          <div className="comet-main">
            {aiming && (
              <Button id="launch" label={c.launch} press={launch} bright />
            )}
            {editing && <Button id="rewind" label={c.rewind} press={rewind} />}
            {phase === 'flight' && run && (
              <Button
                id="step"
                label={c.step}
                bright
                press={() => {
                  pause(true);
                  seek((f) => step(run, f));
                }}
              />
            )}
            {phase === 'hit' && (
              <Button id="keep" label={c.keep} press={keep} bright />
            )}
            {phase === 'ready' && (
              <Button
                id="show"
                label={c.show}
                press={() => open(true)}
                bright
              />
            )}
          </div>
        </>
      )}
      {finished && (
        <>
          <div className="comet-main">
            {lit.map((s) => (
              <Button
                key={s}
                id={s === 'gold' ? 'watch-gold' : 'watch-ice'}
                label={c[s]}
                press={() => repeat(s)}
              />
            ))}
          </div>
          <div className="comet-main">
            <Button id="replay" label={c.replay} press={replay} />
          </div>
        </>
      )}
    </section>
  );
}
