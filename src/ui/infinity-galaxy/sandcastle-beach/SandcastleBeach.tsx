import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { castleCopy } from './copy';
import {
  addSand,
  clip,
  decorate,
  handPats,
  keep,
  raise,
  remix,
  sprinkle,
  stable,
  start,
  tamp,
  tipWater,
  turn,
  type Beach,
  type P,
} from './sand';
import { pails, shells } from './materials';
import { SandTower, Texture, Tools } from './BeachArt';
import shore from './shore.webp';
import village from './village.webp';
import './castle.css';
const paths = {
  home: 'M3 8l8-4 9 4 9-4v21l-9 4-9-4-8 4Zm8-4v21m9-17v21',
  scoop: 'M9 29q-7-2-5-11l7-1L23 4l5 4-12 13q1 7-7 8Z',
  sprinkle: 'M15 2q-1 6-7 13-9 13 6 14 17 0 8-13Z',
  drain: 'M4 13l9-8 13 12-10 9Z M4 22q-5 5 0 7 6-1 0-7',
  pat: 'M14 4h6v13h9v9H4v-9h10Z',
  flip: 'M3 11q10-14 23 0m-1-8 2 9-9-1M8 17h17l-2 12H10Z',
  lift: 'M5 19h23l-2 10H7ZM16 17V3m-6 7 6-7 7 7',
  remix: 'M6 17a10 10 0 1 1 3 8M3 8l3 9 8-4',
  keep: 'M3 27v-9l7-5 8 5v9ZM16 12l7-6 7 6m-11 0v11h10V12',
};
type E = PointerEvent<SVGSVGElement>;
type Held = {
  id: number;
  piece: string;
  origin: P;
  p: P;
  original: Beach;
  moved: boolean;
};
function Icon({ kind }: { kind: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[kind]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
function position(e: E) {
  const c = e.currentTarget.getScreenCTM();
  if (!c) return { x: -1, y: -1 };
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(c.inverse());
  return { x: p.x, y: p.y };
}
export function SandcastleBeach({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const [s, set] = useState(start),
    [held, setHeld] = useState<{ piece: string; p: P } | null>(null);
  const live = useRef(s),
    drag = useRef<Held | null>(null),
    root = useRef<HTMLElement>(null),
    ui = castleCopy(locale);
  const good = s.cast && stable(s.cast),
    end = s.phase === 'village';
  function paint(n: Beach) {
    live.current = n;
    set(n);
  }
  useLayoutEffect(() => {
    const first =
      s.phase === 'fill'
        ? 'scoop'
        : s.phase === 'inverted'
          ? 'lift'
          : s.phase === 'cast'
            ? 'remix'
            : 'first';
    root.current
      ?.querySelector<HTMLButtonElement>('[data-castle-action="' + first + '"]')
      ?.focus({ preventScroll: true });
  }, [s.phase]);
  function down(e: E) {
    if (e.button !== 0 || !e.isPrimary || drag.current) return;
    const piece = (e.target as Element).closest<SVGElement>(
      '[data-castle-part]',
    )?.dataset.castlePart;
    if (!piece) return;
    const p = position(e);
    drag.current = {
      id: e.pointerId,
      piece,
      origin: p,
      p,
      original: live.current,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function move(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = position(e);
    g.moved ||= Math.hypot(p.x - g.origin.x, p.y - g.origin.y) > 5;
    g.p = p;
    if (g.moved) {
      setHeld({ piece: g.piece, p });
      if (g.piece === 'tamper' && p.x >= 276 && p.x <= 427)
        paint(
          tamp(
            g.original,
            (p.x - 276) / 151,
            Math.max(0, p.y - g.origin.y - 12),
          ),
        );
    }
  }
  function clear() {
    drag.current = null;
    setHeld(null);
  }
  function cancel(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    paint(g.original);
    clear();
  }
  function up(e: E) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = position(e);
    if (p.x < 0 || p.y < 0 || p.x > 600 || p.y > 400) {
      cancel(e);
      return;
    }
    move(e);
    const piece = g.piece,
      original = g.original;
    const inPail = p.x >= 248 && p.x <= 459 && p.y >= 116 && p.y <= 280;
    if (piece === 'scoop' && (!g.moved || inPail)) paint(addSand(original));
    if (piece === 'can' && (!g.moved || inPail))
      paint(sprinkle(original, g.moved ? clip(2 + (p.y - 152) / 28, 2, 6) : 3));
    if (piece === 'tamper' && !g.moved) paint(handPats(original));
    if (piece === 'pail' && !g.moved) paint(turn(original));
    if (piece === 'lift' && (!g.moved || g.origin.y - p.y >= 41))
      paint(raise(original));
    if (piece === 'shell' || piece === 'star') {
      const selected: Beach = { ...original, chosen: piece };
      if (g.moved && original.cast) {
        const u = (p.x - 254) / 140,
          v = (278 - p.y) / Math.max(1, original.cast.retained * 124);
        paint(decorate(selected, u, v, selected.chosen));
      } else paint(selected);
    }
    if (piece === 'front' && original.cast && !g.moved) {
      paint(
        decorate(
          original,
          (p.x - 254) / 140,
          (278 - p.y) / Math.max(1, original.cast.retained * 124),
        ),
      );
    }
    if ((piece === 'first' || piece === 'second') && !g.moved)
      paint({ ...original, looking: piece === 'first' ? 0 : 1 });
    clear();
  }
  const notes = [
    ui.start,
    ui.sand,
    ui.full,
    ui.water,
    ui.spill,
    ui.pressed,
    ui.turn,
    ui.wet,
    ui.dry,
    ui.loose,
    ui.short,
    ui.stood,
    ui.shell,
    ui.mix,
    ui.next,
    ui.village,
  ];
  const chooser = (piece: 'shell' | 'star', x: number) => (
    <g
      key={piece}
      data-castle-part={piece}
      transform={
        'translate(' +
        (held?.piece === piece ? held.p.x : x) +
        ' ' +
        (held?.piece === piece ? held.p.y : 335) +
        ')'
      }
    >
      <image href={shells[piece]} x="-27" y="-25" width="54" height="48" />
      <ellipse rx="29" ry="25" fill="transparent" />
    </g>
  );
  return (
    <section
      ref={root}
      className="tamsin-castle"
      data-castle-beach=""
      data-castle-phase={s.phase}
      data-castle-sand={s.mix.sand}
      data-castle-water={s.mix.water}
      data-castle-note={s.note}
      data-castle-files={s.village.length}
      data-castle-view={s.looking}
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
        <StoryButton
          data-castle-action="home"
          press={onHome}
          aria-label={ui.home}
          title={ui.home}
        >
          <Icon kind="home" />
        </StoryButton>
      </header>
      <div className="castle-stage">
        <img src={end ? village : shore} alt="" draggable={false} />
        <svg
          data-castle-scene=""
          viewBox="0 0 600 400"
          role="img"
          aria-label={ui.scene}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <Texture />
          {s.phase === 'fill' ? (
            <Tools s={s} held={held} />
          ) : s.phase === 'inverted' ? (
            <g
              data-castle-part="lift"
              transform={
                'translate(329 ' +
                (held?.piece === 'lift' ? clip(held.p.y - 235, -58, 0) : 0) +
                ')'
              }
            >
              <image
                href={pails[s.mould]}
                x="-99"
                y="130"
                width="198"
                height="158"
                transform="rotate(180 0 209)"
              />
              <path
                d="M0 124V79m-15 17 15-18 15 18"
                fill="none"
                stroke="#fff1bc"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <rect
                x="-100"
                y="78"
                width="200"
                height="213"
                fill="transparent"
              />
            </g>
          ) : s.phase === 'cast' && s.cast ? (
            <>
              <g data-castle-part="front">
                <SandTower tower={s.cast} x={324} y={278} />
              </g>
              {good && [chooser('shell', 233), chooser('star', 413)]}
            </>
          ) : (
            s.village.map((t, i) => {
              const x = i === 0 ? 176 : 419;
              return (
                <g key={i} data-castle-part={i === 0 ? 'first' : 'second'}>
                  <SandTower
                    tower={t}
                    x={x}
                    y={303}
                    scale={s.looking === i ? 1.18 : 0.92}
                  />
                  {s.looking === i && (
                    <path
                      d={'M' + (x - 12) + ' 335q12 12 24 0l-12 15Z'}
                      fill="#fae29c"
                      stroke="#a57a4d"
                      strokeWidth="2"
                    />
                  )}
                  <rect
                    x={x - 116}
                    y="160"
                    width="230"
                    height="170"
                    fill="transparent"
                  />
                </g>
              );
            })
          )}
        </svg>
      </div>
      {s.phase === 'fill' ? (
        <>
          <div className="castle-controls">
            {(['round', 'fort'] as const).map((m) => (
              <StoryButton
                key={m}
                data-castle-action={m}
                aria-label={ui[m]}
                title={ui[m]}
                aria-pressed={s.mould === m}
                press={() => paint({ ...s, mould: m })}
              >
                <img src={pails[m]} alt="" />
              </StoryButton>
            ))}
            <StoryButton
              data-castle-action="scoop"
              press={() => paint(addSand(s))}
              title={ui.scoop}
              aria-label={ui.scoop}
            >
              <Icon kind="scoop" />
            </StoryButton>
            <StoryButton
              data-castle-action="sprinkle"
              press={() => paint(sprinkle(s))}
              title={ui.sprinkle}
              aria-label={ui.sprinkle}
            >
              <Icon kind="sprinkle" />
            </StoryButton>
            <StoryButton
              data-castle-action="drain"
              press={() => paint(tipWater(s))}
              title={ui.drain}
              aria-label={ui.drain}
            >
              <Icon kind="drain" />
            </StoryButton>
          </div>
          <div className="castle-controls">
            <StoryButton
              data-castle-action="pat"
              press={() => paint(handPats(s))}
            >
              <Icon kind="pat" />
              {ui.pat}
            </StoryButton>
            <StoryButton data-castle-action="flip" press={() => paint(turn(s))}>
              <Icon kind="flip" />
              {ui.flip}
            </StoryButton>
          </div>
        </>
      ) : s.phase === 'inverted' ? (
        <div className="castle-controls">
          <StoryButton
            data-castle-action="lift"
            className="castle-lead"
            press={() => paint(raise(s))}
          >
            <Icon kind="lift" />
            {ui.lift}
          </StoryButton>
        </div>
      ) : s.phase === 'cast' ? (
        <div className="castle-controls">
          <StoryButton data-castle-action="remix" press={() => paint(remix(s))}>
            <Icon kind="remix" />
            {ui.remix}
          </StoryButton>
          {good && (
            <>
              {(['shell', 'star'] as const).map((w, i) => (
                <StoryButton
                  key={w}
                  data-castle-action={w}
                  title={w === 'shell' ? ui.scallop : ui.star}
                  aria-label={w === 'shell' ? ui.scallop : ui.star}
                  press={() =>
                    paint(decorate(s, i === 0 ? 0.37 : 0.64, 0.54, w))
                  }
                >
                  <img src={shells[w]} alt="" />
                </StoryButton>
              ))}
              <StoryButton
                data-castle-action="keep"
                className="castle-lead"
                press={() => paint(keep(s))}
              >
                <Icon kind="keep" />
                {ui.keep}
              </StoryButton>
            </>
          )}
        </div>
      ) : (
        <div className="castle-controls">
          {s.village.map((t, i) => (
            <StoryButton
              key={i}
              data-castle-action={i === 0 ? 'first' : 'second'}
              aria-pressed={s.looking === i}
              title={i === 0 ? ui.first : ui.second}
              aria-label={i === 0 ? ui.first : ui.second}
              press={() => paint({ ...s, looking: i })}
            >
              <img src={pails[t.mould]} alt="" />
            </StoryButton>
          ))}
          <StoryButton data-castle-action="replay" press={() => paint(start())}>
            <Icon kind="remix" />
            {ui.replay}
          </StoryButton>
        </div>
      )}
      <div className="castle-hint">
        <p aria-live="polite">{ui[s.note]}</p>
        {notes.map((note) => (
          <p aria-hidden="true" key={note}>
            {note}
          </p>
        ))}
      </div>
    </section>
  );
}
