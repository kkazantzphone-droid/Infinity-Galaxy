import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent, PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { BowArt } from './BowArt';
import { skateCopy } from './copy';
import {
  grip,
  ink,
  laces,
  opening,
  target,
  tie,
  usable,
  type Lace,
  type Point,
} from './laces';
import bench from './bench.webp';
import rink from './rink.webp';
import skater from './skater.webp';
import './skate-bows.css';

type SymbolName =
  | 'home'
  | 'grip'
  | 'cross'
  | 'tuck'
  | 'snug'
  | 'loops'
  | 'skate'
  | 'replay'
  | 'beside';
const signs: Record<SymbolName, string> = {
  home: 'M2 7 11 3l10 4 9-4v22l-9 4-10-4-9 4ZM11 3v22M21 7v22',
  grip: 'M3 26q6-19 12-15t14-7',
  cross: 'm4 7 23 19M4 26 27 7m-8 1 8-1-2 8',
  tuck: 'M2 17q14-11 28 0M3 22q13 8 26-1M17 3q7 8-1 16m-3-7 3 7 7-3',
  snug: 'M15 16 3 11m3 7-3-7 8-1m6 6 12-5m-8-1 8 1-3 7',
  loops: 'M4 28Q24 4 9 5Q-4 9 22 21l6 7',
  skate:
    'M7 5h10l4 10 8 3v5H4v-8Zm-1 21a2 2 0 1 0 4 0 2 2 0 1 0-4 0Zm16 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z',
  replay: 'M5 19a11 11 0 1 1 5 7M4 10v10h10',
  beside: 'M3 15q8-9 17 0q-8 7-17 0M24 7v16m-4-4 4 4 4-4',
};
function Icon({ name, id }: { name: SymbolName; id?: Lace }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={signs[name]}
        fill="none"
        stroke={id ? ink[id] : 'currentColor'}
        strokeWidth={id ? 5 : 2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {id && (
        <path
          d={signs[name]}
          fill="none"
          stroke="#fff4d8"
          strokeWidth="2"
          strokeDasharray={id === 'berry' ? '3 5' : '0.2 4.5'}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
function Button({
  press,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { press: () => void }) {
  const t = useRef<number | null>(null);
  return (
    <button
      type="button"
      {...props}
      onTouchStart={(e) => {
        t.current =
          e.touches.length === 1 ? (e.touches[0]?.identifier ?? null) : null;
      }}
      onTouchCancel={() => {
        t.current = null;
      }}
      onTouchEnd={(e) => {
        const p = Array.from(e.changedTouches).find(
          (c) => c.identifier === t.current,
        );
        t.current = null;
        e.preventDefault();
        if (
          p &&
          !e.touches.length &&
          e.currentTarget.contains(
            document.elementFromPoint(p.clientX, p.clientY),
          )
        )
          press();
      }}
      onClick={press}
    />
  );
}
const allowMotion = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !document.querySelector('.infinity-galaxy[data-motion="off"]');
function observe(callback: () => void) {
  const q = window.matchMedia('(prefers-reduced-motion: reduce)'),
    host = document.querySelector('.infinity-galaxy[data-motion]'),
    o = new MutationObserver(callback);
  q.addEventListener('change', callback);
  if (host)
    o.observe(host, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    q.removeEventListener('change', callback);
    o.disconnect();
  };
}
type Hold = { id: Lace; p: Point };
export function SkateBows({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const ui = skateCopy(locale),
    [s, dispatch] = useReducer(tie, opening);
  const [pull, setPull] = useState<Hold | null>(null),
    [travel, setTravel] = useState(0),
    [ride, setRide] = useState(0);
  const group = useRef<SVGGElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    root = useRef<HTMLElement>(null);
  const contact = useRef<{
      pointer: number;
      id: Lace;
      start: Point;
      held: boolean;
    } | null>(null),
    anim = useRef<number | null>(null),
    virtual = useRef<Point | null>(null);
  const motion = useSyncExternalStore(observe, allowMotion, () => false),
    ending = s.phase === 'rink',
    ready = s.phase === 'ready',
    active = !ending && !ready;
  const inGap = s.phase === 'tuck' || s.phase === 'loop-tuck',
    message = s.miss ? (inGap ? ui.gap : ui.miss) : ui[s.phase];
  const icon =
    s.phase === 'cross' || s.phase === 'loop-cross'
      ? 'cross'
      : inGap
        ? 'tuck'
        : s.phase === 'loops'
          ? 'loops'
          : 'snug';
  useEffect(
    () => () => {
      if (anim.current !== null) cancelAnimationFrame(anim.current);
    },
    [],
  );
  useLayoutEffect(() => {
    if (s.phase === 'rink' || s === opening) heading.current?.focus();
    else if (s.phase === 'ready')
      root.current
        ?.querySelector<HTMLButtonElement>('[data-skate-action="skate"]')
        ?.focus();
    else if (
      document.activeElement === document.body ||
      document.activeElement?.matches('button:disabled')
    )
      root.current
        ?.querySelector<HTMLButtonElement>('[data-skate-action="move"]')
        ?.focus();
  }, [s]);
  useEffect(() => {
    if (!ending || !motion) return;
    let frame: number, start: number | undefined;
    function roll(t: number) {
      start ??= t;
      const f = Math.min(1, (t - start) / 2500);
      setTravel(f);
      if (f < 1) frame = requestAnimationFrame(roll);
    }
    frame = requestAnimationFrame(roll);
    return () => cancelAnimationFrame(frame);
  }, [ending, motion, ride]);
  function coordinates(e: PointerEvent<SVGSVGElement>): Point | null {
    const m = group.current?.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function change(id: Lace) {
    virtual.current = null;
    setPull(null);
    if (anim.current === null) dispatch({ type: 'select', id });
  }
  function place(id: Lace, p: Point) {
    virtual.current = null;
    setPull(null);
    dispatch({ type: 'place', id, point: p });
  }
  function shortcut(beside = false) {
    if (!active || anim.current !== null || contact.current) return;
    const id = s.selected,
      a = grip(s, id),
      t = target(s, id),
      b = beside ? { x: t.x + (id === 'berry' ? -52 : 52), y: t.y - 4 } : t;
    if (!motion) {
      place(id, b);
      return;
    }
    let start: number | undefined;
    function walk(time: number) {
      start ??= time;
      const f = Math.min(1, (time - start) / 310);
      setPull({
        id,
        p: {
          x: a.x + (b.x - a.x) * f,
          y: a.y + (b.y - a.y) * f - Math.sin(Math.PI * f) * 12,
        },
      });
      if (f < 1) anim.current = requestAnimationFrame(walk);
      else {
        anim.current = null;
        place(id, b);
      }
    }
    anim.current = requestAnimationFrame(walk);
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (
      !active ||
      e.button !== 0 ||
      !e.isPrimary ||
      contact.current ||
      anim.current !== null
    )
      return;
    const p = coordinates(e),
      m = group.current?.getScreenCTM();
    if (!p || !m) return;
    const options = laces
      .filter((id) => usable(s, id))
      .map((id) => {
        const g = grip(s, id);
        return { id, dist: Math.hypot((p.x - g.x) * m.a, (p.y - g.y) * m.d) };
      })
      .sort((a, b) => a.dist - b.dist);
    const nearest = options[0],
      held = !!nearest && nearest.dist <= Math.max(22, 16 * Math.abs(m.a)),
      id = held && nearest ? nearest.id : s.selected;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    virtual.current = null;
    contact.current = { id, pointer: e.pointerId, start: p, held };
    if (held) {
      dispatch({ type: 'select', id });
      setPull({ id, p: grip(s, id) });
    }
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = contact.current,
      p = coordinates(e);
    if (!p || g?.pointer !== e.pointerId || !g.held) return;
    setPull({ id: g.id, p });
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = contact.current,
      p = coordinates(e);
    if (!p || !g || g.pointer !== e.pointerId) return;
    contact.current = null;
    setPull(null);
    if (!g.held || Math.hypot(p.x - g.start.x, p.y - g.start.y) > 7)
      place(g.id, p);
  }
  function key(e: KeyboardEvent<SVGSVGElement>) {
    if (!active || anim.current !== null || e.altKey || e.ctrlKey || e.metaKey)
      return;
    const p = virtual.current ?? grip(s, s.selected),
      directions: Record<string, Point> = {
        ArrowLeft: { x: -12, y: 0 },
        ArrowRight: { x: 12, y: 0 },
        ArrowUp: { x: 0, y: -12 },
        ArrowDown: { x: 0, y: 12 },
      };
    const d = directions[e.key];
    if (d) {
      const next = {
        x: Math.max(-138, Math.min(138, p.x + d.x)),
        y: Math.max(-116, Math.min(94, p.y + d.y)),
      };
      virtual.current = next;
      setPull({ id: s.selected, p: next });
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (!e.repeat) {
        if (virtual.current) place(s.selected, virtual.current);
        else shortcut();
      }
    } else return;
    e.preventDefault();
  }
  function glide() {
    if (motion) {
      setTravel(0);
      setRide((v) => v + 1);
    } else setTravel((v) => (v >= 1 ? 0 : Math.min(1, v + 0.25)));
  }
  function skate() {
    setTravel(0);
    dispatch({ type: 'skate' });
  }
  return (
    <section
      ref={root}
      className="skate-bows"
      data-skate-bows=""
      data-skate-phase={s.phase}
      data-skate-base-over={s.base ?? ''}
      data-skate-loop-over={s.over ?? ''}
      data-skate-miss={s.miss}
      data-skate-selected={s.selected}
      data-skate-roll={travel}
    >
      <header className="skate-head">
        <h2 tabIndex={-1} ref={heading}>
          {ending ? ui.ending : ui.title}
        </h2>
        <Button
          data-skate-action="home"
          aria-label={ui.home}
          title={ui.home}
          press={onHome}
        >
          <Icon name="home" />
        </Button>
      </header>
      <div className="skate-picture">
        <img
          data-skate-art=""
          src={ending ? rink : bench}
          alt=""
          draggable={false}
        />
        <svg
          data-skate-scene=""
          viewBox="0 0 600 400"
          tabIndex={active ? 0 : -1}
          aria-label={ui.field}
          role="group"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => {
            contact.current = null;
            setPull(null);
          }}
          onLostPointerCapture={() => {
            contact.current = null;
          }}
          onKeyDown={key}
        >
          {ending ? (
            <g
              data-skate-skater=""
              transform={
                'translate(' +
                (20 + travel * 204) +
                ' ' +
                (34 - 6 * Math.sin(travel * Math.PI)) +
                ') scale(.89)'
              }
            >
              <ellipse
                cx="149"
                cy="383"
                rx="113"
                ry="8"
                fill="#334049"
                opacity=".21"
              />
              <image
                href={skater}
                width="393"
                height="400"
                data-skate-rider=""
              />
              {[
                { x: 44, y: 376 },
                { x: 98, y: 371 },
              ].map((hub) => (
                <g
                  key={hub.x}
                  data-skate-wheel=""
                  transform={
                    'translate(' +
                    hub.x +
                    ' ' +
                    hub.y +
                    ') rotate(' +
                    travel * 760 +
                    ')'
                  }
                >
                  <path
                    d="M-5 0H5M0 -5V5"
                    stroke="#f8d57d"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <circle r="1.7" fill="#5a5552" />
                </g>
              ))}
              <g
                data-skate-laces=""
                ref={group}
                transform="translate(286.25 212.4) scale(.546 .57)"
              >
                <BowArt s={s} pull={null} working={false} />
              </g>
            </g>
          ) : (
            <g
              data-skate-laces=""
              ref={group}
              transform="translate(337.5 159) scale(1.34 .8)"
            >
              <BowArt s={s} pull={pull} working={true} />
            </g>
          )}
        </svg>
      </div>
      <div className="skate-message">
        <p aria-live="polite">{message}</p>
        {(ending
          ? [ui.rink]
          : [
              ui.cross,
              ui.tuck,
              ui.snug,
              ui.loops,
              ui['loop-cross'],
              ui['loop-tuck'],
              ui.pull,
              ui.ready,
              ui.miss,
              ui.gap,
            ]
        ).map((text) => (
          <p aria-hidden="true" key={text}>
            {text}
          </p>
        ))}
      </div>
      <div className="skate-controls">
        {active ? (
          <>
            <div className="skate-selectors">
              {laces.map((id) => (
                <Button
                  data-skate-select={id}
                  key={id}
                  disabled={!usable(s, id)}
                  aria-pressed={s.selected === id}
                  aria-label={ui[id]}
                  title={ui[id]}
                  press={() => change(id)}
                >
                  <Icon name="grip" id={id} />
                </Button>
              ))}
            </div>
            <Button
              data-skate-action="move"
              className="skate-primary"
              press={() => shortcut()}
            >
              <Icon name={icon} />
              <span>{ui.move}</span>
            </Button>
            {inGap && (
              <Button
                data-skate-action="beside"
                title={ui.around}
                aria-label={ui.around}
                press={() => shortcut(true)}
              >
                <Icon name="beside" />
              </Button>
            )}
          </>
        ) : ready ? (
          <Button
            data-skate-action="skate"
            className="skate-primary"
            press={skate}
          >
            <Icon name="skate" />
            {ui.skate}
          </Button>
        ) : (
          <>
            <Button
              data-skate-action="glide"
              className="skate-primary"
              press={glide}
            >
              <Icon name="skate" />
              {ui.skate}
            </Button>
            <Button
              data-skate-action="replay"
              press={() => dispatch({ type: 'replay' })}
            >
              <Icon name="replay" />
              {ui.replay}
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
