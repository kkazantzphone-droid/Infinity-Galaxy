import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { VillageScene } from './VillageScene';
import { islandsArt } from './art';
import {
  villages,
  onMap,
  cross,
  follow,
  position,
  spot,
  options,
  inks,
  type Ink,
  type Point,
  type Step,
  type Travel,
} from './walk';
import { walkCopy } from './copy';
import './walk.css';
type Grab = {
  id: number;
  edge: number | null;
  origin: Point;
  offset: Point;
  inv: DOMMatrix;
  travel: Travel | null;
  dist: number;
};
const icons = {
  home: 'M3 9l8-5 10 5 8-5v21l-8 5-10-5-8 5zm8-5v21m10-16v21',
  undo: 'm4 10 8-7v5h5a10 10 0 1 1-8 16m-5-14 8 7v-5',
  keep: 'M4 16l8 9L28 7',
  begin: 'M7 6v20m17-20L9 16l15 10z',
  back: 'M24 5 8 16l16 11z',
  forward: 'M8 5l16 11-16 11z',
  again: 'M5 18a11 11 0 1 1 5 8M3 8l2 11 9-4',
};
const messages = ['start', 'next', 'stuck', 'wrong', 'done', 'show'] as const;
function WalkButton({
  kind,
  words,
  press,
  disabled = false,
}: {
  kind: keyof typeof icons;
  words: ReturnType<typeof walkCopy>;
  press: () => void;
  disabled?: boolean;
}) {
  return (
    <StoryButton data-oskar-action={kind} disabled={disabled} press={press}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d={icons[kind]} />
      </svg>
      {words[kind]}
    </StoryButton>
  );
}
export function BridgeLanternWalk({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = walkCopy(locale),
    root = useRef<HTMLElement>(null),
    g = useRef<Grab | null>(null);
  const [book, save] = useState<Step[][]>([]),
    [trace, setTrace] = useState<Step[]>([]),
    [index, select] = useState(0),
    [shown, show] = useState(0),
    [ink, tint] = useState<Ink>('honey'),
    [drag, setDrag] = useState<Travel | null>(null),
    [miss, setMiss] = useState(false);
  const ending = book.length === 2,
    stage = (ending ? index : book.length) === 0 ? 0 : 1,
    v = villages[stage],
    saved = book[stage] ?? [],
    active = ending ? saved.slice(0, shown) : trace,
    from = position(v, active),
    moves = options(v, active),
    full = active.length === v.bridges.length,
    stuck = !full && !moves.length,
    island = onMap(v.islands, from),
    foot = drag ? spot(v, drag.edge, drag.t, from) : island,
    prior = active.at(-1),
    face = drag
      ? Math.sign(spot(v, drag.edge, 1, from).x - island.x)
      : prior
        ? Math.sign(island.x - onMap(v.islands, prior.from).x)
        : 1;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        ending ? '[data-oskar-picture]' : '[data-oskar-destination]',
      )
      ?.focus({ preventScroll: true });
  }, [book.length, ending]);
  function traverse(e: number) {
    if (ending) return;
    const next = cross(v, trace, e, ink);
    setMiss(!next);
    if (next) setTrace(next);
  }
  function resetHand() {
    g.current = null;
    setDrag(null);
  }
  function release() {
    resetHand();
    setTrace(trace.slice(0, -1));
    setMiss(false);
  }
  function keep() {
    if (!full || ending) return;
    save([...book, trace]);
    setMiss(false);
    resetHand();
    if (book.length === 0) {
      setTrace([]);
      tint('mint');
    } else {
      select(0);
      show(book[0]?.length ?? 0);
    }
  }
  function again() {
    save([]);
    setTrace([]);
    select(0);
    show(0);
    tint('honey');
    resetHand();
    setMiss(false);
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (ending || g.current || e.button !== 0) return;
    const el = (e.target as Element).closest<SVGElement>(
      '[data-oskar-grip],[data-oskar-cross]',
    );
    const m = e.currentTarget.getScreenCTM();
    if (!el || !m) return;
    const inv = m.inverse(),
      p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inv),
      edge = el.dataset.oskarCross;
    g.current = {
      id: e.pointerId,
      edge: edge === undefined ? null : Number(edge),
      inv,
      origin: p,
      offset: { x: foot.x - p.x, y: foot.y - p.y },
      travel: null,
      dist: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = g.current;
    if (!h || h.id !== e.pointerId) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.inv);
    h.dist = Math.max(h.dist, Math.hypot(p.x - h.origin.x, p.y - h.origin.y));
    if (h.edge !== null) return;
    h.travel = follow(
      v,
      trace,
      { x: p.x + h.offset.x, y: p.y + h.offset.y },
      h.travel,
    );
    setDrag(h.travel);
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = g.current;
    if (!h || h.id !== e.pointerId) return;
    move(e);
    resetHand();
    if (h.dist < 7) {
      if (h.edge !== null) traverse(h.edge);
      else if (moves[0] !== undefined) traverse(moves[0]);
      else setMiss(true);
    } else if (h.travel && h.travel.t >= 0.9) traverse(h.travel.edge);
    else setMiss(true);
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (g.current?.id === e.pointerId) resetHand();
  }
  const hint = ending
      ? 'show'
      : full
        ? 'done'
        : stuck
          ? 'stuck'
          : miss
            ? 'wrong'
            : trace.length
              ? 'next'
              : 'start',
    name = (s: number) => (s ? c.creek : c.bay);
  return (
    <section
      className="oskar-walk"
      ref={root}
      data-oskar-story=""
      data-oskar-stage={ending ? 2 : stage}
      data-oskar-village={stage}
      data-oskar-steps={active.map((x) => x.edge).join(',')}
      data-oskar-colours={active.map((x) => x.ink).join(',')}
      data-oskar-from={from}
      data-oskar-stuck={stuck}
      data-oskar-travel={drag?.t ?? ''}
    >
      <header>
        <h2>{ending ? c.party : c.title}</h2>
        <WalkButton kind="home" words={c} press={onHome} />
      </header>
      {ending && (
        <div className="oskar-pictures">
          {book.map((t, i) => (
            <StoryButton
              key={i}
              data-oskar-picture={i}
              aria-pressed={i === index}
              press={() => {
                select(i);
                show(t.length);
              }}
            >
              <img src={islandsArt[i ? 2 : 3]} alt="" />
              {name(i)}
            </StoryButton>
          ))}
        </div>
      )}
      <VillageScene
        v={v}
        trail={active}
        ink={ink}
        travel={drag}
        from={from}
        foot={foot}
        facing={face || 1}
        possible={moves}
        finished={ending}
        label={c.scene}
        puffinName={c.puffin}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {!ending && (
        <div className="oskar-destinations">
          {moves.map((e) => {
            const b = onMap(v.bridges, e),
              other = b.a === from ? b.b : b.a,
              i = onMap(v.islands, other);
            return (
              <StoryButton
                key={e}
                data-oskar-destination={e}
                aria-label={c.bridge + ' · ' + c.icons[i.icon]}
                press={() => traverse(e)}
              >
                <img alt="" src={islandsArt[i.icon]} />
                <span aria-hidden="true">➜</span>
              </StoryButton>
            );
          })}
          <WalkButton
            kind="undo"
            words={c}
            press={release}
            disabled={!trace.length}
          />
          {full && <WalkButton kind="keep" words={c} press={keep} />}
        </div>
      )}
      <div className="oskar-tools">
        {ending ? (
          <>
            <WalkButton
              kind="begin"
              words={c}
              press={() => show(0)}
              disabled={!shown}
            />
            <WalkButton
              kind="back"
              words={c}
              press={() => show(Math.max(0, shown - 1))}
              disabled={!shown}
            />
            <WalkButton
              kind="forward"
              words={c}
              press={() => show(Math.min(saved.length, shown + 1))}
              disabled={shown >= saved.length}
            />
            <WalkButton kind="again" words={c} press={again} />
          </>
        ) : (
          (Object.keys(inks) as Ink[]).map((k) => (
            <StoryButton
              data-oskar-ink={k}
              key={k}
              aria-label={c[k]}
              aria-pressed={ink === k}
              press={() => tint(k)}
            >
              <svg viewBox="0 0 32 32" aria-hidden="true">
                <path
                  d="M10 10q0-12 6-7 6-5 6 7m-13 1h16l-3 15H12z"
                  fill={inks[k]}
                />
              </svg>
            </StoryButton>
          ))
        )}
      </div>
      <div className="oskar-hint">
        {messages.map((k) => (
          <span key={k} aria-hidden="true">
            {c[k]}
          </span>
        ))}
        <p aria-live="polite">{c[hint]}</p>
      </div>
    </section>
  );
}
