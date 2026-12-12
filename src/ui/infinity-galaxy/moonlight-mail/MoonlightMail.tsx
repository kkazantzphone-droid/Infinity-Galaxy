import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import { mailCopy } from './copy';
import { MailArt } from './MailArt';
import {
  arrowScale,
  fly,
  fromTip,
  launch,
  opening,
  play,
  resize,
  type Box,
  type Point,
} from './orbit';
import sky from './night-sky.webp';
import postOffice from './post-office.webp';
import blue from './star-box.webp';
import flower from './flower-box.webp';
import './mail.css';

const glyphs = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  north: 'M16 27V5m-8 8 8-8 8 8',
  south: 'M16 5v22m-8-8 8 8 8-8',
  shorter: 'M16 27V15m-5 5 5-5 5 5M3 7h8',
  longer: 'M18 28V4m-6 7 6-7 6 7M2 17h8m-4-4v8',
  hint: 'M4 23q4-16 20-13m-4-6 7 6-7 5M4 28h1',
  send: 'M3 9h26v17H3Zm0 1 13 10 13-10',
  step: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Z',
  again: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  next: 'M4 16h23m-8-8 8 8-8 8',
  chart: 'M3 6q7-3 13 2 6-5 13-2v20q-7-3-13 2-6-5-13-2ZM16 8v20',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
};
type Id = keyof typeof glyphs;
type E = PointerEvent<SVGSVGElement>;
type Drag = {
  id: number;
  start: Point;
  original: Point;
  moved: boolean;
};
const adjustKeys = {
  ArrowUp: 'north',
  ArrowDown: 'south',
  ArrowLeft: 'shorter',
  ArrowRight: 'longer',
} as const;
export function MoonlightMail({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(play, opening),
    [help, setHelp] = useState(false),
    [encore, setEncore] = useState<{ box: Box; frame: number } | null>(null);
  const scene = useRef<SVGSVGElement>(null),
    host = useRef<HTMLElement>(null),
    drag = useRef<Drag | null>(null);
  const ui = mailCopy(locale),
    motion = useStoryMotion();
  const aim = s.phase === 'aim',
    end = s.phase === 'chart',
    both = !!s.book.star && !!s.book.flower;
  const posted = s.run?.receipt === 'star' || s.run?.receipt === 'flower';
  const forecast = useMemo(() => (aim ? fly(s.push) : null), [aim, s.push]);
  const nextId = end
    ? 'watch-star'
    : s.phase === 'flying'
      ? 'step'
      : s.phase === 'landed'
        ? both
          ? 'chart'
          : posted
            ? 'next'
            : 'again'
        : null;
  useLayoutEffect(() => {
    if (nextId)
      host.current
        ?.querySelector<HTMLButtonElement>(
          '[data-mail-action="' + nextId + '"]',
        )
        ?.focus({ preventScroll: true });
    else scene.current?.focus({ preventScroll: true });
  }, [nextId, s.phase]);
  const replayBox = encore?.box,
    replayLength = replayBox ? s.book[replayBox]?.points.length : undefined;
  const replayRunning = !!(
    end &&
    encore &&
    replayLength &&
    encore.frame < replayLength - 1
  );
  useEffect(() => {
    if (!motion || (s.phase !== 'flying' && !replayRunning)) return;
    let last = performance.now(),
      raf = 0;
    function tick(now: number) {
      const by = Math.floor((now - last) / 26);
      if (by > 0) {
        last += by * 26;
        if (end && replayLength)
          setEncore((old) =>
            old && old.frame < replayLength - 1
              ? { ...old, frame: Math.min(replayLength - 1, old.frame + by) }
              : old,
          );
        else act({ type: 'step', by });
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [motion, s.phase, end, replayBox, replayLength, replayRunning]);
  const guideY =
    (s.book.star ? 1 : s.book.flower ? -1 : s.push.y > 0 ? 1 : -1) * 4.1;
  const hint =
    help || s.missed
      ? { x: launch.x, y: launch.y + guideY * arrowScale }
      : null;
  function adjust(id: 'north' | 'south' | 'shorter' | 'longer') {
    const speed = Math.hypot(s.push.x, s.push.y);
    const push =
      id === 'north' || id === 'south'
        ? { x: 0, y: speed * (id === 'north' ? -1 : 1) }
        : resize(s.push, speed + (id === 'longer' ? 1 : -1));
    act({ type: 'set', push });
  }
  function point(e: E) {
    const ctm = e.currentTarget.getScreenCTM();
    return ctm
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
      : null;
  }
  function down(e: E) {
    if (!aim || !e.isPrimary || e.button !== 0 || drag.current) return;
    const p = point(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (
      !p ||
      !scale ||
      Math.hypot(
        p.x - launch.x - s.push.x * arrowScale,
        p.y - launch.y - s.push.y * arrowScale,
      ) > Math.max(28, 23 / scale)
    )
      return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      start: p,
      original: s.push,
      moved: false,
    };
  }
  function move(e: E, finish: boolean) {
    const d = drag.current,
      p = point(e);
    if (!d || d.id !== e.pointerId || !p) return;
    d.moved ||=
      Math.hypot(p.x - d.start.x, p.y - d.start.y) *
        (e.currentTarget.getScreenCTM()?.a ?? 1) >=
      3;
    if (d.moved) {
      const push = fromTip({
        x: launch.x + d.original.x * arrowScale + p.x - d.start.x,
        y: launch.y + d.original.y * arrowScale + p.y - d.start.y,
      });
      act({ type: finish ? 'send' : 'set', push });
    }
    if (finish) drag.current = null;
  }
  function cancel(e: E) {
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      drag.current = null;
      if (d.moved) act({ type: 'set', push: d.original });
    }
  }
  function watch(box: Box) {
    const max = (s.book[box]?.points.length ?? 1) - 1;
    setEncore((old) =>
      old?.box === box && !motion && old.frame < max
        ? { box, frame: Math.min(max, old.frame + 12) }
        : { box, frame: 0 },
    );
  }
  const action = (id: Id, press: () => void, text = false, lead = false) => (
    <StoryButton
      key={id}
      press={press}
      data-mail-action={id}
      className={lead ? 'mail-lead' : undefined}
      title={ui[id]}
      aria-label={ui[id]}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={glyphs[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {text && <span>{ui[id]}</span>}
    </StoryButton>
  );
  const status = end
    ? ui.album
    : aim
      ? help
        ? ui.hintText
        : s.book.star || s.book.flower
          ? ui.oneLeft
          : ui.begin
      : s.phase === 'flying'
        ? ui.flying
        : both
          ? ui.done
          : s.repeated
            ? ui.repeated
            : s.run
              ? ui[s.run.receipt]
              : ui.begin;
  return (
    <section
      ref={host}
      className="nix-mail"
      data-story="moonlight-mail"
      data-moonlight-mail=""
      data-mail-phase={s.phase}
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
        {action('home', onHome)}
      </header>
      <div className="nix-stage">
        <img src={end ? postOffice : sky} alt="" draggable={false} />
        <svg
          data-mail-scene=""
          ref={scene}
          viewBox="0 0 600 400"
          role="group"
          aria-label={end ? ui.album : ui.sky}
          tabIndex={aim ? 0 : -1}
          onPointerDown={down}
          onPointerMove={(e) => move(e, false)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!aim) return;
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: 'send', push: s.push });
            } else if (Object.hasOwn(adjustKeys, e.key)) {
              e.preventDefault();
              adjust(adjustKeys[e.key as keyof typeof adjustKeys]);
            }
          }}
        >
          <MailArt s={s} hint={hint} forecast={forecast} replay={encore} />
        </svg>
      </div>
      <p
        className="nix-status"
        role="status"
        data-mail-receipt={s.phase === 'landed' ? '' : undefined}
        data-value={s.phase === 'landed' ? s.run?.receipt : undefined}
      >
        {status}
      </p>
      {aim && (
        <div className="nix-tools">
          {(['north', 'south', 'shorter', 'longer'] as const).map((id) =>
            action(id, () => adjust(id)),
          )}
          {action('hint', () => {
            setHelp(true);
            act({ type: 'set', push: { x: 0, y: guideY } });
          })}
        </div>
      )}
      <div className="nix-actions">
        {aim &&
          action('send', () => act({ type: 'send', push: s.push }), true, true)}
        {s.phase === 'flying' &&
          action('step', () => act({ type: 'step', by: 12 }), true, true)}
        {s.phase === 'landed' &&
          (both
            ? action('chart', () => act({ type: 'chart' }), true, true)
            : posted
              ? action(
                  'next',
                  () => {
                    setHelp(false);
                    act({ type: 'next' });
                  },
                  true,
                  true,
                )
              : action('again', () => act({ type: 'again' }), true, true))}
        {end && (
          <>
            {(['star', 'flower'] as const).map((box) => (
              <StoryButton
                key={box}
                data-mail-action={'watch-' + box}
                title={box === 'star' ? ui.watchStar : ui.watchFlower}
                aria-label={box === 'star' ? ui.watchStar : ui.watchFlower}
                press={() => watch(box)}
              >
                <img src={box === 'star' ? blue : flower} alt="" />
                <span aria-hidden="true">▷</span>
              </StoryButton>
            ))}
            {action(
              'replay',
              () => {
                setEncore(null);
                setHelp(false);
                act({ type: 'replay' });
              },
              true,
            )}
          </>
        )}
      </div>
    </section>
  );
}
