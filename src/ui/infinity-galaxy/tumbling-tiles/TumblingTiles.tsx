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
import { tilesCopy } from './copy';
import { Face, TileShelf } from './TileShelf';
import {
  motif,
  opening,
  play,
  screenX,
  seeds,
  shelfY,
  type Shelf,
} from './fall';
import workshop from './workshop.webp';
import village from './village.webp';
import './tiles.css';
const icons = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  left: 'M28 16H5m8-8-8 8 8 8',
  right: 'M4 16h23m-8-8 8 8-8 8',
  tip: 'm5 7 6-1 4 21-6 1Zm10-1q8-1 11 8m-6-2 6 3 2-7',
  step: 'm4 8 10 8L4 24Zm12 0 10 8-10 8Z',
  stand: 'M13 8h7v19h-7Zm-3 15-6-2 3-9m-4 2 4-4 3 5',
  next: 'M4 16h23m-8-8 8 8-8 8',
  show: 'M3 28v-9a13 13 0 0 1 26 0v9m-19 0v-9a6 6 0 0 1 12 0v9M2 28h10m8 0h10',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  hint: 'm4 20 4-2 4 10-4 2Zm14-14h7v22h-7ZM5 8h8m-4-4 4 4-4 4',
  sun: 'M5 28V4q7-4 13 0t9 0l-3 7 3 5q-7 4-13 0-5-2-9 0M15 7a3 3 0 1 0 .1 0',
  moon: 'M5 28V4q7-4 13 0t9 0l-3 7 3 5q-7 4-13 0-5-2-9 0M17 6a4 4 0 1 0 3 7 5 5 0 0 1-3-7Z',
};
type Id = keyof typeof icons;
type Drag = { id: number; i: number; x: number; u: number; oldIndex: number };
type E = PointerEvent<SVGSVGElement>;
function Mark({ icon }: { icon: Id }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={icons[icon]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function TumblingTiles({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, act] = useReducer(play, opening),
    [encore, setEncore] = useState<{ shelf: Shelf; frame: number } | null>(
      null,
    );
  const scene = useRef<SVGSVGElement>(null),
    host = useRef<HTMLElement>(null),
    drag = useRef<Drag | null>(null);
  const ui = tilesCopy(locale),
    motion = useStoryMotion(),
    end = s.phase === 'village',
    edit = s.phase === 'arrange',
    config = seeds[s.shelf];
  const both = !!s.earned.sun && !!s.earned.moon;
  const nextId = end
    ? 'watch-sun'
    : s.phase === 'falling'
      ? 'step'
      : s.phase === 'rest'
        ? s.run?.flag
          ? both
            ? 'show'
            : 'next'
          : 'stand'
        : null;
  useLayoutEffect(() => {
    if (nextId)
      host.current
        ?.querySelector<HTMLButtonElement>(
          '[data-tiles-action="' + nextId + '"]',
        )
        ?.focus({ preventScroll: true });
    else scene.current?.focus({ preventScroll: true });
  }, [nextId, s.phase]);
  const replayShelf = encore?.shelf,
    limit = replayShelf ? (s.earned[replayShelf]?.frames.length ?? 1) - 1 : 0;
  const playing = !!(end && encore && encore.frame < limit);
  useEffect(() => {
    if (!motion || (!playing && s.phase !== 'falling')) return;
    let last = performance.now(),
      raf = 0;
    function tick(now: number) {
      const by = Math.floor((now - last) / 22);
      if (by > 0) {
        last += by * 22;
        if (playing)
          setEncore((old) =>
            old ? { ...old, frame: Math.min(limit, old.frame + by) } : old,
          );
        else act({ type: 'step', by });
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [motion, playing, s.phase, limit, replayShelf]);
  function nudge(side: 'left' | 'right') {
    const u = s.places[s.shelf][s.selected] ?? 0;
    act({
      type: 'move',
      index: s.selected,
      u: u + 8 * (side === 'right' ? 1 : -1) * (s.shelf === 'sun' ? 1 : -1),
    });
  }
  function position(e: E) {
    const ctm = e.currentTarget.getScreenCTM();
    return ctm
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
      : null;
  }
  function down(e: E) {
    if (!edit || !e.isPrimary || e.button !== 0 || drag.current) return;
    const p = position(e),
      scale = e.currentTarget.getScreenCTM()?.a;
    if (!p || !scale) return;
    const near = [0, ...config.loose]
      .map((i) => {
        const u = s.places[s.shelf][i] ?? 0,
          dx = p.x - screenX(s.shelf, u),
          h = config.heights[i] ?? 50;
        const dy = Math.max(0, shelfY - h - 19 - p.y, p.y - shelfY);
        return { i, u, dist: Math.hypot(dx, dy) };
      })
      .sort((a, b) => a.dist - b.dist)[0];
    if (!near || near.dist > Math.max(20, 22 / scale)) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      id: e.pointerId,
      i: near.i,
      u: near.u,
      x: p.x,
      oldIndex: s.selected,
    };
    if (near.i !== 0) act({ type: 'pick', index: near.i });
  }
  function move(e: E, finish: boolean) {
    const d = drag.current,
      p = position(e);
    if (!d || e.pointerId !== d.id || !p) return;
    if (d.i === 0) {
      if (finish) {
        drag.current = null;
        const side = s.shelf === 'sun' ? 1 : -1;
        const offset = (p.x - screenX(s.shelf, d.u)) * side;
        const reach = 22 / (e.currentTarget.getScreenCTM()?.a ?? 1);
        const height = config.heights[0] ?? 48;
        if (
          offset >= -reach &&
          offset <= reach + height &&
          p.y >= shelfY - height - reach &&
          p.y <= shelfY + reach
        )
          act({ type: 'tip' });
      }
      return;
    }
    act({
      type: 'move',
      index: d.i,
      u: d.u + (p.x - d.x) * (s.shelf === 'sun' ? 1 : -1),
    });
    if (finish) drag.current = null;
  }
  function cancel(e: E) {
    const d = drag.current;
    if (d && d.id === e.pointerId) {
      drag.current = null;
      if (d.i === 0) return;
      act({ type: 'move', index: d.i, u: d.u });
      act({ type: 'pick', index: d.oldIndex });
    }
  }
  function watch(shelf: Shelf) {
    const last = (s.earned[shelf]?.frames.length ?? 1) - 1;
    setEncore((old) =>
      old?.shelf === shelf && !motion && old.frame < last
        ? { shelf, frame: Math.min(last, old.frame + 12) }
        : { shelf, frame: 0 },
    );
  }
  const action = (id: Id, press: () => void, text = false, lead = false) => (
    <StoryButton
      key={id}
      data-tiles-action={id}
      press={press}
      className={lead ? 'tiles-lead' : undefined}
      title={ui[id]}
      aria-label={ui[id]}
    >
      <Mark icon={id} />
      {text && <span>{ui[id]}</span>}
    </StoryButton>
  );
  const status = end
    ? ui.village
    : edit
      ? s.cue
        ? ui.repair
        : s.shelf === 'sun'
          ? ui.begin
          : ui.moonBegin
      : s.phase === 'falling'
        ? ui.falling
        : both
          ? ui.ready
          : s.run?.flag
            ? s.shelf === 'sun'
              ? ui.sunWin
              : ui.moonWin
            : ui.gap;
  const frame = s.run?.frames[s.frame];
  return (
    <section
      ref={host}
      data-tumbling-tiles=""
      data-tiles-phase={s.phase}
      data-tiles-shelf={s.shelf}
      data-tiles-result={
        s.phase === 'rest' ? (s.run?.flag ? 'flag' : 'gap') : undefined
      }
      data-tiles-reached={frame?.reached}
      className="poppy-tiles"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          onHome();
        }
      }}
    >
      <header>
        <h2>{end ? ui.end : ui.title}</h2>
        {action('home', onHome)}
      </header>
      <div className="poppy-stage">
        <img src={end ? village : workshop} alt="" draggable={false} />
        <svg
          viewBox="0 0 620 365"
          ref={scene}
          data-tiles-scene=""
          tabIndex={edit ? 0 : -1}
          role="group"
          aria-label={end ? ui.village : ui.scene}
          onPointerDown={down}
          onPointerMove={(e) => move(e, false)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onKeyDown={(e) => {
            if (!edit) return;
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault();
              nudge(e.key === 'ArrowLeft' ? 'left' : 'right');
            }
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              act({ type: 'tip' });
            }
          }}
        >
          {end ? (
            (['sun', 'moon'] as const).map((shelf) => {
              const run = s.earned[shelf];
              if (!run) return null;
              const f =
                encore?.shelf === shelf ? encore.frame : run.frames.length - 1;
              return (
                <g
                  key={shelf}
                  transform={
                    'translate(78 ' +
                    (shelf === 'sun' ? -19 : 90) +
                    ') scale(.76)'
                  }
                >
                  <TileShelf
                    shelf={shelf}
                    positions={run.places}
                    frame={run.frames[f]}
                    selected={-1}
                    guide={false}
                    arranging={false}
                    keepsake={run}
                  />
                </g>
              );
            })
          ) : (
            <TileShelf
              shelf={s.shelf}
              positions={s.places[s.shelf]}
              frame={frame}
              selected={s.selected}
              guide={s.cue}
              arranging={edit}
            />
          )}
        </svg>
      </div>
      <p className="poppy-status" role="status">
        {status}
      </p>
      {edit && (
        <div className="poppy-tools">
          <div>
            {(['sun', 'moon'] as const).map((shelf) => (
              <StoryButton
                key={shelf}
                data-tiles-action={shelf}
                aria-label={ui[shelf]}
                title={ui[shelf]}
                aria-pressed={s.shelf === shelf}
                disabled={!!s.earned[shelf]}
                press={() => act({ type: 'shelf', shelf })}
              >
                <Mark icon={shelf} />
              </StoryButton>
            ))}
          </div>
          <div>
            {action('left', () => nudge('left'))}
            {config.loose.map((i) => {
              const label = ui[motif(i)];
              return (
                <StoryButton
                  key={i}
                  data-tiles-pick={i}
                  aria-pressed={s.selected === i}
                  aria-label={label}
                  title={label}
                  press={() => act({ type: 'pick', index: i })}
                >
                  <Face index={i} />
                </StoryButton>
              );
            })}
            {action('right', () => nudge('right'))}
          </div>
          {action('hint', () => act({ type: 'hint' }))}
        </div>
      )}
      <div className="poppy-actions">
        {edit ? (
          action('tip', () => act({ type: 'tip' }), true, true)
        ) : s.phase === 'falling' ? (
          action('step', () => act({ type: 'step', by: 12 }), true, true)
        ) : s.phase === 'rest' ? (
          both ? (
            action('show', () => act({ type: 'show' }), true, true)
          ) : s.run?.flag ? (
            action('next', () => act({ type: 'next' }), true, true)
          ) : (
            action('stand', () => act({ type: 'stand' }), true, true)
          )
        ) : (
          <>
            {(['sun', 'moon'] as const).map((shelf) => (
              <StoryButton
                key={shelf}
                data-tiles-action={'watch-' + shelf}
                aria-label={shelf === 'sun' ? ui.watchSun : ui.watchMoon}
                title={shelf === 'sun' ? ui.watchSun : ui.watchMoon}
                press={() => watch(shelf)}
              >
                <Mark icon={shelf} />
                <span aria-hidden="true">▷</span>
              </StoryButton>
            ))}
            {action(
              'replay',
              () => {
                setEncore(null);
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
