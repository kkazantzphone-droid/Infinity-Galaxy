import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { ingredients, guests, basket, belly, skin } from './art';
import { Worktop } from './Worktop';
import {
  clip,
  foods,
  fold,
  fresh,
  holes,
  pinch,
  ready,
  tuck,
  servings,
  automaticSpot,
  nearestOpen,
  rack,
  wrapper,
  edgeAt,
  type Point,
  type Food,
  type Parcel,
  type Stage,
} from './seams';
import { dumplingCopy } from './copy';
import './dough.css';
type Msg =
  | 'start'
  | 'second'
  | 'placed'
  | 'missing'
  | 'middle'
  | 'seam'
  | 'repeat'
  | 'short'
  | 'gaps'
  | 'sealed'
  | 'look';
type Hand = {
  id: number;
  piece: string;
  matrix: DOMMatrix;
  start: Point;
  offset: Point;
  live: Point;
  distance: number;
  fraction: number;
};
export function DumplingBasket({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = dumplingCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [history, remember] = useState<Parcel[]>([fresh(0)]),
    [plates, serve] = useState<Parcel[]>([]),
    [index, select] = useState<Stage>(0),
    [opened, open] = useState(false),
    [gesture, paint] = useState<Hand | null>(null),
    [message, say] = useState<Msg>('start');
  const done = plates.length === 2,
    meal = (done ? plates[index] : history.at(-1)) ?? fresh(0),
    hasFill = meal.portions.length === servings(meal.stage),
    solid = ready(meal);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-dough-picture]' : '[data-dough-food]',
      )
      ?.focus({ preventScroll: true });
  }, [done, plates.length]);
  function keep(next: Parcel, msg: Msg) {
    if (next !== meal) remember((old) => [...old, next]);
    say(msg);
  }
  function place(kind: Food, spot: Point) {
    const next = tuck(meal, kind, spot);
    keep(
      next,
      next === meal
        ? 'middle'
        : next.portions.length === servings(meal.stage)
          ? 'placed'
          : 'missing',
    );
  }
  function close() {
    const next = fold(meal);
    keep(next, next.folded ? 'seam' : 'missing');
  }
  function squeeze(q: number) {
    const next = pinch(meal, q);
    keep(next, ready(next) ? 'sealed' : next === meal ? 'repeat' : 'seam');
  }
  function lift() {
    if (!solid) {
      say(meal.folded ? 'gaps' : 'missing');
      return;
    }
    serve((old) => [...old, meal]);
    if (meal.stage === 0) {
      remember([fresh(1)]);
      say('second');
    } else {
      select(1);
      open(false);
      say('look');
    }
  }
  function undo() {
    const next = history.at(-2);
    if (!next) return;
    remember((h) => h.slice(0, -1));
    say(
      next.folded
        ? 'seam'
        : next.portions.length === servings(next.stage)
          ? 'placed'
          : next.stage
            ? 'second'
            : 'start',
    );
  }
  function replay() {
    remember([fresh(0)]);
    serve([]);
    select(0);
    open(false);
    paint(null);
    say('start');
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || hand.current) return;
    const grip = (e.target as Element).closest<SVGElement>('[data-dough-grip]'),
      matrix = e.currentTarget.getScreenCTM()?.inverse();
    let piece = grip?.dataset.doughGrip;
    if (!piece || !matrix || !grip || (done && piece !== 'inspect')) return;
    const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix),
      w = wrapper(meal.stage);
    let origin: Point = start;
    if (foods.includes(piece as Food)) {
      if (grip.hasAttribute('data-on-wrapper')) {
        const closest = [...meal.portions].sort(
          (a, b) =>
            Math.hypot(a.x - start.x, a.y - start.y) -
            Math.hypot(b.x - start.x, b.y - start.y),
        )[0];
        if (!closest) return;
        piece = closest.kind;
        origin = closest;
      } else origin = rack[piece as Food];
    }
    if (piece === 'parcel') origin = { x: w.x, y: w.y - w.ry * 0.42 };
    const offset = { x: origin.x - start.x, y: origin.y - start.y };
    const h: Hand = {
      id: e.pointerId,
      piece,
      matrix,
      start,
      offset,
      live: origin,
      distance: 0,
      fraction: 0,
    };
    hand.current = h;
    paint({ ...h });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function project(e: PointerEvent<SVGSVGElement>, h: Hand) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.matrix);
    h.live = { x: p.x + h.offset.x, y: p.y + h.offset.y };
    h.distance = Math.max(
      h.distance,
      Math.hypot(p.x - h.start.x, p.y - h.start.y),
    );
    h.fraction = clip((h.start.y - p.y) / (2 * wrapper(meal.stage).ry), 0, 1);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    paint({ ...h });
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (hand.current?.id === e.pointerId) {
      hand.current = null;
      paint(null);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = hand.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    hand.current = null;
    paint(null);
    const tap = h.distance < 6,
      w = wrapper(meal.stage);
    if (foods.includes(h.piece as Food)) {
      const k = h.piece as Food;
      place(k, tap ? automaticSpot(meal, k) : h.live);
    } else if (h.piece === 'flap') {
      if (tap || h.fraction >= 0.9) close();
      else say(hasFill ? 'short' : 'missing');
    } else if (h.piece === 'rim') {
      const metric = Math.hypot(
        (h.live.x - w.x) / w.rx,
        (h.live.y - w.y) / w.ry,
      );
      if (h.live.y <= w.y + 8 && Math.abs(metric - 1) <= 0.35)
        squeeze(edgeAt(meal.stage, h.live));
      else say('seam');
    } else if (h.piece === 'inspect') {
      if (tap) open(!opened);
    } else if (h.piece === 'parcel') {
      if (tap || Math.hypot(h.live.x - 465, h.live.y - 167) < 67) lift();
      else say('sealed');
    }
  }
  const button = (
    key:
      | 'home'
      | 'fold'
      | 'pinch'
      | 'basket'
      | 'again'
      | 'undo'
      | 'open'
      | 'close',
    action: () => void,
    img?: string,
    disabled = false,
  ) => (
    <StoryButton
      key={key}
      data-dough-action={key}
      press={action}
      disabled={disabled}
    >
      {img && <img src={img} alt="" />}
      {c[key]}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="mei-dough"
      data-dough-story=""
      data-dough-stage={done ? 2 : meal.stage}
      data-dough-board={meal.stage}
      data-dough-folded={meal.folded}
      data-dough-ready={solid}
      data-dough-open={opened}
      data-dough-holes={JSON.stringify(holes(meal))}
      data-dough-pinches={meal.pinches.join(',')}
      data-dough-recipe={JSON.stringify(meal.portions)}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home', onHome)}
      </header>
      {done && (
        <div className="dough-tools">
          {plates.map((p, i) => (
            <StoryButton
              key={i}
              data-dough-picture={i}
              aria-pressed={i === index}
              press={() => {
                select(p.stage);
                open(false);
              }}
            >
              <img src={guests[p.stage]} alt="" />
              {p.stage ? c.fawn : c.mouse}
            </StoryButton>
          ))}
        </div>
      )}
      <Worktop
        parcel={meal}
        folding={
          done
            ? opened
              ? 0
              : 1
            : meal.folded
              ? 1
              : gesture?.piece === 'flap'
                ? gesture.fraction
                : 0
        }
        held={gesture ? { piece: gesture.piece, at: gesture.live } : null}
        ending={done}
        label={c.scene}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {!done && !meal.folded && (
        <div className="dough-tools">
          {foods.map((k) => (
            <StoryButton
              key={k}
              data-dough-food={k}
              aria-pressed={meal.portions.some((p) => p.kind === k)}
              press={() => place(k, automaticSpot(meal, k))}
            >
              <img src={ingredients[k]} alt="" />
              {c[k]}
            </StoryButton>
          ))}
        </div>
      )}
      <div className="dough-tools">
        {done ? (
          <>
            {button(
              opened ? 'close' : 'open',
              () => open(!opened),
              opened ? belly : skin,
            )}
            {button('again', replay)}
          </>
        ) : (
          <>
            {!meal.folded
              ? button('fold', close, skin)
              : !solid &&
                button('pinch', () => squeeze(nearestOpen(meal) ?? 0.5), belly)}
            {meal.folded && button('basket', lift, basket)}
            {button('undo', undo, undefined, history.length < 2)}
          </>
        )}
      </div>
      <p aria-live="polite">{c[message]}</p>
    </section>
  );
}
