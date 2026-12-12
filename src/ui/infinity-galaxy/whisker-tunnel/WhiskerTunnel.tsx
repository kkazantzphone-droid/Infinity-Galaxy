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
import { whiskersCopy } from './copy';
import { TunnelArt, Token } from './TunnelArt';
import {
  bristles,
  feel,
  fresh,
  last,
  move,
  reached,
  ready,
  type Journey,
  type Lamp,
  type Point,
} from './senses';
import reedsArt from './reeds.webp';
import lanterns from './lanterns.webp';
import './whisker-tunnel.css';
const lamps: Lamp[] = ['sun', 'bell'],
  boards = (): Record<Lamp, Journey> => ({ sun: fresh(), bell: fresh() });
type Grip = {
  id: number;
  start: Point;
  previous: Point;
  original: Journey;
  live: Journey;
  view: Lamp | null;
};
const local = (e: PointerEvent<SVGSVGElement>): Point => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
};
export function WhiskerTunnel({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = whiskersCopy(locale),
    motion = useStoryMotion(),
    [journeys, setJourneys] = useState(boards),
    [lamp, choose] = useState<Lamp>('sun'),
    [kept, store] = useState<Lamp[]>([]),
    [garden, open] = useState(false),
    [hist, remember] = useState<Partial<Record<Lamp, Journey[]>>>({}),
    [zoom, inspect] = useState(false),
    [watch, encore] = useState<Lamp | null>(null),
    [frame, seek] = useState(0),
    [parked, park] = useState<Partial<Record<Lamp, number>>>({}),
    [manual, pause] = useState(false),
    [epoch, reread] = useState(0);
  const area = useRef<HTMLElement>(null),
    hand = useRef<Grip | null>(null),
    focus = useRef('h2'),
    j = journeys[lamp],
    f = last(j),
    history = hist[lamp] ?? [],
    phase = garden ? 'garden' : kept.length === 2 ? 'ready' : 'work',
    end = watch ? journeys[watch].frames.length - 1 : 0,
    finish = frame >= end;
  const note = garden
    ? 'show'
    : phase === 'ready'
      ? 'ready'
      : ready(lamp, j)
        ? 'arrive'
        : reached(lamp, j)
          ? 'early'
          : j.blocked
            ? 'bump'
            : j.frames.length === 1
              ? kept.length
                ? 'next'
                : 'first'
              : bristles(lamp, f).some((b) => b.touch)
                ? 'touch'
                : 'explore';
  useLayoutEffect(() => {
    const id = focus.current;
    if (id) {
      focus.current = '';
      area.current
        ?.querySelector<HTMLElement>(
          id === 'h2' ? 'h2' : '[data-whisker-action="' + id + '"]',
        )
        ?.focus({ preventScroll: true });
    }
  });
  useLayoutEffect(() => {
    if (
      finish &&
      document.activeElement?.getAttribute('data-whisker-action') === 'step'
    )
      area.current
        ?.querySelector<HTMLElement>(
          '[data-whisker-action="watch-' + watch + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [finish, watch]);
  useEffect(() => {
    if (!garden || !watch || !motion || manual) return;
    let raf = 0;
    const start = performance.now(),
      duration = Math.max(1800, Math.min(5200, end * 15));
    const tick = (time: number) => {
      const a = Math.max(0, Math.min(1, (time - start) / duration));
      seek(Math.round(a * end));
      if (a < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [end, watch, motion, manual, epoch, garden]);
  function set(q: Journey) {
    setJourneys((v) => ({ ...v, [lamp]: q }));
  }
  function save(q: Journey) {
    remember((v) => ({ ...v, [lamp]: [...(v[lamp] ?? []).slice(-31), q] }));
  }
  function play(k: Lamp) {
    if (watch) park((v) => ({ ...v, [watch]: frame }));
    encore(k);
    seek(0);
    pause(false);
    reread((a) => a + 1);
    focus.current = 'watch-' + k;
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      setJourneys(boards());
      choose('sun');
      store([]);
      open(false);
      remember({});
      inspect(false);
      encore(null);
      park({});
      seek(0);
      hand.current = null;
      focus.current = 'h2';
      return;
    }
    if (id === 'garden' && phase === 'ready') {
      open(true);
      focus.current = 'h2';
      return;
    }
    if (garden) {
      if (id === 'watch-sun' || id === 'watch-bell')
        play(id === 'watch-sun' ? 'sun' : 'bell');
      if (id === 'zoom') {
        if (!watch) {
          const first = kept[0] ?? 'sun';
          encore(first);
          seek(journeys[first].frames.length - 1);
          pause(true);
        }
        inspect(true);
        focus.current = 'both';
      } else if (id === 'both') {
        inspect(false);
        focus.current = 'watch-' + (watch ?? 'sun');
      } else if (id === 'step' && watch) {
        pause(true);
        seek((v) => Math.min(end, v + Math.max(1, Math.round(end / 10))));
      }
      return;
    }
    if (phase !== 'work' || hand.current) return;
    if (id === 'sun' || id === 'bell') {
      if (!kept.includes(id)) choose(id);
      return;
    }
    if (id === 'undo') {
      const prior = history.at(-1);
      if (prior) {
        set(prior);
        remember((v) => ({ ...v, [lamp]: history.slice(0, -1) }));
        if (history.length === 1) focus.current = 'feel';
      }
      return;
    }
    if (id === 'keep' && ready(lamp, j)) {
      store([...kept, lamp]);
      if (!kept.length) {
        const other = lamp === 'sun' ? 'bell' : 'sun';
        choose(other);
        focus.current = ready(other, journeys[other]) ? 'keep' : 'right';
      } else focus.current = 'garden';
      return;
    }
    const delta: Record<string, Point> = {
      left: { x: -22, y: 0 },
      right: { x: 22, y: 0 },
      up: { x: 0, y: -22 },
      down: { x: 0, y: 22 },
    };
    const step = delta[id];
    if (id === 'feel' || step) {
      const q =
        id === 'feel'
          ? feel(lamp, j)
          : step
            ? move(lamp, j, step.x, step.y)
            : j;
      save(j);
      set(q);
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (hand.current || !e.isPrimary || e.button !== 0) return;
    const el = e.target as Element,
      view = el
        .closest('[data-whisker-view]')
        ?.getAttribute('data-whisker-view'),
      k = view === 'sun' || view === 'bell' ? view : null;
    if (!k && !(phase === 'work' && el.closest('[data-whisker-grip]'))) return;
    const p = local(e);
    hand.current = {
      id: e.pointerId,
      start: p,
      previous: p,
      original: j,
      live: j,
      view: k,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function advance(h: Grip, p: Point) {
    const dx = p.x - h.previous.x,
      dy = p.y - h.previous.y;
    if (Math.hypot(dx, dy) < 0.1) return;
    h.live = move(lamp, h.live, dx, dy);
    h.previous = p;
    set(h.live);
  }
  function motionEvent(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h && h.id === e.pointerId && !h.view) advance(h, local(e));
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    hand.current = null;
    if (cancel) {
      if (!h.view) set(h.original);
      return;
    }
    const p = local(e);
    if (h.view) {
      if (Math.hypot(p.x - h.start.x, p.y - h.start.y) < 24) play(h.view);
      return;
    }
    advance(h, p);
    save(h.original);
    if (h.live === h.original) set(feel(lamp, h.original));
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    const id = (
      {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        Enter: 'feel',
        ' ': 'feel',
        Backspace: 'undo',
      } as Record<string, string>
    )[e.key];
    if (id && phase === 'work') {
      e.preventDefault();
      act(id);
    }
  }
  function button(
    id: string,
    label: string,
    disabled = false,
    pressed?: boolean,
  ) {
    const k =
      id === 'sun' || id === 'watch-sun'
        ? 'sun'
        : id === 'bell' || id === 'watch-bell'
          ? 'bell'
          : null;
    return (
      <StoryButton
        key={id}
        press={() => act(id)}
        data-whisker-action={id}
        disabled={disabled}
        aria-pressed={pressed}
        aria-label={label}
      >
        {k ? (
          <svg viewBox="0 0 34 32" aria-hidden="true">
            <Token kind={k} x={0} y={0} size={32} />
          </svg>
        ) : (
          <i aria-hidden="true">
            {
              {
                left: '←',
                right: '→',
                up: '↑',
                down: '↓',
                feel: '≋',
                undo: '↶',
                keep: '✓',
                garden: '✦',
                step: '▷',
                zoom: '⌕',
                both: '▤',
                replay: '↻',
              }[id]
            }
          </i>
        )}
        {!['left', 'right', 'up', 'down'].includes(id) && <span>{label}</span>}
      </StoryButton>
    );
  }
  return (
    <section
      className="whisker-tunnel"
      ref={area}
      data-whisker-root=""
      data-whisker-phase={phase}
      data-lamp={lamp}
      data-kept={kept.join(',')}
      data-note={note}
      data-watch={watch ?? ''}
      data-frame={frame}
    >
      <header>
        <h2 tabIndex={-1}>{garden ? c.ending : c.title}</h2>
        <StoryButton
          data-whisker-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">{c[note]}</p>
      <svg
        className="whisker-field"
        data-whisker-field=""
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={c.scene}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={motionEvent}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
      >
        <image
          width="600"
          height="400"
          data-whisker-art={garden ? 'lanterns' : 'reeds'}
          href={garden ? lanterns : reedsArt}
          pointerEvents="none"
        />
        {garden ? (
          <>
            {kept.map((k, i) => (
              <g
                key={k}
                data-whisker-picture={k}
                transform={
                  'translate(' +
                  (i === 0 ? 210 : 458) +
                  ' 171) scale(.32) translate(-313 -207)'
                }
              >
                <TunnelArt
                  kind={k}
                  miniature
                  journey={journeys[k]}
                  frame={
                    k === watch
                      ? frame
                      : (parked[k] ?? journeys[k].frames.length - 1)
                  }
                />
                <g data-whisker-hanging={k} pointerEvents="none">
                  <path
                    d="M313 515v25"
                    stroke="#644821"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <Token kind={k} x={237} y={522} size={152} />
                </g>
                <rect
                  data-whisker-view={k}
                  x="66"
                  y="46"
                  width="496"
                  height="630"
                  rx="45"
                  fill="transparent"
                />
              </g>
            ))}
            {zoom && watch && (
              <g data-whisker-zoom={watch}>
                <rect
                  x="34"
                  y="27"
                  width="534"
                  height="345"
                  rx="21"
                  fill="#285248"
                  stroke="#d6b66e"
                  strokeWidth="6"
                />
                <TunnelArt
                  kind={watch}
                  journey={journeys[watch]}
                  frame={frame}
                />
              </g>
            )}
          </>
        ) : (
          <TunnelArt
            kind={lamp}
            journey={j}
            active={phase === 'work'}
            cue={phase === 'work' && j.frames.length === 1}
          />
        )}
      </svg>
      <div className="whisker-tools">
        {garden ? (
          <>
            <div>
              {kept.map((k) => button('watch-' + k, c[k], false, watch === k))}
            </div>
            <div>
              {button('step', c.step, !watch || finish)}
              {zoom ? button('both', c.both) : button('zoom', c.zoom)}
              {button('replay', c.replay)}
            </div>
          </>
        ) : phase === 'ready' ? (
          <div>{button('garden', c.garden)}</div>
        ) : (
          <>
            <div>
              {lamps.map((k) => button(k, c[k], kept.includes(k), lamp === k))}
            </div>
            <div>
              {(['left', 'up', 'down', 'right'] as const).map((id) =>
                button(id, c[id]),
              )}
            </div>
            <div>
              {button('feel', c.feel)}
              {button('undo', c.undo, !history.length)}
              {button('keep', c.keep, !ready(lamp, j))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
