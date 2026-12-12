import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { Bench } from './Bench';
import { toys, hook, ball } from './art';
import {
  create,
  bind,
  wind,
  lift,
  pegs,
  pillars,
  colours,
  dye,
  clip,
  rowGoal,
  type Knit,
  type Peg,
  type Yarn,
  type Stage,
} from './stitches';
import { knitCopy } from './copy';
import './knit.css';
type Point = { x: number; y: number };
type Hold = {
  id: number;
  piece: string;
  matrix: DOMMatrix;
  start: Point;
  offset: Point;
  distance: number;
  live: Point;
  passed: number;
  amount: number;
};
type Msg =
  | 'start'
  | 'laid'
  | 'needs'
  | 'againPeg'
  | 'higher'
  | 'row'
  | 'tail'
  | 'dress'
  | 'look';
export function PegKnitCaterpillars({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = knitCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hold | null>(null);
  const [history, remember] = useState<Knit[]>([create(0)]),
    [album, save] = useState<Knit[]>([]),
    [index, select] = useState<Stage>(0),
    [yarn, choose] = useState<Yarn>('berry'),
    [message, say] = useState<Msg>('start'),
    [turn, stretch] = useState(0),
    [gesture, show] = useState<Hold | null>(null);
  const done = album.length === 2,
    work = (done ? album[index] : history.at(-1)) ?? create(0),
    ready = work.rows.length === rowGoal(work.stage),
    heldPeg = gesture?.piece.startsWith('peg-')
      ? (Number(gesture.piece.slice(4)) as Peg)
      : undefined;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-knit-picture]' : '[data-knit-colour]',
      )
      ?.focus({ preventScroll: true });
  }, [done, album.length]);
  function keep(next: Knit, msg: Msg) {
    if (next !== work) remember((old) => [...old, next]);
    say(msg);
  }
  function wrap() {
    if (!work.working && !ready && !work.bound) keep(wind(work, yarn), 'laid');
  }
  function knit(peg: Peg) {
    if (!work.working) {
      say(ready ? 'tail' : 'needs');
      return;
    }
    const next = lift(work, peg);
    keep(
      next,
      next === work
        ? 'againPeg'
        : next.working
          ? 'laid'
          : next.rows.length === rowGoal(work.stage)
            ? 'tail'
            : 'row',
    );
  }
  function wear() {
    if (!work.bound || done) return;
    save((old) => [...old, work]);
    if (work.stage === 0) {
      remember([create(1)]);
      choose('leaf');
      say('start');
    } else {
      select(1);
      say('look');
    }
  }
  function restart() {
    hand.current = null;
    show(null);
    remember([create(0)]);
    save([]);
    select(0);
    choose('berry');
    stretch(0);
    say('start');
  }
  function undo() {
    if (history.length < 2) return;
    const next = history.at(-2);
    remember((h) => h.slice(0, -1));
    say(
      next?.working
        ? 'laid'
        : next?.rows.length === rowGoal(work.stage)
          ? 'tail'
          : next?.rows.length
            ? 'row'
            : 'start',
    );
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (done || !e.isPrimary || e.button !== 0 || hand.current) return;
    const piece = (e.target as Element).closest<SVGElement>('[data-knit-grip]')
        ?.dataset.knitGrip,
      matrix = e.currentTarget.getScreenCTM()?.inverse();
    if (!piece || !matrix || (piece === 'wool' && (!!work.working || ready)))
      return;
    const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix),
      offset =
        piece === 'wool'
          ? { x: 408 - start.x, y: 138 - start.y }
          : { x: 0, y: 0 };
    const h: Hold = {
      id: e.pointerId,
      piece,
      matrix,
      start,
      offset,
      distance: 0,
      live: { x: start.x + offset.x, y: start.y + offset.y },
      passed: 0,
      amount: 0,
    };
    hand.current = h;
    show({ ...h });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function project(e: PointerEvent<SVGSVGElement>, h: Hold) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.matrix);
    h.live = { x: p.x + h.offset.x, y: p.y + h.offset.y };
    h.distance = Math.max(
      h.distance,
      Math.hypot(p.x - h.start.x, p.y - h.start.y),
    );
    if (h.piece === 'wool' && h.passed < 5) {
      const pt = pillars[h.passed % 4];
      if (pt && Math.hypot(h.live.x - pt.x, h.live.y - (pt.y - 34)) < 36)
        h.passed++;
    }
    h.amount = clip(
      h.piece === 'coat' ? (p.x - h.start.x) / 183 : (h.start.y - p.y) / 70,
      0,
      1,
    );
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    show({ ...h });
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (hand.current?.id === e.pointerId) {
      hand.current = null;
      show(null);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    hand.current = null;
    show(null);
    const tap = h.distance < 6;
    if (h.piece === 'wool') {
      if (tap || h.passed >= 5) wrap();
      else say('start');
    } else if (h.piece === 'coat') {
      if (tap || h.amount >= 0.9) wear();
      else say('dress');
    } else if (tap || h.amount >= 0.95) knit(Number(h.piece.slice(4)) as Peg);
    else say(work.working ? 'higher' : 'needs');
  }
  const btn = (
    key:
      | 'home'
      | 'wind'
      | 'knit'
      | 'bind'
      | 'wear'
      | 'undo'
      | 'again'
      | 'stretch'
      | 'relax',
    action: () => void,
    disabled = false,
  ) => (
    <StoryButton
      key={key}
      data-knit-action={key}
      press={action}
      disabled={disabled}
    >
      {(key === 'knit' || key === 'wind') && (
        <img src={key === 'knit' ? hook : ball} alt="" />
      )}
      {c[key]}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="siv-knit"
      data-knit-story=""
      data-knit-stage={done ? 2 : work.stage}
      data-knit-rows={work.rows.length}
      data-knit-working={!!work.working}
      data-knit-order={work.working?.order.join(',') ?? ''}
      data-knit-bound={work.bound}
      data-knit-rounds={work.rows.map((r) => r.order.join('')).join('/')}
      data-knit-turn={turn}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {btn('home', onHome)}
      </header>
      {done && (
        <div className="knit-tools">
          {album.map((w, i) => (
            <StoryButton
              key={i}
              data-knit-picture={i}
              aria-pressed={i === index}
              press={() => {
                select(w.stage);
                stretch(0);
              }}
            >
              <img src={toys[w.stage]} alt="" />
              {w.stage ? c.daisy : c.cap}
            </StoryButton>
          ))}
        </div>
      )}
      <Bench
        work={work}
        yarn={yarn}
        winding={Math.max(0, (gesture?.passed ?? 0) - 1) / 4}
        carry={gesture?.piece === 'wool' ? gesture.live : undefined}
        nextWindPeg={
          gesture?.piece === 'wool' && gesture.passed < 5
            ? gesture.passed % 4
            : undefined
        }
        held={
          heldPeg === undefined
            ? undefined
            : { peg: heldPeg, amount: gesture?.amount ?? 0 }
        }
        dress={done ? 1 : gesture?.piece === 'coat' ? gesture.amount : 0}
        done={done}
        turn={turn}
        label={c.scene}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {!done && !ready && !work.working && (
        <div className="knit-tools">
          {colours.map((v) => (
            <StoryButton
              key={v}
              data-knit-colour={v}
              aria-pressed={v === yarn}
              press={() => choose(v)}
            >
              <i aria-hidden="true" style={{ background: dye[v] }} />
              {c[v]}
            </StoryButton>
          ))}
        </div>
      )}
      <div className="knit-tools">
        {done ? (
          <>
            {btn(turn ? 'relax' : 'stretch', () => stretch(turn ? 0 : 0.8))}
            <StoryButton data-knit-action="again" press={restart}>
              {c.again}
            </StoryButton>
          </>
        ) : (
          <>
            {work.bound
              ? btn('wear', wear)
              : ready
                ? btn('bind', () => keep(bind(work), 'dress'))
                : work.working
                  ? btn('knit', () =>
                      knit(
                        pegs.find((k) => !work.working?.order.includes(k)) ?? 0,
                      ),
                    )
                  : btn('wind', wrap)}
            {btn('undo', undo, history.length < 2)}
          </>
        )}
      </div>
      <p aria-live="polite">{c[message]}</p>
    </section>
  );
}
