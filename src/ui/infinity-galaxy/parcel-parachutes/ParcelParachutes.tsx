import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { Canopy, Field, Keepsake } from './SkyArt';
import {
  clamp,
  dropped,
  fly,
  initialFrame,
  landing,
  last,
  meadows,
  start,
  type Meadow,
} from './fall';
import { parachuteCopy } from './copy';
import daisies from './daisies.webp';
import bluebells from './bluebells.webp';
import picnic from './picnic.webp';
import './parachutes.css';
const paths = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  left: 'M28 16H5m9-9-9 9 9 9',
  right: 'M4 16h23m-9-9 9 9-9 9',
  release: 'M5 6h22M8 11l8 3 8-3v11l-8 4-8-4Zm8 3v12',
  open: 'M11 14a7 7 0 1 1 9 0m-4-3v16m-6-6 6 6 6-6',
  step: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Z',
  auto: 'm8 4 19 12L8 28Z',
  pause: 'M10 6v20m12-20v20',
  again: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 26l4-16h18l4 16ZM7 10l9-7 9 7',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  playDaisies: 'M2 23q4-11 13-9 0-8 7-7 8 2 3 9l5 4-4 2Q12 28 2 23Z',
  playBluebells: 'M3 24q1-12 9-12 6-9 11-2l6 1-6 4q-5 12-14 8l-5 4',
};
type Tool = keyof typeof paths | 'coral' | 'teal';
type E = PointerEvent<SVGSVGElement>;
type Grip = {
  id: number;
  part: string;
  x: number;
  y: number;
  start: number;
  moved: boolean;
};
const hints = [
  'setup',
  'packed',
  'opening',
  'floating',
  'moss',
  'driftLeft',
  'driftRight',
  'delivered',
  'picnic',
] as const;
export function ParcelParachutes({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(fly, undefined, () => start()),
    [pull, setPull] = useState(0);
  const ref = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    motion = useStoryMotion(),
    ui = parachuteCopy(locale);
  const setup = s.phase === 'setup',
    fall = s.phase === 'fall',
    end = s.phase === 'picnic',
    landed = s.phase === 'landed',
    packed = s.flight.opened === null,
    ok = s.result === 'delivered';
  const f = setup ? initialFrame(s.x) : last(s.flight),
    flight = setup ? dropped(s.x, s.cloth) : s.flight;
  useEffect(() => {
    if (!s.auto || !motion) return;
    let prev = performance.now();
    const tick = window.setInterval(() => {
      const now = performance.now(),
        count = Math.min(9, Math.floor((now - prev) * 0.06));
      if (!count) return;
      if (grip.current || document.hidden) {
        prev = now;
        return;
      }
      prev += (count * 1000) / 60;
      act({ type: 'step', count });
    }, 24);
    return () => window.clearInterval(tick);
  }, [s.auto, motion]);
  const next = setup
    ? 'release'
    : fall
      ? packed
        ? 'open'
        : 'step'
      : landed
        ? ok
          ? s.who === 'daisies'
            ? 'next'
            : 'show'
          : 'again'
        : 'play-daisies';
  useLayoutEffect(() => {
    ref.current
      ?.querySelector<HTMLButtonElement>('[data-para-action="' + next + '"]')
      ?.focus({ preventScroll: true });
  }, [next, s.who]);
  function local(e: E) {
    const basis = e.currentTarget.getScreenCTM();
    if (!basis) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      basis.inverse(),
    );
    return { x: p.x, y: p.y };
  }
  function pick(el: Element | null) {
    const d = el?.closest<SVGElement>(
      '[data-para-part],[data-para-keepsake]',
    )?.dataset;
    return d?.paraPart ?? d?.paraKeepsake ?? '';
  }
  function down(e: E) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const part = pick(e.target as Element);
    if (!part) return;
    const p = local(e);
    grip.current = {
      id: e.pointerId,
      part,
      x: p.x,
      y: p.y,
      start: s.x,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function track(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = local(e);
    g.moved ||= Math.hypot(p.x - g.x, p.y - g.y) > 5;
    if (g.moved && g.part === 'parcel')
      act({ type: 'place', x: g.start + p.x - g.x });
    if (g.part === 'ring') setPull(clamp(p.y - g.y, 0, 31));
  }
  function cancel(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    grip.current = null;
    setPull(0);
    if (g.moved && g.part === 'parcel') act({ type: 'place', x: g.start });
  }
  function play(who: Meadow) {
    act({ type: 'play', who });
    if (motion) act({ type: 'auto', on: true });
  }
  function release(e: E) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    track(e);
    const p = local(e);
    grip.current = null;
    setPull(0);
    const same =
        pick(document.elementFromPoint(e.clientX, e.clientY)) === g.part,
      inside = p.x >= 0 && p.x <= 620 && p.y >= 0 && p.y <= 365;
    if (!inside) {
      if (g.part === 'parcel') act({ type: 'place', x: g.start });
      return;
    }
    if (g.part === 'parcel' && !g.moved && same) act({ type: 'release' });
    if (
      g.part === 'ring' &&
      ((!g.moved && same) || (p.y - g.y >= 12 && Math.abs(p.x - g.x) <= 41))
    )
      act({ type: 'open' });
    if (!g.moved && same && (g.part === 'daisies' || g.part === 'bluebells'))
      play(g.part);
  }
  function button(
    id: Tool,
    fn: () => void,
    text = false,
    lead = false,
    pressed?: boolean,
  ) {
    const label = id === 'auto' ? (s.auto ? ui.pause : ui.autoplay) : ui[id],
      key =
        id === 'playDaisies'
          ? 'play-daisies'
          : id === 'playBluebells'
            ? 'play-bluebells'
            : id;
    return (
      <StoryButton
        key={id}
        data-para-action={key}
        aria-label={label}
        aria-pressed={pressed}
        title={label}
        className={lead ? 'para-lead' : undefined}
        press={fn}
      >
        <svg
          viewBox={
            id === 'coral' || id === 'teal' ? '-20 -15 40 30' : '0 0 32 32'
          }
          aria-hidden="true"
        >
          {id === 'coral' || id === 'teal' ? (
            <Canopy cloth={id} />
          ) : (
            <path
              d={paths[id === 'auto' && s.auto ? 'pause' : id]}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        {text && <span>{label}</span>}
      </StoryButton>
    );
  }
  const hint = end
    ? 'picnic'
    : setup
      ? 'setup'
      : landed
        ? ok
          ? 'delivered'
          : s.result === 'moss'
            ? 'moss'
            : f.x > landing(s.who).x
              ? 'driftLeft'
              : 'driftRight'
        : packed
          ? 'packed'
          : f.fill < 0.94
            ? 'opening'
            : 'floating';
  return (
    <section
      className="zoya-parcels"
      ref={ref}
      data-parcel-parachutes=""
      data-para-phase={s.phase}
      data-para-meadow={s.who}
      data-para-x={f.x}
      data-para-y={f.y}
      data-para-start={s.x}
      data-para-vy={f.vy}
      data-para-vx={f.vx}
      data-para-fill={f.fill}
      data-para-opened={flight.opened ?? ''}
      data-para-cloth={s.cloth}
      data-para-frame={flight.frames.length - 1}
      data-para-auto={s.auto && motion}
      data-para-result={s.result ?? ''}
      data-para-replaying={s.replaying ?? ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{end ? ui.ending : ui.title}</h2>
        {button('home', onHome)}
      </header>
      <div className="para-stage">
        <img
          src={end ? picnic : s.who === 'daisies' ? daisies : bluebells}
          alt=""
          draggable={false}
        />
        <svg
          viewBox="0 0 620 365"
          role="group"
          data-para-scene=""
          aria-label={end ? ui.picnic : ui[s.who] + '. ' + ui.scene}
          tabIndex={setup || fall ? 0 : -1}
          onPointerDown={down}
          onPointerMove={track}
          onPointerUp={release}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (setup && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
              e.preventDefault();
              act({
                type: 'place',
                x: s.x + (e.key === 'ArrowRight' ? 24 : -24),
              });
            }
            if ((setup || fall) && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              if (setup) act({ type: 'release' });
              else if (packed) act({ type: 'open' });
              else act({ type: 'step', count: 24 });
            }
          }}
        >
          {end ? (
            meadows.map((who) => {
              const run = s.kept[who];
              return run ? (
                <Keepsake
                  key={who}
                  who={who}
                  flight={run}
                  cursor={s.cursors[who]}
                  playing={s.replaying === who}
                />
              ) : null;
            })
          ) : (
            <Field
              who={s.who}
              f={f}
              flight={flight}
              setup={setup}
              fall={fall}
              pull={pull}
              success={ok}
            />
          )}
        </svg>
      </div>
      <div className="para-status">
        {hints.map((n) => (
          <span key={n} aria-hidden="true">
            {ui[n]}
          </span>
        ))}
        <p role="status">{ui[hint]}</p>
      </div>
      {setup && (
        <div className="para-row">
          {button('left', () => act({ type: 'place', x: s.x - 24 }))}
          {button('right', () => act({ type: 'place', x: s.x + 24 }))}
          {(['coral', 'teal'] as const).map((cloth) =>
            button(
              cloth,
              () => act({ type: 'cloth', cloth }),
              false,
              false,
              s.cloth === cloth,
            ),
          )}
          {button('release', () => act({ type: 'release' }), true, true)}
        </div>
      )}
      {fall && (
        <div className="para-row">
          {packed && button('open', () => act({ type: 'open' }), true, true)}
          {button(
            'step',
            () => act({ type: 'step', count: 24 }),
            true,
            !packed,
          )}
          {motion &&
            button(
              'auto',
              () => act({ type: 'auto', on: !s.auto }),
              true,
              false,
              s.auto,
            )}
        </div>
      )}
      {landed && (
        <div className="para-row">
          {button('again', () => act({ type: 'again' }), true, !ok)}
          {ok &&
            (s.who === 'daisies'
              ? button('next', () => act({ type: 'next' }), true, true)
              : button('show', () => act({ type: 'show' }), true, true))}
        </div>
      )}
      {end && (
        <div className="para-row">
          {button(
            'playDaisies',
            () => play('daisies'),
            true,
            s.replaying === 'daisies',
          )}
          {button(
            'playBluebells',
            () => play('bluebells'),
            true,
            s.replaying === 'bluebells',
          )}
          {s.replaying &&
            button('step', () => act({ type: 'step', count: 24 }), true, true)}
          {button('replay', () => act({ type: 'replay' }), true)}
        </div>
      )}
    </section>
  );
}
