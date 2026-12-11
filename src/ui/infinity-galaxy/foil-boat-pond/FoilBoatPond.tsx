import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { foilBoatCopy } from './copy';
import { Dock, FairBoats, Toy, Vessel } from './BoatArt';
import {
  choose,
  floatAt,
  foldAngle,
  invited,
  launch,
  lift,
  passengers,
  sail,
  seat,
  shape,
  start,
  type Note,
  type Passenger,
  type Pond,
  type Side,
} from './hull';
import { pictures } from './pictures';
import pondPicture from './pond.webp';
import fairPicture from './fair.webp';
import './pond.css';
type Position = { x: number; y: number };
type Drag = {
  id: number;
  kind: 'rim' | 'toy' | 'boat';
  part: string;
  at: Position;
  original: Pond;
  moved: boolean;
};
type E = PointerEvent<SVGSVGElement>;
const zoom = 1.48;
const x0 = 308,
  waterY = 222;
const notes: Note[] = [
  'start',
  'shaped',
  'aboard',
  'shore',
  'floating',
  'flood',
  'rescued',
  'guests',
  'launchFirst',
  'second',
  'fair',
];
const icons = {
  home: 'M3 7l8-4 9 4 9-4v22l-9 4-9-4-8 4ZM11 3v22M20 7v22',
  launch: 'M3 17h26l-6 7H9Zm13-14v11m-5-5 5 5 5-5M4 28q4-3 8 0t8 0 8 0',
  lift: 'M3 19h26l-6 7H9Zm13-4V3m-6 5 6-5 6 5',
  sail: 'M3 20h23l-5 6H8Zm11-3V4l8 9h-8m9-7h6l-3-3m3 3-3 3',
  replay: 'M5 15a11 11 0 1 1 2 9M4 5v11h10',
  up: 'm4 10 5 14h18m-15-9V4l-4 4m4-4 4 4',
  down: 'm4 10 5 14h18m-15-19v12l-4-4m4 4 4-4',
};
function Icon({
  name,
  reverse = false,
}: {
  name: keyof typeof icons;
  reverse?: boolean;
}) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        transform={reverse ? 'translate(32 0) scale(-1 1)' : undefined}
        d={icons[name]}
        stroke="currentColor"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.5"
      />
    </svg>
  );
}
function pos(e: E) {
  const c = e.currentTarget.getScreenCTM();
  if (!c) return { x: 0, y: 0 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(c.inverse());
  return { x: p.x, y: p.y };
}
function part(el: Element | null) {
  const d = el?.closest<SVGElement>(
    '[data-foil-rim],[data-foil-toy],[data-foil-seated],[data-foil-made]',
  )?.dataset;
  if (d?.foilRim) return { kind: 'rim' as const, part: d.foilRim };
  if (d?.foilMade) return { kind: 'boat' as const, part: d.foilMade };
  const toy = d?.foilToy ?? d?.foilSeated;
  return toy ? { kind: 'toy' as const, part: toy } : null;
}
const isToy = (x: string): x is Passenger => passengers.some((v) => v === x);
export function FoilBoatPond({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [carry, setCarry] = useState<{ id: Passenger; p: Position } | null>(null);
  const ref = useRef<HTMLElement>(null),
    drag = useRef<Drag | null>(null),
    ui = foilBoatCopy(locale),
    end = s.phase === 'fair';
  const water = floatAt(s.hull, s.cargo),
    floating = s.phase === 'afloat' || s.phase === 'flooded',
    wet = s.phase === 'flooded';
  const shownDepth =
      water.draft + (wet ? Math.min(17, water.watervolume / 160) : 0),
    baseY = floating ? waterY + shownDepth * zoom : 231;
  const focus = end
    ? 'reeds'
    : wet
      ? 'lift'
      : s.phase === 'afloat'
        ? 'sail'
        : 'left-up';
  useLayoutEffect(() => {
    ref.current
      ?.querySelector<HTMLButtonElement>('[data-foil-action="' + focus + '"]')
      ?.focus({ preventScroll: true });
  }, [focus]);
  function down(e: E) {
    const hit = part(e.target as Element);
    if (!hit || drag.current || !e.isPrimary || e.button !== 0) return;
    drag.current = {
      id: e.pointerId,
      ...hit,
      at: pos(e),
      original: s,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    g.moved ||= Math.hypot(p.x - g.at.x, p.y - g.at.y) > 3;
    if (!g.moved) return;
    if (g.kind === 'rim' && (g.part === 'left' || g.part === 'right')) {
      const side = g.part;
      set((old) =>
        shape(
          old,
          side,
          foldAngle(side, (p.x - x0) / zoom, (p.y - baseY) / zoom),
        ),
      );
    }
    if (g.kind === 'toy' && isToy(g.part) && !end && !wet)
      setCarry({ id: g.part, p });
  }
  function cancel(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    setCarry(null);
    if (g.kind === 'rim' && g.moved) set(g.original);
  }
  function up(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = pos(e);
    if (p.x < 0 || p.x > 620 || p.y < 0 || p.y > 365) {
      cancel(e);
      return;
    }
    move(e);
    drag.current = null;
    setCarry(null);
    if (g.moved) {
      if (g.kind === 'toy' && isToy(g.part)) {
        const id = g.part,
          already = g.original.cargo.includes(id),
          insideBoat =
            Math.abs(p.x - x0) < 147 && p.y > baseY - 122 && p.y < baseY + 18;
        if ((!already && insideBoat) || (already && p.y < 112))
          set((old) => seat(old, id));
      }
      return;
    }
    const hit = part(document.elementFromPoint(e.clientX, e.clientY));
    if (hit?.kind !== g.kind || hit.part !== g.part) return;
    if (g.kind === 'rim' && (g.part === 'left' || g.part === 'right')) {
      const side = g.part;
      set((old) => shape(old, side, old.hull[side] + 14));
    }
    if (g.kind === 'toy' && isToy(g.part)) {
      const id = g.part;
      set((old) => seat(old, id));
    }
    if (g.kind === 'boat')
      set((old) => choose(old, g.part === 'reeds' ? 0 : 1));
  }
  const button = (
    id: 'home' | 'launch' | 'lift' | 'sail' | 'replay',
    fn: () => void,
    text = false,
    lead = false,
  ) => (
    <StoryButton
      data-foil-action={id}
      press={fn}
      className={lead ? 'foil-lead' : undefined}
      aria-label={ui[id]}
      title={ui[id]}
    >
      <Icon name={id} />
      {text && <span>{ui[id]}</span>}
    </StoryButton>
  );
  const edge = (side: Side, up: boolean) => {
    const label =
      side === 'left'
        ? up
          ? ui.leftUp
          : ui.leftDown
        : up
          ? ui.rightUp
          : ui.rightDown;
    return (
      <StoryButton
        key={side + (up ? 'up' : 'down')}
        data-foil-action={side + '-' + (up ? 'up' : 'down')}
        press={() =>
          set((old) => shape(old, side, old.hull[side] + (up ? 14 : -14)))
        }
        aria-label={label}
        title={label}
      >
        <Icon name={up ? 'up' : 'down'} reverse={side === 'right'} />
      </StoryButton>
    );
  };
  return (
    <section
      ref={ref}
      className="faye-pond"
      data-foil-pond=""
      data-foil-phase={s.phase}
      data-foil-note={s.note}
      data-foil-stop={s.stop}
      data-foil-left={s.hull.left}
      data-foil-right={s.hull.right}
      data-foil-draft={water.draft}
      data-foil-freeboard={water.freeboard}
      data-foil-cargo={s.cargo.join(' ')}
      data-foil-selected={s.selected}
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
      <div className="foil-stage">
        <img src={end ? fairPicture : pondPicture} alt="" draggable={false} />
        <svg
          data-foil-scene=""
          viewBox="0 0 620 365"
          role="img"
          aria-label={ui.scene}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          {end ? (
            <FairBoats boats={s.made} pick={s.selected} />
          ) : (
            <>
              <g>
                <path
                  d="M167 83Q300 75 454 83L450 97Q301 89 167 97Z"
                  fill="#c39b6a"
                  stroke="#715e48"
                  strokeWidth="2"
                />
                {passengers.map((id, i) => {
                  const x = 202 + i * 72,
                    onBoard = s.cargo.includes(id);
                  return (
                    <g
                      key={id}
                      data-foil-toy={id}
                      data-foil-onboard={String(onBoard)}
                      transform={'translate(' + x + ' 83)'}
                    >
                      {onBoard ? (
                        <ellipse
                          rx="21"
                          ry="5"
                          fill="#c8ad85"
                          stroke="#765c48"
                          strokeDasharray="3 4"
                        />
                      ) : (
                        (!carry || carry.id !== id) && (
                          <Toy id={id} x={0} y={0} w={51} />
                        )
                      )}
                      <rect
                        x="-32"
                        y="-55"
                        width="64"
                        height="67"
                        fill="transparent"
                      />
                    </g>
                  );
                })}
              </g>
              <g transform="translate(516 54)">
                <rect
                  x="-12"
                  y="-12"
                  width="78"
                  height="57"
                  rx="14"
                  fill="#f3e7c7"
                  stroke="#806d4d"
                  strokeWidth="2"
                />
                <Dock stop={s.stop} />
                <image
                  href={pictures[s.stop === 'reeds' ? 'duck' : 'turtle']}
                  x="27"
                  y="0"
                  width="29"
                  height="26"
                />
              </g>
              {floating ? (
                <>
                  <rect
                    x="0"
                    y={waterY}
                    width="620"
                    height={365 - waterY}
                    fill="#4493a4"
                    opacity=".34"
                  />
                  <path
                    d={
                      'M0 ' +
                      waterY +
                      'q14-3 28 0t28 0 28 0 28 0 28 0M477 ' +
                      waterY +
                      'q15-3 30 0t30 0 30 0 30 0 26 0'
                    }
                    stroke="#e0f6ee"
                    fill="none"
                    strokeWidth="3"
                  />
                </>
              ) : (
                <g fill="#9d774f" stroke="#71553c" strokeWidth="2">
                  <path d="M158 240q143 7 300 0l-7 11H166Z" />
                  <path d="M179 251h8v28h-8zm252-1h8v28h-8z" />
                </g>
              )}
              <g
                transform={
                  'translate(' + x0 + ' ' + baseY + ') scale(' + zoom + ')'
                }
              >
                <Vessel
                  h={s.hull}
                  cargo={s.cargo.filter((v) => v !== carry?.id)}
                  afloat={floating}
                  wet={wet}
                  editing={s.phase === 'bench'}
                  waterline={shownDepth}
                  uid="work"
                />
              </g>
              {carry && (
                <g pointerEvents="none">
                  <Toy id={carry.id} x={carry.p.x} y={carry.p.y + 12} w={55} />
                </g>
              )}
            </>
          )}
        </svg>
      </div>
      {!end && (
        <div className="foil-row">
          {s.phase === 'bench' && (
            <>
              {edge('left', false)}
              {edge('left', true)}
              {edge('right', true)}
              {edge('right', false)}
            </>
          )}
          {s.phase === 'bench'
            ? button('launch', () => set(launch), true, true)
            : button('lift', () => set(lift), wet, wet)}
          {s.phase === 'afloat' &&
            button('sail', () => set(sail), true, invited(s))}
        </div>
      )}
      <div className="foil-row">
        {end ? (
          <>
            {(['reeds', 'willow'] as const).map((stop, i) => (
              <StoryButton
                key={stop}
                data-foil-action={stop}
                press={() => set((old) => choose(old, i))}
                aria-pressed={i === s.selected}
                aria-label={ui[stop]}
                title={ui[stop]}
              >
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  <circle cx="16" cy="16" r="15" fill="#f3e7c7" />
                  <Dock stop={stop} />
                </svg>
              </StoryButton>
            ))}
            {button('replay', () => set(start()), true)}
          </>
        ) : (
          passengers.map((id) => (
            <StoryButton
              key={id}
              data-foil-action={id}
              disabled={wet}
              press={() => set((old) => seat(old, id))}
              aria-pressed={s.cargo.includes(id)}
              aria-label={ui[id]}
              title={ui[id]}
            >
              <img src={pictures[id]} alt="" />
            </StoryButton>
          ))
        )}
      </div>
      <div className="foil-hint">
        <p aria-live="polite">{ui[s.note]}</p>
        <p aria-hidden="true">
          {notes.reduce(
            (long, n) => (ui[n].length > long.length ? ui[n] : long),
            '',
          )}
        </p>
      </div>
    </section>
  );
}
