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
import { seedsCopy } from './copy';
import { Badge, DrumArt, ScoopArt } from './DrumArt';
import {
  SIZE,
  ORIGIN,
  canKeep,
  fits,
  frameAt,
  fresh,
  last,
  modes,
  moveFoot,
  playBurst,
  preserve,
  scatter,
  type Drum,
  type Pattern,
  type Point,
} from './membrane';
import art from './fair.webp';
import night from './night.webp';
import './dancing-seeds.css';
const drums: Drum[] = ['acorn', 'berry'];
const cursor = (event: PointerEvent<SVGSVGElement>) => {
  const m = event.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
};
type Touch = {
  id: number;
  start: { x: number; y: number };
  snapshot: Pattern;
  original: Pattern;
  live: Pattern;
  view: Drum | null;
};
type Film = {
  drum: Drum;
  from: number;
  to: number;
  clock: boolean;
  serial: number;
};
type Hint = 'first' | 'node' | 'work' | 'wrong' | 'done' | 'ready' | 'fairHint';
export function DancingSeeds({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = seedsCopy(locale),
    motion = useStoryMotion();
  const [projects, put] = useState(fresh),
    [drum, choose] = useState<Drum>('acorn'),
    [kept, store] = useState<Drum[]>([]),
    [fair, open] = useState(false),
    [selected, select] = useState<Drum | null>(null),
    [zoom, inspect] = useState(false);
  const [history, remember] = useState<Partial<Record<Drum, Pattern[]>>>({}),
    [film, project] = useState<Film | null>(null),
    [frame, seek] = useState(0),
    [holding, hold] = useState(false),
    [sound, hear] = useState(false);
  const ref = useRef<HTMLElement>(null),
    hand = useRef<Touch | null>(null),
    focus = useRef('title'),
    serial = useRef(0),
    audio = useRef<AudioContext | null>(null);
  const p = projects[drum],
    work = last(p),
    phase = fair ? 'fair' : kept.length === 2 ? 'ready' : 'work',
    busy = !!film && phase === 'work' && frame < film.to && motion,
    stopped = !film || frame >= film.to,
    shown = busy ? (p.frames[frame] ?? work) : work,
    activeFilm = !!film && !stopped && motion && film.clock;
  const mix = modes(work.foot),
    atNode = Math.hypot(mix.a, mix.b) < 0.08,
    good = canKeep(drum, p);
  const hint: Hint = fair
    ? 'fairHint'
    : phase === 'ready'
      ? 'ready'
      : p.frames.length === 1
        ? 'first'
        : atNode
          ? 'node'
          : good
            ? 'done'
            : fits(drum, work.foot)
              ? 'work'
              : 'wrong';
  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    focus.current = '';
    ref.current
      ?.querySelector<HTMLElement>(
        id === 'title' ? 'h2' : '[data-seed-action="' + id + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    if (
      fair &&
      stopped &&
      document.activeElement?.getAttribute('data-seed-action') === 'step'
    )
      ref.current
        ?.querySelector<HTMLElement>(
          '[data-seed-action="watch-' + selected + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [fair, stopped, selected]);
  useEffect(() => {
    if (!film || !film.clock || !motion) return;
    let raf = 0;
    const start = performance.now(),
      duration = fair
        ? Math.max(1250, Math.min(4500, (film.to - film.from) * 24))
        : (film.to - film.from) * 24;
    const step = (t: number) => {
      const a = Math.max(0, Math.min(1, (t - start) / Math.max(1, duration)));
      seek(Math.round(film.from + (film.to - film.from) * a));
      if (a < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [film, motion, fair]);
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
      audio.current = null;
    },
    [],
  );
  function set(picture: Pattern) {
    put((prev) => ({ ...prev, [drum]: picture }));
  }
  function save(picture: Pattern) {
    remember((prev) => ({
      ...prev,
      [drum]: [...(prev[drum] ?? []).slice(-11), picture],
    }));
  }
  function hum(foot: Point) {
    const ctx = audio.current;
    if (!ctx || ctx.state !== 'running') return;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime,
      coeff = modes(foot);
    oscillator.type = 'sine';
    oscillator.frequency.value = 196;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(
      0.009 + 0.032 * Math.min(1, Math.hypot(coeff.a, coeff.b)),
      now + 0.022,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + 0.22);
  }
  async function toggleSound() {
    const old = audio.current;
    if (old) {
      audio.current = null;
      hear(false);
      await old.close().catch(() => {});
      return;
    }
    try {
      const ctx = new AudioContext();
      audio.current = ctx;
      await ctx.resume();
      if (audio.current === ctx) {
        hear(true);
        hum(work.foot);
      }
    } catch {
      const ctx = audio.current;
      audio.current = null;
      void ctx?.close().catch(() => {});
      hear(false);
    }
  }
  function edit(next: Pattern) {
    if (next === p) return;
    project(null);
    save(p);
    set(preserve(next));
  }
  function watch(k: Drum) {
    select(k);
    seek(0);
    project({
      drum: k,
      from: 0,
      to: projects[k].frames.length - 1,
      clock: motion,
      serial: ++serial.current,
    });
    hum(frameAt(projects[k], 0).foot);
    focus.current = 'watch-' + k;
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'sound') {
      void toggleSound();
      return;
    }
    if (id === 'replay') {
      put(fresh());
      choose('acorn');
      store([]);
      open(false);
      remember({});
      select(null);
      inspect(false);
      project(null);
      seek(0);
      hand.current = null;
      hold(false);
      focus.current = 'title';
      return;
    }
    if (id === 'fair' && phase === 'ready') {
      open(true);
      project(null);
      select(null);
      inspect(false);
      focus.current = 'title';
      return;
    }
    if (fair) {
      if (id.startsWith('watch-')) {
        watch(id.slice(6) as Drum);
        return;
      }
      if (id === 'zoom') {
        if (!selected) select(kept[0] ?? 'acorn');
        inspect(true);
        focus.current = 'both';
        return;
      }
      if (id === 'both') {
        inspect(false);
        focus.current = 'watch-' + (selected ?? kept[0]);
        return;
      }
      if (id === 'step' && film && !stopped) {
        project({ ...film, clock: false });
        seek(Math.min(film.to, frame + Math.max(1, Math.ceil(film.to / 7))));
        return;
      }
      return;
    }
    if (phase !== 'work') return;
    if (drums.includes(id as Drum) && !kept.includes(id as Drum)) {
      project(null);
      choose(id as Drum);
      return;
    }
    if (id === 'keep' && good && !busy) {
      const next = [...kept, drum];
      store(next);
      project(null);
      if (next.length === 1) {
        const other = drum === 'acorn' ? 'berry' : 'acorn';
        choose(other);
        focus.current = canKeep(other, projects[other])
          ? 'keep'
          : projects[other].frames.length === 1
            ? 'up'
            : 'buzz';
      } else focus.current = 'fair';
      return;
    }
    if (id === 'undo') {
      const stack = history[drum] ?? [];
      const previous = stack.at(-1);
      if (previous) {
        project(null);
        set(previous);
        remember((prev) => ({ ...prev, [drum]: stack.slice(0, -1) }));
        if (stack.length === 1) focus.current = 'buzz';
      }
      return;
    }
    if (id === 'gold' || id === 'ruby') {
      edit(scatter(id, drum));
      return;
    }
    if (id === 'buzz') {
      const base = preserve(p),
        next = playBurst(base, last(base).foot, 18);
      save(p);
      set(next);
      hum(last(base).foot);
      if (motion) {
        seek(base.frames.length - 1);
        project({
          drum,
          from: base.frames.length - 1,
          to: next.frames.length - 1,
          clock: true,
          serial: ++serial.current,
        });
      } else project(null);
      return;
    }
    const directions: Record<string, [number, number]> = {
      left: [-0.125, 0],
      right: [0.125, 0],
      up: [0, -0.125],
      down: [0, 0.125],
    };
    if (id === 'center') {
      edit(moveFoot(p, { u: 0.5, v: 0.5 }));
      return;
    }
    if (directions[id]) {
      const [u, v] = directions[id];
      edit(moveFoot(p, { u: work.foot.u + u, v: work.foot.v + v }));
    }
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    const mapped: Record<string, string> = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
      ' ': 'buzz',
      Enter: 'buzz',
      Home: 'center',
      Backspace: 'undo',
    };
    const action = mapped[e.key];
    if (!e.altKey && !e.ctrlKey && !e.metaKey && phase === 'work' && action) {
      e.preventDefault();
      act(action);
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const tg = e.target as Element,
      view = tg
        .closest('[data-seed-view]')
        ?.getAttribute('data-seed-view') as Drum | null;
    if (fair ? !view : phase !== 'work' || !tg.closest('[data-seed-grip]'))
      return;
    const loc = cursor(e);
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const snap = busy ? { ...p, frames: p.frames.slice(0, frame + 1) } : p;
    if (!fair) {
      project(null);
      if (snap !== p) set(snap);
      hold(true);
      hum(last(snap).foot);
    }
    hand.current = {
      id: e.pointerId,
      start: loc,
      snapshot: snap,
      original: p,
      live: snap,
      view,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = hand.current;
    if (!g || g.id !== e.pointerId || g.view) return;
    e.preventDefault();
    const pos = cursor(e),
      foot = last(g.snapshot).foot,
      next = moveFoot(g.live, {
        u: foot.u + (pos.x - g.start.x) / SIZE,
        v: foot.v + (pos.y - g.start.y) / SIZE,
      });
    if (next !== g.live) {
      g.live = next;
      set(next);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = hand.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel && !g.view) move(e);
    hand.current = null;
    hold(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (g.view) {
      if (
        !cancel &&
        Math.hypot(cursor(e).x - g.start.x, cursor(e).y - g.start.y) < 24
      )
        watch(g.view);
      return;
    }
    if (cancel) {
      set(g.original);
      return;
    }
    if (g.live !== g.snapshot) {
      save(g.snapshot);
      set(preserve(g.live));
    } else act('buzz');
  }
  function button(
    id: string,
    label: string,
    icon: string,
    disabled = false,
    pressed?: boolean,
  ) {
    const isDrum = drums.includes(id as Drum) || id.startsWith('watch-'),
      isScoop = id === 'gold' || id === 'ruby',
      arrows = ['left', 'right', 'up', 'down'];
    return (
      <StoryButton
        key={id}
        data-seed-action={id}
        press={() => act(id)}
        disabled={disabled}
        aria-pressed={pressed}
        aria-label={label}
        title={label}
      >
        {isDrum ? (
          <svg viewBox="-16 -16 32 32" aria-hidden="true">
            <Badge
              drum={(id.startsWith('watch-') ? id.slice(6) : id) as Drum}
            />
          </svg>
        ) : isScoop ? (
          <svg viewBox="-15 -15 30 30" aria-hidden="true">
            <ScoopArt scoop={id} />
          </svg>
        ) : (
          <i aria-hidden="true">{icon}</i>
        )}
        {!arrows.includes(id) && <span>{label}</span>}
      </StoryButton>
    );
  }
  function display(k: Drum) {
    const pp = projects[k];
    return film?.drum === k
      ? frameAt(pp, Math.min(frame, pp.frames.length - 1))
      : last(pp);
  }
  return (
    <section
      ref={ref}
      className="dancing-seeds"
      data-seed-root=""
      data-seed-phase={phase}
      data-drum={drum}
      data-kept={kept.join(',')}
      data-note={hint}
      data-buzzing={busy}
      data-watch={selected ?? ''}
      data-frame={frame}
    >
      <header>
        <h2 tabIndex={-1}>{fair ? c.ending : c.title}</h2>
        <StoryButton
          data-seed-action="sound"
          press={() => act('sound')}
          aria-label={c.listen}
          aria-pressed={sound}
        >
          {sound ? '♫' : '♩'}
        </StoryButton>
        <StoryButton data-seed-action="home" press={onHome} aria-label={c.home}>
          ⌂
        </StoryButton>
      </header>
      <p role="status">{c[hint]}</p>
      <svg
        className="seed-field"
        data-seed-field=""
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
      >
        <image
          href={fair ? night : art}
          width="600"
          height="400"
          data-seed-art={fair ? 'night' : 'fair'}
          pointerEvents="none"
        />
        {fair ? (
          <>
            {kept.map((k, i) => (
              <g
                key={k}
                data-seed-picture={k}
                transform={
                  'translate(' +
                  (i === 0 ? 243 : 460) +
                  ' 194) scale(.59) translate(-134 -134)'
                }
              >
                <DrumArt
                  drum={k}
                  scoop={projects[k].scoop}
                  frame={display(k)}
                  moving={activeFilm && film?.drum === k}
                />
                <rect
                  data-seed-view={k}
                  x="-12"
                  y="-12"
                  width="292"
                  height="295"
                  rx="8"
                  fill="transparent"
                />
              </g>
            ))}
            {zoom && selected && (
              <g data-seed-zoom={selected}>
                <rect
                  x="89"
                  y="12"
                  width="422"
                  height="376"
                  rx="24"
                  fill="#243f4b"
                  stroke="#dcaf62"
                  strokeWidth="5"
                />
                <g transform="translate(300 200) scale(1.21) translate(-134 -134)">
                  <DrumArt
                    drum={selected}
                    scoop={projects[selected].scoop}
                    frame={display(selected)}
                    moving={activeFilm && film?.drum === selected}
                  />
                  <rect
                    data-seed-view={selected}
                    x="-11"
                    y="-11"
                    width="290"
                    height="290"
                    fill="transparent"
                  />
                </g>
              </g>
            )}
          </>
        ) : (
          <g transform={'translate(' + ORIGIN.x + ' ' + ORIGIN.y + ')'}>
            <DrumArt
              drum={drum}
              scoop={p.scoop}
              frame={shown}
              active={phase === 'work'}
              moving={motion && (busy || holding)}
              cue={
                phase === 'work' &&
                !holding &&
                (hint === 'first' || hint === 'node' || hint === 'wrong')
              }
              guide
            />
          </g>
        )}
      </svg>
      <div className="seed-tools">
        {fair ? (
          <>
            <div>
              {kept.map((k) =>
                button('watch-' + k, c[k], '', false, k === selected),
              )}
            </div>
            <div>
              {button('step', c.step, '▷', !film || stopped)}
              {zoom ? button('both', c.both, '▤') : button('zoom', c.zoom, '⌕')}
              {button('replay', c.replay, '↻')}
            </div>
          </>
        ) : phase === 'ready' ? (
          <div>{button('fair', c.fair, '✦')}</div>
        ) : (
          <>
            <div>
              {drums.map((k) =>
                button(k, c[k], '', kept.includes(k), drum === k),
              )}
            </div>
            <div>
              {button('gold', c.gold, '', false, p.scoop === 'gold')}
              {button('ruby', c.ruby, '', false, p.scoop === 'ruby')}
              {button('center', c.center, '⊙')}
            </div>
            <div>
              {(['left', 'up', 'down', 'right'] as const).map((id) =>
                button(
                  id,
                  c[id],
                  { left: '←', up: '↑', down: '↓', right: '→' }[id],
                ),
              )}
            </div>
            <div>
              {button('buzz', c.buzz, '≋')}
              {button('undo', c.undo, '↶', !history[drum]?.length)}
              {button('keep', c.keep, '✓', !good || busy)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
