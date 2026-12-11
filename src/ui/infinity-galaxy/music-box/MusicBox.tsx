import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import {
  at,
  bit,
  crossings,
  degrees,
  fits,
  music,
  opening,
  socket,
  tones,
  tracks,
  wrapTurn,
  type Action,
  type Dancer,
  type State,
  type Track,
} from './cylinder';
import {
  Crank,
  Cue,
  DancerFigure,
  Drum,
  Figure,
  Motif,
  Peg,
} from './Mechanism';
import { musicBoxCopy } from './copy';
import workshop from './workshop.webp';
import theatre from './stage.webp';
import './music-box.css';
type Point = { x: number; y: number };
const glyph = {
  home: 'M3 8l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 3v21M21 8v21',
  forward: 'M6 22a11 11 0 1 1 19 0m-6-4 6 6 4-8',
  back: 'M26 22a11 11 0 1 0-19 0m-4-4 4 6 6-7',
  keep: 'M4 13v13h24V13M7 12l18 1M9 10l5 4L24 4',
  show: 'M3 27V5h26v22M4 7q9 7 0 16m24-16q-9 7 0 16M10 28h12',
  play: 'm9 5 17 11-17 11Z',
  replay: 'M6 15a11 11 0 1 1 2 9M4 7l2 9 8-3',
  sound: 'M3 12h6l6-6v20l-6-6H3Zm17 0q5 4 0 8m3-12q10 8 0 16',
  mute: 'M3 12h6l6-6v20l-6-6H3Zm17 0 8 8m-8 0 8-8',
};
type ControlId = keyof typeof glyph;
function Button({
  id,
  label,
  press,
  icon = false,
  active = false,
}: {
  id: ControlId;
  label: string;
  press: () => void;
  icon?: boolean;
  active?: boolean;
}) {
  return (
    <StoryButton
      data-box-action={id}
      title={label}
      aria-label={label}
      className={active ? 'box-primary' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={glyph[id]}
          fill={id === 'play' ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!icon && <span>{label}</span>}
    </StoryButton>
  );
}
function soundBeat(context: AudioContext | null, mask: number) {
  if (context?.state !== 'running') return;
  for (const t of tracks)
    if (mask & bit[t]) {
      const osc = context.createOscillator(),
        gain = context.createGain(),
        now = context.currentTime;
      osc.type = 'sine';
      osc.frequency.value = tones[t];
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.009);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + 0.43);
    }
}
type Gesture = {
  id: number;
  kind: 'crank' | 'peg' | 'hole';
  start: Point;
  prior: State;
  prev: number;
  hole?: { track: Track; slot: number };
};
const choices: Dancer[] = ['bird', 'rabbit'];
function nearest(x: number, y: number, angle: number) {
  let best: { track: Track; slot: number } | undefined,
    dist = 23;
  for (const t of tracks)
    for (let s = 0; s < 6; s++) {
      const p = socket(t, s, angle);
      if (p.front <= 0.15) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < dist) {
        best = { track: t, slot: s };
        dist = d;
      }
    }
  return best;
}
export function MusicBox({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = musicBoxCopy(locale),
    [s, set] = useState(opening),
    [held, setHeld] = useState<Point | null>(null),
    [sound, setSound] = useState(false),
    motion = useStoryMotion();
  const logical = useRef(s),
    audio = useRef<AudioContext | null>(null),
    gesture = useRef<Gesture | null>(null),
    anim = useRef(0),
    svg = useRef<SVGSVGElement>(null),
    crank = useRef<SVGGElement>(null),
    head = useRef<HTMLHeadingElement>(null),
    section = useRef<HTMLElement>(null);
  const show = s.phase === 'show',
    score = s.scores[s.active],
    signal = s.beat?.mask ?? 0;
  useLayoutEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, [s.phase]);
  useEffect(
    () => () => {
      cancelAnimationFrame(anim.current);
      void audio.current?.close().catch(() => {});
      audio.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!motion) cancelAnimationFrame(anim.current);
  }, [motion]);
  const stop = () => cancelAnimationFrame(anim.current);
  function apply(a: Action) {
    const old = logical.current,
      next = music(old, a);
    if (a.type === 'turn')
      for (const b of crossings(old.scores[old.active], old.angle, next.angle))
        soundBeat(audio.current, b.mask);
    logical.current = next;
    set(next);
  }
  function edit(a: Action) {
    stop();
    apply(a);
  }
  function turn(step: number) {
    stop();
    apply({ type: 'turn', to: logical.current.angle + step });
  }
  function play() {
    stop();
    if (!motion) {
      turn(60);
      return;
    }
    const from = logical.current.angle;
    let start: number | undefined;
    const frame = (now: number) => {
      start ??= now;
      const f = Math.min(1, (now - start) / 2160);
      apply({ type: 'turn', to: from + 360 * f });
      if (f < 1) anim.current = requestAnimationFrame(frame);
    };
    anim.current = requestAnimationFrame(frame);
  }
  async function toggleSound() {
    if (audio.current) {
      const old = audio.current;
      audio.current = null;
      setSound(false);
      await old.close().catch(() => {});
      return;
    }
    let ctx: AudioContext | undefined;
    try {
      ctx = new AudioContext();
      audio.current = ctx;
      await ctx.resume();
      if (audio.current === ctx) setSound(true);
    } catch {
      if (audio.current === ctx) audio.current = null;
      void ctx?.close().catch(() => {});
    }
  }
  function local(
    e: PointerEvent<SVGSVGElement>,
    el: SVGGraphicsElement | null,
  ): Point | null {
    const m = el?.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || gesture.current) return;
    const key = (e.target as Element).closest<SVGElement>('[data-box-pick]')
        ?.dataset.boxPick,
      at = local(e, svg.current);
    if (!key || !at) return;
    const g: Gesture = {
      id: e.pointerId,
      kind: 'peg',
      start: at,
      prior: logical.current,
      prev: 0,
    };
    if (key === 'crank') {
      const p = local(e, crank.current);
      if (!p) return;
      g.kind = 'crank';
      g.prev = degrees(Math.atan2(p.y - 178, p.x - 490));
    } else if (show) return;
    else if (key === 'bank') setHeld(at);
    else {
      const hole = nearest(at.x, at.y, s.angle);
      if (!hole) return;
      g.kind = 'hole';
      g.hole = hole;
    }
    e.preventDefault();
    stop();
    svg.current?.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = g;
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.kind === 'crank') {
      const p = local(e, crank.current);
      if (!p || Math.hypot(p.x - 490, p.y - 178) < 9) return;
      const now = degrees(Math.atan2(p.y - 178, p.x - 490)),
        delta = wrapTurn(now - g.prev);
      g.prev = now;
      if (Math.abs(delta) > 0.001)
        apply({ type: 'turn', to: logical.current.angle + delta });
    } else if (g.kind === 'peg') setHeld(local(e, svg.current));
  }
  function release(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    move(e);
    const at = local(e, svg.current);
    if (g.kind === 'crank') {
      const current = logical.current.angle,
        notch = Math.round(current / 60) * 60;
      if (Math.abs(current - notch) > 0 && Math.abs(current - notch) < 1)
        apply({ type: 'turn', to: notch });
    }
    if (at && g.kind !== 'crank') {
      const drop = nearest(at.x, at.y, logical.current.angle),
        dist = Math.hypot(at.x - g.start.x, at.y - g.start.y);
      if (
        g.kind === 'hole' &&
        drop?.slot === g.hole?.slot &&
        drop?.track === g.hole?.track &&
        drop
      )
        apply({ type: 'peg', ...drop });
      if (g.kind === 'peg' && dist > 7) {
        if (drop && !atMask(drop)) apply({ type: 'peg', ...drop });
        else apply({ type: 'miss' });
      }
    }
    gesture.current = null;
    setHeld(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function atMask(h: { track: Track; slot: number }) {
    return (
      at(logical.current.scores[logical.current.active], h.slot) & bit[h.track]
    );
  }
  function cancel() {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    setHeld(null);
    logical.current = g.prior;
    set(g.prior);
  }
  function keep() {
    edit({ type: 'keep' });
    const next = logical.current;
    if (
      next.result === 'ready' ||
      next.result === 'kept' ||
      next.result === 'try'
    ) {
      const selector =
        next.result === 'ready'
          ? '[data-box-action="show"]'
          : next.result === 'try'
            ? '[data-box-action="forward"]'
            : '[data-box-cell="low-0"]';
      requestAnimationFrame(() =>
        section.current
          ?.querySelector<HTMLButtonElement>(selector)
          ?.focus({ preventScroll: true }),
      );
    }
  }
  const wanted = s.active === 'bird' ? 'high' : 'low';
  const firstCue =
    !show &&
    ['start', 'kept', 'need', 'miss'].includes(s.result) &&
    score.every((n) => !(n & bit[wanted])) &&
    !held;
  const cycle = Math.abs(wrapTurn(s.angle - Math.round(s.angle / 60) * 60)),
    bounce = motion ? 0.45 + 0.55 * Math.max(0, 1 - cycle / 30) : 0.88;
  return (
    <section
      className="jori-box"
      ref={section}
      data-music-box=""
      data-box-phase={s.phase}
      data-box-active={s.active}
      data-box-angle={s.angle}
      data-box-seen={s.seen}
      data-box-result={s.result}
      data-box-kept={s.kept.join(',')}
    >
      <header>
        <h2 tabIndex={-1} ref={head}>
          {c.title}
        </h2>
        <Button
          id={sound ? 'mute' : 'sound'}
          label={sound ? c.mute : c.sound}
          icon
          press={() => void toggleSound()}
        />
        <Button id="home" label={c.home} icon press={onHome} />
      </header>
      <div className="box-choices">
        {choices.map((w) => (
          <StoryButton
            key={w}
            data-box-score={w}
            aria-pressed={s.active === w}
            aria-label={c[w]}
            press={() => edit({ type: 'choose', who: w })}
          >
            <svg viewBox="0 0 54 38" aria-hidden="true">
              <g transform="translate(30 36)">
                <Figure who={w} size={38} />
              </g>
            </svg>
            <span>{c[w]}</span>
            {s.kept.includes(w) && <b aria-hidden="true">✓</b>}
          </StoryButton>
        ))}
        {!show && (
          <div
            className={
              'box-phrase' +
              (s.result === 'need' && !firstCue ? ' box-need' : '')
            }
            aria-label={s.active === 'bird' ? c.birdGoal : c.rabbitGoal}
            title={s.active === 'bird' ? c.birdGoal : c.rabbitGoal}
          >
            <svg viewBox="0 0 67 22" aria-hidden="true">
              {(s.active === 'bird'
                ? (['high', 'rest', 'high'] as const)
                : (['low', 'low', 'rest'] as const)
              ).map((tone, i) => (
                <g key={i} transform={'translate(' + (11 + i * 22) + ' 11)'}>
                  <Motif track={tone} />
                </g>
              ))}
            </svg>
          </div>
        )}
      </div>
      <svg
        ref={svg}
        className="box-stage"
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        data-box-scene=""
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            turn(e.key === 'ArrowRight' ? 60 : -60);
          }
        }}
      >
        <image
          href={show ? theatre : workshop}
          data-box-art=""
          width="600"
          height="400"
        />
        <DancerFigure
          who="bird"
          beat={s.beat?.slot ?? 0}
          x={show ? 220 : 461}
          y={show ? 243 : 103}
          size={show ? 142 : 77}
          mask={signal}
          phase={bounce}
        />
        <DancerFigure
          who="rabbit"
          beat={s.beat?.slot ?? 0}
          x={show ? 380 : 529}
          y={show ? 243 : 103}
          size={show ? 142 : 77}
          mask={signal}
          phase={bounce}
        />
        <g
          data-box-cylinder=""
          transform={show ? 'translate(70 233) scale(.77 .28)' : undefined}
        >
          <Drum score={score} angle={s.angle} mark={signal} />
        </g>
        <g
          ref={crank}
          data-box-crank=""
          transform={show ? 'translate(182.7 186.72) scale(.54)' : undefined}
        >
          <Crank angle={s.angle} />
        </g>
        {!show && (
          <>
            <g data-box-bank="" transform="translate(148 239)">
              <ellipse
                rx="23"
                ry="12"
                fill="#795031"
                stroke="#e1ae65"
                strokeWidth="3"
              />
              <Peg x={-5} y={-3} />
              <Peg x={4} y={-5} />
              <circle r="22" data-box-pick="bank" fill="transparent" />
            </g>
            {firstCue && <Cue angle={s.angle} track={wanted} />}
          </>
        )}
        {held && (
          <g data-box-carried="" pointerEvents="none">
            <Peg x={held.x} y={held.y} />
          </g>
        )}
        {s.beat && (
          <g
            data-box-strike={
              signal
                ? tracks.filter((t) => signal & bit[t]).join(',')
                : undefined
            }
            data-box-silence={signal ? undefined : 'true'}
            transform={show ? 'translate(292 126)' : 'translate(485 304)'}
          >
            <rect
              x="-28"
              y="-13"
              width="56"
              height="26"
              rx="12"
              fill="#38272f"
              stroke="#b89961"
              strokeWidth="2"
            />
            {signal ? (
              tracks
                .filter((t) => signal & bit[t])
                .map((t, i, all) => (
                  <g
                    key={t}
                    transform={
                      'translate(' + (i - (all.length - 1) / 2) * 15 + ' 0)'
                    }
                  >
                    <Motif track={t} />
                  </g>
                ))
            ) : (
              <Motif track="rest" />
            )}
          </g>
        )}
      </svg>
      <p className="box-speech" role="status">
        {show && s.beat
          ? c.beat +
            ' ' +
            (s.beat.slot + 1) +
            ' · ' +
            (signal
              ? tracks
                  .filter((t) => signal & bit[t])
                  .map((t) => c[t])
                  .join(', ')
              : c.quiet)
          : c[s.result === 'show' ? 'final' : s.result]}
      </p>
      <div
        className={'box-strip' + (show ? ' is-kept' : '')}
        data-box-strip={score.join(',')}
        aria-label={c[s.active]}
      >
        {tracks
          .slice()
          .reverse()
          .map((t) =>
            Array.from({ length: 6 }, (_, slot) => {
              const peg = (at(score, slot) & bit[t]) !== 0,
                now = s.beat?.slot === slot;
              return (
                <StoryButton
                  key={t + slot}
                  data-box-cell={t + '-' + slot}
                  data-box-cursor={now || undefined}
                  aria-label={c[t] + ', ' + c.beat + ' ' + (slot + 1)}
                  aria-pressed={peg}
                  disabled={show}
                  press={() => edit({ type: 'peg', track: t, slot })}
                >
                  <svg viewBox="0 0 32 24" aria-hidden="true">
                    <g transform="translate(16 12)">
                      {peg ? (
                        <Motif track={t} />
                      ) : (
                        <>
                          <ellipse
                            rx="7"
                            ry="5.8"
                            fill="#4a332d"
                            stroke="#b39773"
                            strokeWidth="1.5"
                          />
                          <g opacity=".43" transform="scale(.44)">
                            <Motif track={t} />
                          </g>
                        </>
                      )}
                    </g>
                  </svg>
                </StoryButton>
              );
            }),
          )}
      </div>
      <div className="box-tools">
        <Button id="back" label={c.back} press={() => turn(-60)} />
        <Button id="forward" label={c.forward} press={() => turn(60)} />
        {motion && <Button id="play" label={c.play} press={play} />}
        {show ? (
          <Button
            id="replay"
            label={c.replay}
            press={() => edit({ type: 'reset' })}
          />
        ) : s.kept.length === 2 ? (
          <Button
            id="show"
            label={c.show}
            active
            press={() => edit({ type: 'show' })}
          />
        ) : (
          <Button
            id="keep"
            label={c.keep}
            active={fits(score, s.active) && s.seen === 63}
            press={keep}
          />
        )}
      </div>
    </section>
  );
}
