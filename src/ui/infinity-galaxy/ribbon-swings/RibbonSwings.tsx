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
import { swingsCopy } from './copy';
import {
  blank,
  cross,
  ends,
  inks,
  landed,
  loose,
  maximum,
  order,
  outside,
  patterns,
  ready,
  undo,
  type Braid,
  type Drag,
  type Guest,
  type Point,
  type Side,
} from './braid';
import { CrossIcon, Fabric, GuestArt, Ride, Working } from './BraidArt';
import arbour from './arbour.webp';
import gardenArt from './garden.webp';
import './ribbon-swings.css';
const guests: Guest[] = ['mouse', 'robin'];
const newRopes = (): Record<Guest, Braid> => ({
  mouse: blank(),
  robin: blank(1),
});
type Note =
  | 'first'
  | 'next'
  | 'middle'
  | 'short'
  | 'loose'
  | 'repair'
  | 'enough'
  | 'second';
type Grip = { id: number; start: Point; slot: number; ride: Guest | null };
function point(e: PointerEvent<SVGSVGElement>): Point {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
}
function tipAt(grip: Grip, p: Point): Point {
  const tip = ends[grip.slot] ?? ends[1];
  return {
    x: Math.min(177, Math.max(-177, tip.x + p.x - grip.start.x)),
    y: Math.max(14, Math.min(285, tip.y + p.y - grip.start.y)),
  };
}
export function RibbonSwings({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = swingsCopy(locale),
    motion = useStoryMotion(),
    [ropes, setRopes] = useState(newRopes),
    [guest, select] = useState<Guest>('mouse'),
    [kept, store] = useState<Guest[]>([]),
    [garden, open] = useState(false),
    [note, say] = useState<Note>('first'),
    [drag, carry] = useState<Drag | null>(null),
    [watch, chooseWatch] = useState<Guest | null>(null),
    [frames, setFrames] = useState({ mouse: 0, robin: 0 }),
    [manual, pause] = useState(false),
    [epoch, restart] = useState(0);
  const hand = useRef<Grip | null>(null),
    area = useRef<HTMLElement>(null),
    focus = useRef('h2'),
    b = ropes[guest],
    current = order(b),
    phase = garden ? 'garden' : kept.length === 2 ? 'ready' : 'work',
    bad = loose(b),
    full = b.rows.length >= maximum,
    stop = !!watch && frames[watch] >= 1;
  const suggested: Side = b.rows.at(-1)?.side === 'left' ? 'right' : 'left';
  useLayoutEffect(() => {
    const id = focus.current;
    if (!id) return;
    focus.current = '';
    area.current
      ?.querySelector<HTMLElement>(
        id === 'h2' ? 'h2' : '[data-swing-action="' + id + '"]',
      )
      ?.focus({ preventScroll: true });
  });
  useEffect(() => {
    if (!garden || !watch || manual || !motion) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1600);
      setFrames((v) => ({ ...v, [watch]: p }));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [watch, garden, motion, manual, epoch]);
  useLayoutEffect(() => {
    if (
      stop &&
      document.activeElement?.getAttribute('data-swing-action') === 'step'
    )
      area.current
        ?.querySelector<HTMLElement>(
          '[data-swing-action="watch-' + watch + '"]',
        )
        ?.focus({ preventScroll: true });
  }, [stop, watch]);
  function update(next: Braid) {
    setRopes((v) => ({ ...v, [guest]: next }));
  }
  function weave(side: Side) {
    if (phase !== 'work' || bad || full) return;
    const next = cross(b, side);
    update(next);
    say(loose(next) ? 'loose' : ready(next) ? 'enough' : 'next');
    if (loose(next)) focus.current = 'undo';
    else if (next.rows.length === maximum) focus.current = 'keep';
  }
  function play(g: Guest) {
    chooseWatch(g);
    setFrames((v) => ({ ...v, [g]: 0 }));
    pause(false);
    restart((v) => v + 1);
    focus.current = 'watch-' + g;
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      hand.current = null;
      carry(null);
      setRopes(newRopes());
      select('mouse');
      store([]);
      open(false);
      say('first');
      chooseWatch(null);
      setFrames({ mouse: 0, robin: 0 });
      pause(false);
      focus.current = 'h2';
      return;
    }
    if (id === 'garden' && phase === 'ready') {
      open(true);
      focus.current = 'h2';
      return;
    }
    if (garden) {
      if (id === 'watch-mouse' || id === 'watch-robin')
        play(id === 'watch-mouse' ? 'mouse' : 'robin');
      else if (id === 'step' && watch) {
        pause(true);
        setFrames((v) => ({ ...v, [watch]: Math.min(1, v[watch] + 0.125) }));
      }
      return;
    }
    if (phase !== 'work' || hand.current) return;
    if (id === 'mouse' || id === 'robin') {
      if (kept.includes(id)) return;
      select(id);
      const other = ropes[id];
      say(
        loose(other)
          ? 'loose'
          : ready(other)
            ? 'enough'
            : other.rows.length
              ? 'next'
              : 'first',
      );
    } else if (id === 'left' || id === 'right') weave(id);
    else if (id === 'pattern' && !b.rows.length) {
      const ix = patterns.findIndex((v) => v.join() === b.start.join());
      update(blank(ix + 1));
    } else if (id === 'undo' && b.rows.length) {
      const next = undo(b);
      update(next);
      say(
        !next.rows.length
          ? 'first'
          : bad
            ? 'repair'
            : ready(next)
              ? 'enough'
              : 'next',
      );
      if (!next.rows.length || bad)
        focus.current = next.rows.at(-1)?.side === 'left' ? 'right' : 'left';
    } else if (id === 'keep' && ready(b)) {
      const all = [...kept, guest];
      store(all);
      if (all.length === 1) {
        const next = guest === 'mouse' ? 'robin' : 'mouse';
        select(next);
        const remaining = ropes[next];
        if (loose(remaining)) {
          say('loose');
          focus.current = 'undo';
        } else if (ready(remaining)) {
          say('enough');
          focus.current = 'keep';
        } else {
          say(remaining.rows.length ? 'next' : 'second');
          focus.current =
            remaining.rows.at(-1)?.side === 'left' ? 'right' : 'left';
        }
      } else focus.current = 'garden';
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (hand.current || !e.isPrimary || e.button !== 0) return;
    const el = e.target as Element,
      token = el.closest('[data-swing-grip]'),
      recipient = el
        .closest('[data-swing-ride]')
        ?.getAttribute('data-swing-ride');
    const ride =
      recipient === 'mouse' || recipient === 'robin' ? recipient : null;
    if (!(garden && ride) && !(phase === 'work' && !bad && !full && token))
      return;
    const slot = token ? Number(token.getAttribute('data-swing-grip')) : -1,
      start = point(e);
    hand.current = { id: e.pointerId, start, slot, ride };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
    if (slot === 0 || slot === 2)
      carry({ side: slot === 0 ? 'left' : 'right', point: ends[slot] });
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const grip = hand.current;
    if (!grip || grip.id !== e.pointerId || grip.slot === 1 || grip.ride)
      return;
    carry({
      side: grip.slot === 0 ? 'left' : 'right',
      point: tipAt(grip, point(e)),
    });
  }
  function end(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const grip = hand.current;
    if (!grip || grip.id !== e.pointerId) return;
    hand.current = null;
    carry(null);
    if (cancel) return;
    const p = point(e);
    if (grip.ride) {
      if (Math.hypot(p.x - grip.start.x, p.y - grip.start.y) < 24)
        play(grip.ride);
      return;
    }
    if (grip.slot === 1) {
      say('middle');
      return;
    }
    const side = grip.slot === 0 ? 'left' : 'right';
    if (landed(side, tipAt(grip, p))) weave(side);
    else say('short');
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    const id =
      e.key === 'ArrowLeft'
        ? 'left'
        : e.key === 'ArrowRight'
          ? 'right'
          : e.key === 'Backspace'
            ? 'undo'
            : '';
    if (phase === 'work' && id) {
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
    const g =
      id === 'mouse' || id === 'watch-mouse'
        ? 'mouse'
        : id === 'robin' || id === 'watch-robin'
          ? 'robin'
          : null;
    return (
      <StoryButton
        key={id}
        disabled={disabled}
        data-swing-action={id}
        data-swing-highlight={id === 'undo' && bad ? 'undo' : undefined}
        aria-pressed={pressed}
        press={() => act(id)}
      >
        {g ? (
          <svg viewBox="0 0 34 34" aria-hidden="true">
            <GuestArt guest={g} x={0} y={0} size={34} />
          </svg>
        ) : id === 'left' || id === 'right' ? (
          <CrossIcon side={id} colour={current[outside(id)]} />
        ) : id === 'pattern' ? (
          <svg viewBox="0 0 35 28" aria-hidden="true">
            {b.start.map((v, i) => (
              <rect
                key={v}
                x={4 + i * 10}
                y={2}
                width={8}
                height={24}
                rx={3}
                fill={inks[v]}
                stroke="#f7db97"
              />
            ))}
          </svg>
        ) : (
          <i aria-hidden="true">
            {{ undo: '↶', keep: '✓', garden: '❀', step: '↔', replay: '↻' }[id]}
          </i>
        )}
        <span>{label}</span>
      </StoryButton>
    );
  }
  return (
    <section
      className="ribbon-swings"
      ref={area}
      data-swing-root=""
      data-swing-phase={phase}
      data-guest={guest}
      data-rows={b.rows.length}
      data-order={current.join(',')}
      data-kept={kept.join(',')}
      data-loose={bad}
      data-note={note}
      data-watch={watch ?? ''}
    >
      <header>
        <h2 tabIndex={-1}>{garden ? c.ending : c.title}</h2>
        <StoryButton
          data-swing-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          ⌂
        </StoryButton>
      </header>
      <p role="status">
        {garden ? c.show : phase === 'ready' ? c.ready : c[note]}
      </p>
      <svg
        className="swing-field"
        data-swing-field=""
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={garden ? c.rides : c.scene}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => end(e)}
        onPointerCancel={(e) => end(e, true)}
        onLostPointerCapture={(e) => end(e, true)}
      >
        <Fabric />
        <image
          data-swing-art={garden ? 'garden' : 'arbour'}
          href={garden ? gardenArt : arbour}
          width="600"
          height="400"
          pointerEvents="none"
        />
        {garden ? (
          kept.map((g, i) => (
            <Ride
              key={g}
              guest={g}
              index={i}
              braid={ropes[g]}
              phase={frames[g]}
            />
          ))
        ) : (
          <Working
            braid={b}
            guest={guest}
            drag={drag}
            cue={
              phase === 'work' && !bad && !full && !ready(b) ? suggested : null
            }
            active={phase === 'work' && !bad && !full}
          />
        )}
      </svg>
      <div className="swing-tools">
        {garden ? (
          <>
            <div>
              {kept.map((g) => button('watch-' + g, c[g], false, g === watch))}
            </div>
            <div>
              {button('step', c.step, !watch || stop)}
              {button('replay', c.replay)}
            </div>
          </>
        ) : phase === 'ready' ? (
          <div>{button('garden', c.garden)}</div>
        ) : (
          <>
            <div>
              {guests.map((g) =>
                button(g, c[g], kept.includes(g), guest === g),
              )}
            </div>
            <div>
              {button('left', c.left, bad || full)}
              {button('right', c.right, bad || full)}
            </div>
            <div>
              {button('pattern', c.pattern, !!b.rows.length)}
              {button('undo', c.undo, !b.rows.length)}
              {button('keep', c.keep, !ready(b))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
