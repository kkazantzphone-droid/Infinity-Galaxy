import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { woolCopy } from './copy';
import { Badge, Bobbin, Fibres, FinishedYarn, Supply, Whorl } from './Fibre';
import {
  balancedAt,
  colours,
  inks,
  lengths,
  opening,
  pairOf,
  phase,
  plyCheck,
  singleCheck,
  spin,
  type Tag,
  type State,
} from './yarn';
import studio from './studio.webp';
import fair from './fair.webp';
import './wool.css';
const tags: Tag[] = ['star', 'heart'];
const icons = {
  home: 'M3 8l8-5 10 5 8-5v21l-8 5-10-5-8 5ZM11 3v21M21 8v21',
  longer: 'M7 4h18M16 8v18m-6-6 6 6 6-6',
  shorter: 'M7 4h18M16 27V11m-6 6 6-6 6 6',
  cw: 'M5 19a11 11 0 1 1 18 5m5 1-7 1-1-7',
  ccw: 'M27 19A11 11 0 1 0 9 24m-5 1 7 1 1-7',
  keep: 'M5 7h17v4h-3v11h3v4H5v-4h3V11H5Zm20 5 2 3 4-6',
  undo: 'M26 23Q22 9 6 11m6-7-7 7 8 5',
  show: 'M2 5q14 6 28 0M5 7l3 9 5-7m1 0 3 11 6-12',
  replay: 'M5 18a11 11 0 1 1 5 8M4 7l1 11 9-2',
  sway: 'M5 10q8-11 20 0m-6 0 7 1-1-7M15 10l5 14m-7 2 7-3 6 2',
};
type Control = keyof typeof icons;
function Tool({
  id,
  label,
  press,
  bright = false,
}: {
  id: Control;
  label: string;
  press: () => void;
  bright?: boolean;
}) {
  return (
    <StoryButton
      data-wool-action={id}
      aria-label={label}
      title={label}
      className={bright ? 'wool-lit' : undefined}
      press={press}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          d={icons[id]}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      {id !== 'home' && <span>{label}</span>}
    </StoryButton>
  );
}
function Guide({ id, y }: { id: 'pull' | 'cw' | 'ccw'; y: number }) {
  const d =
    id === 'pull'
      ? 'M-19 0h-13v28m-6-8 6 9 6-9'
      : id === 'cw'
        ? 'M-33-30q37-23 75 4m-2-10 4 12-13-1'
        : 'M33-30q-37-23-75 4m2-10-4 12 13-1';
  return (
    <g
      data-wool-cue={id}
      transform={'translate(354 ' + y + ')'}
      pointerEvents="none"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {['#463e39', '#ffe78a'].map((colour, i) => (
        <path key={colour} d={d} stroke={colour} strokeWidth={i ? 3 : 6} />
      ))}
    </g>
  );
}
type Held = {
  id: number;
  item: 'wheel' | 'pinch';
  startY: number;
  init: State;
  prev: number;
  turns: number;
  wheelY: number;
};
export function WoolSpindle({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = woolCopy(locale),
    [s, set] = useState(opening),
    [held, setHeld] = useState(false),
    live = useRef(s),
    grip = useRef<Held | null>(null),
    root = useRef<HTMLElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const v = s.tag,
    d = s.drafts[v],
    pair = pairOf(d),
    mode = phase(s),
    t = pair ? d.ply : d.work.turns;
  const activeLength = pair ? lengths(pair, d.ply).length : d.work.length;
  const pinchY = 64 + activeLength,
    wheelY = pinchY + 48;
  const assessment = pair
    ? plyCheck(pair, d.ply)
    : singleCheck(d.work, d.singles[0]);
  const direction = pair
    ? Math.sign(balancedAt(pair) - t)
    : assessment === 'curl' || assessment === 'handed'
      ? -Math.sign(t)
      : Math.sign(d.singles[0]?.turns ?? (t || 1));
  const cue =
    mode === 'fair' || d.finished
      ? null
      : !pair && d.work.length < 77
        ? 'pull'
        : assessment
          ? direction >= 0
            ? 'cw'
            : 'ccw'
          : 'keep';
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [s.fair]);
  function apply(a: Parameters<typeof spin>[1]) {
    const next = spin(live.current, a);
    live.current = next;
    set(next);
    return next;
  }
  function select(tag: Tag) {
    apply({ type: 'choose', tag });
  }
  function keep() {
    const next = apply({ type: 'keep' });
    let q: string | null = null;
    if (next.result === 'second' || next.result === 'next')
      q = '[data-wool-action="longer"]';
    const strands = pairOf(next.drafts[next.tag]);
    if (next.result === 'together' && strands)
      q =
        balancedAt(strands) > 0
          ? '[data-wool-action="cw"]'
          : '[data-wool-action="ccw"]';
    if (next.result === 'ready') q = '[data-wool-action="show"]';
    if (q) {
      const sel = q;
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLButtonElement>(sel)
          ?.focus({ preventScroll: true }),
      );
    }
  }
  function position(e: PointerEvent<SVGSVGElement>) {
    const m = e.currentTarget.getScreenCTM();
    return m
      ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
      : null;
  }
  function angle(x: number, y: number, cy: number) {
    return Math.atan2((y - cy) / 23, (x - 354) / 49);
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || grip.current || s.fair || d.finished)
      return;
    const item = (e.target as Element).closest<SVGElement>('[data-wool-grab]')
        ?.dataset.woolGrab,
      p = position(e);
    if (
      !p ||
      (item !== 'pinch' && item !== 'wheel') ||
      (pair && item === 'pinch')
    )
      return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    grip.current = {
      id: e.pointerId,
      item,
      startY: p.y,
      init: live.current,
      prev: angle(p.x, p.y, wheelY),
      turns: t,
      wheelY,
    };
    setHeld(true);
  }
  function moved(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current,
      p = position(e);
    if (!g || !p || g.id !== e.pointerId) return;
    if (g.item === 'pinch') {
      apply({
        type: 'length',
        value: g.init.drafts[g.init.tag].work.length + p.y - g.startY,
      });
      return;
    }
    const strands = pairOf(g.init.drafts[g.init.tag]);
    let turns = g.turns;
    let bearing = g.prev;
    // Plying shortens the yarn and lifts the whorl. Track the finger around
    // the moving axle, including a sweep through the angle discontinuity.
    for (let i = 0; i < (strands ? 4 : 1); i++) {
      const axis = strands ? 112 + lengths(strands, turns).length : g.wheelY;
      bearing = angle(p.x, p.y, axis);
      const delta = bearing - g.prev;
      turns =
        g.turns + Math.atan2(Math.sin(delta), Math.cos(delta)) / (2 * Math.PI);
    }
    g.turns = Math.max(-6, Math.min(6, turns));
    g.prev = bearing;
    apply({ type: 'turn', value: g.turns });
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    if (grip.current?.id !== e.pointerId) return;
    moved(e);
    grip.current = null;
    setHeld(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel() {
    const g = grip.current;
    if (g) {
      grip.current = null;
      live.current = g.init;
      set(g.init);
      setHeld(false);
    }
  }
  function turn(n: number) {
    apply({ type: 'turn', value: t + n });
  }
  function longer(n: number) {
    apply({ type: 'length', value: d.work.length + n });
  }
  const rootCue = held ? null : cue;
  return (
    <section
      className="tula-wool"
      data-wool-spindle=""
      ref={root}
      data-wool-phase={mode}
      data-wool-active={v}
      data-wool-count={d.singles.length}
      data-wool-saved={s.kept.join(',')}
      data-wool-result={s.result}
    >
      <header>
        <h2 ref={title} tabIndex={-1}>
          {c.title}
        </h2>
        <Tool id="home" label={c.home} press={onHome} />
      </header>
      <div className="wool-tags">
        {tags.map((tag) => (
          <StoryButton
            key={tag}
            data-wool-tassel={tag}
            aria-pressed={tag === v}
            press={() => select(tag)}
          >
            <svg viewBox="-12 -12 24 24" aria-hidden="true">
              <Badge tag={tag} />
            </svg>
            {c[tag]}
            {s.kept.includes(tag) && <b aria-hidden="true">✓</b>}
          </StoryButton>
        ))}
      </div>
      <svg
        data-wool-scene=""
        viewBox="0 0 600 400"
        tabIndex={0}
        role="group"
        aria-label={s.fair ? c.fair : c.scene}
        onPointerDown={down}
        onPointerMove={moved}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={(e) => {
          if (s.fair || d.finished) return;
          switch (e.key) {
            case 'ArrowDown':
              e.preventDefault();
              longer(16);
              break;
            case 'ArrowUp':
              e.preventDefault();
              longer(-16);
              break;
            case 'ArrowLeft':
              e.preventDefault();
              turn(-0.5);
              break;
            case 'ArrowRight':
              e.preventDefault();
              turn(0.5);
              break;
            case 'Enter':
            case ' ':
              e.preventDefault();
              keep();
              break;
          }
        }}
      >
        <image
          data-wool-art=""
          href={s.fair ? fair : studio}
          width="600"
          height="400"
        />
        {s.fair ? (
          s.kept.map((tag, i) => {
            const rope = s.drafts[tag].finished;
            if (!rope) return null;
            return (
              <g
                key={tag}
                transform={'translate(' + (i ? 457 : 236) + ' 79.5)'}
                data-wool-display={tag}
                data-wool-anchor={i ? 457 : 236}
              >
                <g
                  transform={'rotate(' + s.lean[tag] + ')'}
                  data-wool-lean={s.lean[tag]}
                >
                  <path
                    d="M-5-1q-2-9 5-9 9 0 4 15l-4 8"
                    stroke="#674333"
                    strokeWidth="5"
                    fill="none"
                  />
                  <path
                    d="M-5-1q-2-9 5-9 9 0 4 15l-4 8"
                    stroke="#edd08e"
                    strokeWidth="2.5"
                    fill="none"
                  />
                  <g transform="translate(0 13) scale(1.48)">
                    <FinishedYarn rope={rope} tag={tag} />
                  </g>
                </g>
              </g>
            );
          })
        ) : (
          <>
            {d.singles.map((single, i) => (
              <Bobbin key={i} s={single} x={231} y={110 + i * 61} />
            ))}
            {pair ? (
              <>
                <path
                  d="M320 45q20 16 34 19 18-3 34-19"
                  stroke="#8c693c"
                  fill="none"
                  strokeWidth="8"
                />
                <g transform="translate(354 64)">
                  <FinishedYarn
                    rope={{ singles: pair, turns: d.ply }}
                    tag={v}
                  />
                </g>
              </>
            ) : (
              <>
                <Supply colour={d.work.colour} />
                <g transform="translate(354 64)">
                  <Fibres
                    s={d.work}
                    slip={s.result === 'slip'}
                    curl={assessment === 'curl'}
                  />
                </g>
                <g
                  data-wool-pinch=""
                  transform={'translate(354 ' + pinchY + ')'}
                >
                  <path
                    d="M-19-2Q0-9 19-2v9Q0 11-19 7Z"
                    stroke="#5d4837"
                    strokeWidth="2.4"
                    fill="#edc37e"
                  />
                  <path d="M-12 0h24" stroke="#fff4b7" strokeWidth="2" />
                  <ellipse
                    data-wool-grab="pinch"
                    rx="33"
                    ry="19"
                    fill="transparent"
                  />
                </g>
              </>
            )}
            <Whorl y={wheelY} turns={t} />
            {rootCue === 'pull' ? (
              <Guide id="pull" y={pinchY} />
            ) : rootCue === 'cw' || rootCue === 'ccw' ? (
              <Guide id={rootCue} y={wheelY} />
            ) : null}
          </>
        )}
      </svg>
      <p role="status">{c[s.result]}</p>
      {!s.fair && !d.finished && !pair && (
        <div className="wool-palette">
          {colours.map((col, i) => (
            <StoryButton
              key={col}
              data-wool-colour={col}
              aria-pressed={d.work.colour === col}
              title={c[col]}
              aria-label={c[col]}
              press={() => apply({ type: 'colour', colour: col })}
            >
              <svg viewBox="-14 -14 28 28" aria-hidden="true">
                <circle
                  r="12"
                  fill={inks[col][0]}
                  stroke={inks[col][1]}
                  strokeWidth="2"
                />
                <path
                  d={
                    [
                      'M-6 1q-1-6 4-5 4-3 6 1 5 5-2 7Q-2 9-6 1Z',
                      'M-6 0l6-7 6 7-6 7Z',
                      'M-8-2q3-5 8 0t8 0M-8 4q3-5 8 0t8 0',
                    ][i]
                  }
                  stroke={inks[col][1]}
                  fill="none"
                  strokeWidth="2.4"
                />
              </svg>
            </StoryButton>
          ))}
        </div>
      )}
      <div className="wool-controls">
        {s.fair ? (
          <>
            <Tool
              id="sway"
              label={c.sway}
              press={() => apply({ type: 'sway' })}
            />
            <Tool
              id="replay"
              label={c.replay}
              press={() => apply({ type: 'reset' })}
            />
          </>
        ) : (
          <>
            {!d.finished && (
              <>
                {!pair && (
                  <>
                    <Tool
                      id="shorter"
                      label={c.shorter}
                      press={() => longer(-16)}
                    />
                    <Tool
                      id="longer"
                      label={c.longer}
                      press={() => longer(16)}
                    />
                  </>
                )}
                <Tool id="ccw" label={c.ccw} press={() => turn(-0.5)} />
                <Tool id="cw" label={c.cw} press={() => turn(0.5)} />
                <Tool
                  id="keep"
                  label={pair ? c.tie : c.keep}
                  bright={rootCue === 'keep'}
                  press={keep}
                />
              </>
            )}
            <Tool
              id="undo"
              label={c.undo}
              press={() => apply({ type: 'undo' })}
            />
            {s.kept.length === 2 && (
              <Tool
                id="show"
                label={c.show}
                bright
                press={() => apply({ type: 'show' })}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
