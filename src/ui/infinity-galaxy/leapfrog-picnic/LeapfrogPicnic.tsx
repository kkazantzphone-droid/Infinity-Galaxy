import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  cycle,
  frame,
  jump,
  keep,
  legal,
  nearestPad,
  pads,
  pick,
  ready,
  seats,
  start,
  undo,
  watch,
  type JumpGame,
  type P,
  type Pond,
} from './jumps';
import { PondArt } from './PondArt';
import { leapCopy } from './copy';
import { frogs } from './paint';
import pond from './pond.webp';
import picnic from './picnic.webp';
import pad from './pad.webp';
import './leap.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  hop: 'M3 25Q15-9 28 20m-10-3 10 4 1-11',
  back: 'M4 13h14a8 8 0 0 1 0 16M11 6l-7 7 7 7',
  keep: 'M4 15h24l-3 12H7Zm4 0q1-18 8-4 7-14 8 4',
  before: 'M28 16H5m9-8-9 8 9 8',
  next: 'M4 16h23m-9-8 9 8-9 8',
  both: 'M4 8h24v20H4Zm0 7h24M4 22h24M12 8v20m8-20v20',
  again: 'M5 18a11 11 0 1 1 3 8M3 9l2 9 9-3',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type Grab = {
  id: number;
  before: JumpGame;
  origin: P;
  pad: number;
  frog: number;
  party: Pond | null;
  moved: boolean;
};
function pos(e: E): P {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: -1, y: -1 };
}
export function LeapfrogPicnic({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [floating, float] = useState<{ id: number; p: P } | null>(null),
    root = useRef<HTMLElement>(null),
    grip = useRef<Grab | null>(null),
    w = leapCopy(locale);
  const final = s.phase === 'picnic',
    film = final && s.view !== null,
    done = ready(s),
    stuck =
      !final && !done && legal(s.pond, seats(s.pond, s.hops)).length === 0;
  const record = s.view === null ? null : s.kept[s.view],
    focus = final
      ? film
        ? record && s.frame === record.hops.length
          ? 'before'
          : 'next'
        : 'first'
      : done
        ? 'keep'
        : stuck
          ? 'back'
          : 'frog';
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>('[data-leap-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
  }, [focus, s.pond]);
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const node = e.target as Element,
      party = node.closest<SVGElement>('[data-leap-party]'),
      tile = node.closest<SVGElement>('[data-leap-pad]');
    if ((!tile || final) && (!party || !final || film)) return;
    const ix = tile ? Number(tile.dataset.leapPad) : -1,
      f = seats(s.pond, s.hops)[ix] ?? -1;
    grip.current = {
      id: e.pointerId,
      before: s,
      origin: pos(e),
      pad: ix,
      frog: f,
      party: party ? (party.dataset.leapParty === '0' ? 0 : 1) : null,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!final && f >= 0 && !done) set(pick(s, ix));
  }
  function move(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y;
    if (Math.hypot(dx, dy) > 6) g.moved = true;
    const base = pads(g.before.pond)[g.pad];
    if (g.moved && g.party === null && g.frog >= 0 && base && !ready(g.before))
      float({ id: g.frog, p: { x: base.x + dx, y: base.y + dy } });
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    float(null);
    set(g.before);
  }
  function up(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 375) {
      cancel(e);
      return;
    }
    move(e);
    grip.current = null;
    float(null);
    if (g.party !== null) {
      if (!g.moved) set(watch(g.before, g.party));
      return;
    }
    if (ready(g.before)) return;
    if (g.moved && g.frog >= 0) {
      const base = pads(g.before.pond)[g.pad];
      if (!base) return;
      const to = nearestPad(g.before.pond, {
        x: base.x + p.x - g.origin.x,
        y: base.y + p.y - g.origin.y,
      });
      set(jump(pick(g.before, g.pad), g.pad, to));
    } else if (!g.moved && g.frog < 0)
      set(jump(g.before, g.before.chosen, g.pad));
  }
  const icon = (
    name: keyof typeof paths,
    label: string,
    act: () => void,
    text = false,
    disabled = false,
  ) => (
    <StoryButton
      data-leap-action={name}
      title={label}
      aria-label={label}
      press={act}
      disabled={disabled}
    >
      <Icon name={name} />
      {text && label}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="gus-story"
      data-leap=""
      data-leap-phase={s.phase}
      data-leap-pond={s.pond}
      data-leap-note={s.note}
      data-leap-selected={s.chosen}
      data-leap-target={s.target}
      data-leap-view={s.view ?? 'both'}
      data-leap-frame={s.frame}
      data-leap-hops={s.hops.length}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !final &&
          !done &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          e.preventDefault();
          set(cycle(s, e.key === 'ArrowLeft' ? 'frog' : 'pad'));
        }
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {icon('home', w.home, onHome)}
      </header>
      <div className="gus-stage">
        <img src={final && !film ? picnic : pond} alt="" draggable={false} />
        <svg
          viewBox="0 0 600 375"
          role="img"
          aria-label={w.scene}
          data-leap-scene=""
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <PondArt s={s} floating={floating} />
        </svg>
      </div>
      <div className="gus-controls">
        <div className="gus-row">
          {!final && !done && (
            <>
              <StoryButton
                data-leap-action="frog"
                title={w.frog}
                aria-label={w.frog}
                press={() => set(cycle(s, 'frog'))}
              >
                <img
                  src={frogs[seats(s.pond, s.hops)[s.chosen] ?? 0] ?? frogs[0]}
                  alt=""
                />
              </StoryButton>
              <StoryButton
                data-leap-action="pad"
                title={w.pad}
                aria-label={w.pad}
                press={() => set(cycle(s, 'pad'))}
              >
                <img src={pad} alt="" />
              </StoryButton>
              {icon(
                'hop',
                w.hop,
                () => set(jump(s, s.chosen, s.target)),
                true,
                s.target < 0,
              )}
            </>
          )}
          {!final &&
            icon(
              'back',
              w.back,
              () => set(undo(s)),
              false,
              s.hops.length === 0,
            )}
          {!final && done && icon('keep', w.keep, () => set(keep(s)), true)}
          {final && !film && (
            <>
              {([0, 1] as const).map((i) => (
                <StoryButton
                  key={i}
                  data-leap-action={i === 0 ? 'first' : 'second'}
                  aria-label={i === 0 ? w.firstPond : w.secondPond}
                  title={i === 0 ? w.firstPond : w.secondPond}
                  press={() => set(watch(s, i))}
                >
                  <img src={frogs[i]} alt="" />
                </StoryButton>
              ))}
              {icon('again', w.again, () => set(start()), true)}
            </>
          )}
          {film && record && (
            <>
              {icon(
                'before',
                w.before,
                () => set(frame(s, s.frame - 1)),
                false,
                s.frame === 0,
              )}
              {icon(
                'next',
                w.next,
                () => set(frame(s, s.frame + 1)),
                false,
                s.frame >= record.hops.length,
              )}
              {icon('both', w.both, () => set(watch(s, null)), true)}
            </>
          )}
        </div>
      </div>
      <div className="gus-hint">
        <p role="status">{w[s.note]}</p>
        {(
          [
            'first',
            'pick',
            'land',
            'short',
            'water',
            'splash',
            'rest',
            'undo',
            'ready',
            'second',
            'picnic',
            'film',
          ] as const
        ).map((k) => (
          <p aria-hidden="true" key={k}>
            {w[k]}
          </p>
        ))}
      </div>
    </section>
  );
}
