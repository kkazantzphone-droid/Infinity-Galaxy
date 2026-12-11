import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  begin,
  clamp,
  distance,
  feet,
  finished,
  keep,
  leading,
  loads,
  other,
  pickUp,
  picturedCan,
  reach,
  replay,
  setDown,
  shift,
  steps,
  stones,
  undo,
  type Foot,
  type Place,
  type Point,
  type Walk,
} from './walk';
import { WalkArt } from './WalkArt';
import { cans, gardens, rocks } from './pictures';
import { tinCanCopy } from './copy';
import './walk.css';
const paths = {
  home: 'M3 9l8-5 10 5 8-5v20l-8 5-10-5-8 5Zm8-5v20m10-15v20',
  lean: 'M7 6l12 15M11 19l10 4 1-10',
  lift: 'M16 28V4m-7 8 7-8 7 8',
  step: 'M3 6c5 0 7 3 8 6s4 6 8 7m-2-7 5 9-10-1',
  back: 'M25 6 11 16l14 10M6 6v20',
  keep: 'M3 23h26v5H3Zm5-10 5 5L25 5',
  prev: 'm22 6-14 10 14 10Z',
  next: 'm10 6 14 10-14 10Z',
  zoom: 'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-1 6 9 9',
  again: 'M5 18a11 11 0 1 1 4 8M4 8l1 10 9-3',
};
type Tool = keyof typeof paths;
function Icon({ kind }: { kind: Tool }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={paths[kind]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
type E = PointerEvent<SVGSVGElement>;
type Drag = {
  id: number;
  piece: 'body' | 'can' | 'stone' | 'postcard';
  index: Foot;
  origin: Point;
  before: Walk;
  live: Walk;
  travel: number;
};
const local = (e: E) => {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
};
export function TinCanWalk({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(begin),
    [which, choose] = useState<Place>(0),
    [at, frame] = useState(steps),
    [zoom, enlarge] = useState(false);
  const root = useRef<HTMLElement>(null),
    drag = useRef<Drag | null>(null);
  const w = tinCanCopy(locale),
    final = s.kept.length === 2,
    arrived = finished(s),
    lead = leading(s),
    light = other(lead);
  // A changed control row must leave the next action and Escape reachable from the keyboard.
  useLayoutEffect(() => {
    const r = root.current;
    if (
      r?.isConnected &&
      !r.closest('dialog')?.contains(document.activeElement)
    )
      (
        r.querySelector<HTMLButtonElement>('[data-tin-cue="true"]') ??
        r.querySelector('button')
      )?.focus({ preventScroll: true });
  }, [s.raised?.foot, s.place, arrived, final]);
  const pick = (place: Place) => {
    choose(place);
    frame(steps);
  };
  function down(e: E) {
    if (drag.current || !e.isPrimary || e.button !== 0) return;
    const target = e.target as Element;
    if (final) {
      const card = target.closest('[data-tin-postcard]');
      if (card) {
        const n = Number(card.getAttribute('data-tin-postcard')) as Place;
        e.preventDefault();
        drag.current = {
          id: e.pointerId,
          piece: 'postcard',
          index: n,
          origin: local(e),
          before: s,
          live: s,
          travel: 0,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      return;
    }
    if (arrived) return;
    const body = target.closest('[data-tin-body-grip],[data-tin-lean-guide]'),
      can = target.closest('[data-tin-can-grip]'),
      stone = target.closest('[data-tin-stone]');
    if (!body && !can && !stone) return;
    if (body && s.raised) return;
    let index = Number(
      can?.getAttribute('data-tin-can-grip') ??
        stone?.getAttribute('data-tin-stone') ??
        0,
    ) as Foot;
    if (can) {
      // Wide finger targets overlap when the cans stand close together.
      // In the overlap, lift the can whose painted centre is nearer the finger.
      const p = local(e),
        otherFoot = other(index);
      const here = picturedCan(s, index),
        there = picturedCan(s, otherFoot);
      const centreOf = (q: Point) => ({ x: q.x, y: q.y - 7 });
      if (
        Math.abs(p.x - there.x) <= 20 &&
        p.y >= there.y - 25 &&
        p.y <= there.y + 15 &&
        distance(p, centreOf(there)) < distance(p, centreOf(here))
      )
        index = otherFoot;
    }
    if (can && s.raised && s.raised.foot !== index) return;
    e.preventDefault();
    const live = can && !s.raised ? pickUp(s, index) : s;
    drag.current = {
      id: e.pointerId,
      piece: body ? 'body' : can ? 'can' : 'stone',
      index,
      origin: local(e),
      before: s,
      live,
      travel: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    set(live);
  }
  function move(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = local(e),
      dx = p.x - g.origin.x,
      dy = p.y - g.origin.y;
    g.travel = Math.max(g.travel, distance(p, g.origin));
    if (g.travel < 1.6) return;
    if (g.piece === 'body') {
      const [a, b] = g.before.feet,
        denom = distance(a, b) ** 2;
      g.live = shift(
        g.before,
        g.before.balance + (dx * (b.x - a.x) + dy * (b.y - a.y)) / denom,
      );
    } else if (g.piece === 'can' && g.live.raised) {
      const start = g.before.raised?.at ?? g.before.feet[g.index];
      g.live = reach(g.live, { x: start.x + dx, y: start.y + dy });
    }
    set(g.live);
  }
  function up(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    move(e);
    drag.current = null;
    const p = local(e);
    let result = g.live;
    if (g.piece === 'postcard' && g.travel < 5) {
      const card = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('[data-tin-postcard]');
      if (card?.getAttribute('data-tin-postcard') === String(g.index)) {
        pick(g.index);
        enlarge(true);
      }
    }
    if (g.piece === 'body' && g.travel < 2.8)
      result = shift(g.before, leading(g.before));
    if (g.piece === 'stone' && g.travel < 6)
      result = setDown(
        result,
        stones(result.place, result.prints.length)[g.index],
      );
    if (g.piece === 'can' && g.travel >= 2.8 && result.raised) {
      const start = g.before.raised?.at ?? g.before.feet[g.index];
      result = setDown(result, {
        x: start.x + p.x - g.origin.x,
        y: start.y + p.y - g.origin.y,
      });
    }
    set(result);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel(e: E) {
    const g = drag.current;
    if (g?.id === e.pointerId) {
      drag.current = null;
      set(g.before);
    }
  }
  const btn = (
    name: string,
    label: string,
    kind: Tool,
    fn: () => void,
    img?: string,
    cue = false,
    visible = false,
    pressed?: boolean,
  ) => (
    <StoryButton
      key={name}
      data-tin-action={name}
      data-tin-cue={cue}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      press={fn}
    >
      <Icon kind={kind} />
      {img && <img alt="" src={img} />} {visible && <span>{label}</span>}
    </StoryButton>
  );
  const msg = final ? w.final : s.notice === 'home' ? w.homeFoot : w[s.notice];
  const hints = [
    w.lean,
    w.light,
    w.heavy,
    w.choose,
    w.grass,
    w.far,
    w.homeFoot,
    w.landed,
    w.arrived,
    w.final,
  ];
  return (
    <section
      ref={root}
      className="tin-story"
      data-tin-board=""
      data-tin-place={s.place}
      data-tin-step={s.prints.length}
      data-tin-notice={s.notice}
      data-tin-raised={s.raised?.foot ?? 'none'}
      data-tin-final={final}
      data-tin-which={which}
      data-tin-frame={at}
      data-tin-zoom={zoom}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        } else if (
          !final &&
          !s.raised &&
          !arrived &&
          ['ArrowLeft', 'ArrowRight'].includes(e.key)
        ) {
          e.preventDefault();
          const sign =
            (s.feet[1].x > s.feet[0].x ? 1 : -1) *
            (e.key === 'ArrowRight' ? 1 : -1);
          set(shift(s, s.balance + sign * 0.2));
        }
      }}
    >
      <header>
        <h2>{final ? w.ending : w.title}</h2>
        {btn('home', w.home, 'home', onHome)}
      </header>
      <svg
        className="tin-stage"
        viewBox={final && !zoom ? '0 0 270 238' : '0 0 270 172'}
        role="img"
        aria-label={w.picture}
        data-tin-field=""
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        {final ? (
          s.kept
            .filter((t) => !zoom || t.place === which)
            .map((t) => (
              <svg
                key={t.place}
                x="0"
                y={zoom ? 0 : t.place * 120}
                width="270"
                height={zoom ? 172 : 118}
                viewBox={zoom ? '0 0 270 172' : '0 0 270 118'}
                preserveAspectRatio="xMidYMid slice"
                data-tin-postcard={t.place}
              >
                <WalkArt
                  s={replay(t, t.place === which ? at : steps)}
                  compact={!zoom}
                />
              </svg>
            ))
        ) : (
          <WalkArt s={s} play />
        )}
      </svg>
      <div className="tin-controls">
        {final ? (
          <>
            <div>
              {feet.map((i) =>
                btn(
                  i ? 'gate' : 'band',
                  i ? w.gate : w.band,
                  'step',
                  () => pick(i),
                  gardens[i],
                  false,
                  false,
                  which === i,
                ),
              )}
              {btn('zoom', zoom ? w.both : w.zoom, 'zoom', () =>
                enlarge(!zoom),
              )}
            </div>
            <div>
              {btn('prev', w.prev, 'prev', () =>
                frame(clamp(at - 1, 0, steps)),
              )}
              {btn('next', w.next, 'next', () =>
                frame(clamp(at + 1, 0, steps)),
              )}
              {btn(
                'again',
                w.again,
                'again',
                () => {
                  set(begin());
                  pick(0);
                  enlarge(false);
                },
                undefined,
                false,
                true,
              )}
            </div>
          </>
        ) : arrived ? (
          <div>
            {btn('back', w.back, 'back', () => set(undo(s)))}
            {btn(
              'keep',
              w.keep,
              'keep',
              () => set(keep(s)),
              gardens[s.place],
              true,
              true,
            )}
          </div>
        ) : s.raised ? (
          <>
            <div>
              {feet.map((i) =>
                btn(
                  'step' + i,
                  i ? w.bottom : w.top,
                  'step',
                  () => set(setDown(s, stones(s.place, s.prints.length)[i])),
                  rocks[i],
                  true,
                ),
              )}
            </div>
            <div>
              {btn(
                'back',
                w.back,
                'back',
                () => set(undo(s)),
                undefined,
                false,
                true,
              )}
            </div>
          </>
        ) : (
          <>
            <div>
              {feet.map((i) =>
                btn(
                  'lean' + i,
                  i ? w.leanFish : w.leanSun,
                  'lean',
                  () => set(shift(s, i)),
                  cans[i],
                  lead === i && loads(s)[lead] < 0.86,
                  false,
                  s.balance === i,
                ),
              )}
              {btn('back', w.back, 'back', () => set(undo(s)))}
            </div>
            <div>
              {feet.map((i) =>
                btn(
                  'lift' + i,
                  i ? w.liftFish : w.liftSun,
                  'lift',
                  () => set(pickUp(s, i)),
                  cans[i],
                  i === light && loads(s)[lead] >= 0.86,
                ),
              )}
            </div>
          </>
        )}
      </div>
      <div className="tin-hint">
        <p role="status">{msg}</p>
        {hints.map((v) => (
          <p aria-hidden="true" key={v}>
            {v}
          </p>
        ))}
      </div>
    </section>
  );
}
