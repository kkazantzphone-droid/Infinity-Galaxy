import {
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';
import { StoryButton } from '../StoryButton';
import { useStoryMotion } from '../useStoryMotion';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { LaceCard, CardIcon } from './LaceCard';
import { laceCopy } from './copy';
import {
  CX,
  CY,
  RIM,
  angleFor,
  available,
  carryTip,
  distance,
  fresh,
  insert,
  last,
  nearHole,
  nextHole,
  phase,
  pull,
  ready,
  snug,
  turn,
  turnAngle,
  unlace,
  type Animal,
  type Card,
  type Face,
  type Ink,
  type Point,
} from './lace';
import workArt from './work.webp';
import gateArt from './gate.webp';
import './lace-up-cards.css';
type Hint =
  | 'first'
  | 'work'
  | 'turn'
  | 'pull'
  | 'miss'
  | 'used'
  | 'enough'
  | 'full'
  | 'show'
  | 'ready';
type Grip = {
  id: number;
  kind: 'tip' | 'rim' | 'port' | 'sign';
  animal: Animal;
  start: Point;
  original: Card;
  angle: number;
  live: Card;
  port: number;
  reach: number;
  moved: boolean;
  scale: number;
  oldHint: Hint | null;
};
const animals: Animal[] = ['butterfly', 'turtle'],
  inks: Ink[] = ['berry', 'gold', 'teal'],
  blank = (): Record<Animal, Card> => ({
    butterfly: fresh('butterfly'),
    turtle: fresh('turtle'),
  });
function inField(e: PointerEvent<SVGSVGElement>): Point {
  const m = e.currentTarget.getScreenCTM();
  return m
    ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    : { x: 0, y: 0 };
}
const fieldFacePoint = (p: Point, face: Face): Point => ({
  x: (p.x - CX) * (face === 'front' ? 1 : -1),
  y: p.y - CY,
});
export function LaceUpCards({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = laceCopy(locale),
    motion = useStoryMotion(),
    [cards, setCards] = useState(blank),
    [animal, choose] = useState<Animal>('butterfly'),
    [choices, setChoices] = useState<Record<Animal, number>>({
      butterfly: 1,
      turtle: 1,
    }),
    [kept, keep] = useState<Animal[]>([]),
    [gate, open] = useState(false),
    [selected, select] = useState<Animal | null>(null),
    [zoom, inspect] = useState(false),
    [hint, say] = useState<Hint | null>(null),
    [held, holding] = useState(false),
    [partial, rotate] = useState<{ a: Animal; v: number } | null>(null);
  const host = useRef<HTMLElement>(null),
    grip = useRef<Grip | null>(null),
    requested = useRef('title'),
    card = cards[animal],
    stage = gate ? 'gate' : kept.length === 2 ? 'ready' : phase(card),
    ch = choices[animal],
    choice = available(card, ch) ? ch : nextHole(card, ch),
    n = card.route.length - 1,
    canKeep = ready(card),
    note: Hint =
      stage === 'gate'
        ? 'show'
        : stage === 'ready'
          ? 'ready'
          : (hint ??
            (stage === 'turn'
              ? 'turn'
              : stage === 'pull'
                ? 'pull'
                : choice < 0
                  ? 'full'
                  : canKeep
                    ? 'enough'
                    : n === 0
                      ? 'first'
                      : 'work'));
  const indicated = card.pending?.to ?? choice;
  const facePosition =
    animal === 'turtle' ? ([6, 0, 1, 2, 3, 4, 5][indicated] ?? -1) : indicated;
  const targetName =
    c.positions[
      card.face === 'front'
        ? facePosition
        : ([3, 2, 1, 0, 6, 5, 4][facePosition] ?? -1)
    ] ?? '';
  useLayoutEffect(() => {
    const a = requested.current;
    if (a) {
      requested.current = '';
      host.current
        ?.querySelector<HTMLElement>(
          a === 'title' ? 'h2' : '[data-lace-action="' + a + '"]',
        )
        ?.focus({ preventScroll: true });
    }
  });
  function write(a: Animal, v: Card) {
    setCards((s) => ({ ...s, [a]: v }));
  }
  function chooseHole(i: number, a = animal) {
    setChoices((s) => ({ ...s, [a]: i }));
  }
  function aimNext(v: Card) {
    chooseHole(nextHole(v, last(v) + 1), v.animal);
    say(null);
    requested.current = ready(v) ? 'keep' : 'through';
  }
  function enter(v: Card, i: number) {
    if (!available(v, i)) {
      say(i < 0 ? 'miss' : 'used');
      return;
    }
    const result = insert(v, i);
    if (result !== v) {
      write(v.animal, result);
      chooseHole(i);
      say(null);
      requested.current = 'flip';
    }
  }
  function flip(a: Animal) {
    const v = turn(cards[a]);
    write(a, v);
    if (gate) {
      select(a);
      requested.current = zoom ? 'both' : 'watch-' + a;
    } else {
      say(null);
      requested.current =
        phase(v) === 'pull'
          ? 'pull'
          : phase(v) === 'turn'
            ? 'flip'
            : ready(v)
              ? 'keep'
              : 'through';
    }
  }
  function act(id: string) {
    if (id === 'home') {
      onHome();
      return;
    }
    if (id === 'replay') {
      setCards(blank());
      choose('butterfly');
      setChoices({ butterfly: 1, turtle: 1 });
      keep([]);
      open(false);
      select(null);
      inspect(false);
      say(null);
      rotate(null);
      holding(false);
      grip.current = null;
      requested.current = 'title';
      return;
    }
    if (id === 'gate' && stage === 'ready') {
      open(true);
      select(null);
      inspect(false);
      requested.current = 'title';
      return;
    }
    if (gate) {
      if (id.startsWith('watch-')) flip(id.slice(6) as Animal);
      else if (id === 'zoom') {
        if (!selected) select(kept[0] ?? 'butterfly');
        inspect(true);
        requested.current = 'both';
      } else if (id === 'both') {
        inspect(false);
        requested.current = 'watch-' + (selected ?? kept[0]);
      }
      return;
    }
    if (stage === 'ready') return;
    if ((id === 'turtle' || id === 'butterfly') && !kept.includes(id)) {
      choose(id);
      say(null);
      return;
    }
    if (inks.includes(id as Ink) && n === 0 && !card.pending) {
      write(animal, { ...card, ink: id as Ink });
      say(null);
      return;
    }
    if (id === 'undo') {
      const v = unlace(card);
      write(animal, v);
      chooseHole(nextHole(v, last(card)));
      say(null);
      requested.current = 'through';
      return;
    }
    if (id === 'keep' && canKeep) {
      const all = [...kept, animal];
      keep(all);
      write(animal, { ...card, face: 'front' });
      say(null);
      if (all.length === 2) requested.current = 'gate';
      else {
        const a = animal === 'turtle' ? 'butterfly' : 'turtle';
        choose(a);
        requested.current =
          phase(cards[a]) === 'pull'
            ? 'pull'
            : phase(cards[a]) === 'turn'
              ? 'flip'
              : ready(cards[a])
                ? 'keep'
                : 'through';
      }
      return;
    }
    if (id === 'flip') {
      flip(animal);
      return;
    }
    if (id === 'pull' && stage === 'pull') {
      const v = snug(card);
      write(animal, v);
      aimNext(v);
      return;
    }
    if (stage !== 'thread' || choice < 0) return;
    if (id === 'through') {
      enter(card, choice);
      return;
    }
    if (id === 'prev' || id === 'next') {
      let i = choice;
      for (let j = 0; j < 7; j++) {
        i = (i + (id === 'prev' ? 6 : 1)) % 7;
        if (available(card, i)) break;
      }
      chooseHole(i);
      say(null);
    }
  }
  function keys(e: KeyboardEvent<SVGSVGElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const id =
      e.key === 'ArrowLeft'
        ? 'prev'
        : e.key === 'ArrowRight'
          ? 'next'
          : e.key.toLowerCase() === 'f'
            ? 'flip'
            : e.key === 'Backspace'
              ? 'undo'
              : e.key === 'Enter' || e.key === ' '
                ? stage === 'pull'
                  ? 'pull'
                  : stage === 'turn'
                    ? 'flip'
                    : stage === 'thread'
                      ? 'through'
                      : ''
                : '';
    if (id && !gate) {
      e.preventDefault();
      act(id);
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || grip.current) return;
    const el = e.target as Element,
      p = inField(e),
      sign = el
        .closest('[data-lace-view]')
        ?.getAttribute('data-lace-view') as Animal | null,
      raw = el.closest('[data-lace-grip]')?.getAttribute('data-lace-grip'),
      reach = Math.max(26, 22 / (e.currentTarget.getScreenCTM()?.a || 1) + 5.6);
    const port =
      stage === 'thread'
        ? nearHole(card, fieldFacePoint(p, card.face), reach)
        : -1;
    let kind: Grip['kind'] | null =
      gate && sign
        ? 'sign'
        : stage === 'ready' || gate
          ? null
          : raw === 'tip' || raw === 'rim'
            ? raw
            : port >= 0
              ? 'port'
              : null;
    const a = kind === 'sign' && sign ? sign : animal,
      v = cards[a];
    if ((kind === 'rim' || kind === 'tip') && phase(v) !== 'turn') {
      const local = fieldFacePoint(p, v.face);
      const dl = distance(local, v.tip),
        dr = distance(local, { x: RIM, y: 0 });
      if (dl < 44 && dr < 49) kind = dl < dr ? 'tip' : 'rim';
    }
    if (!kind) return;
    const field = e.currentTarget;
    e.preventDefault();
    field.setPointerCapture(e.pointerId);
    holding(true);
    grip.current = {
      id: e.pointerId,
      kind,
      animal: a,
      start: p,
      original: v,
      angle: angleFor(v.face),
      live: v,
      port,
      reach,
      moved: false,
      scale: kind === 'sign' ? (zoom ? 1.36 : 0.66) : 1,
      oldHint: hint,
    };
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const p = inField(e),
      dx = (p.x - g.start.x) / g.scale,
      dy = (p.y - g.start.y) / g.scale;
    g.moved ||= Math.hypot(dx, dy) > 3;
    e.preventDefault();
    if (g.kind === 'rim' || g.kind === 'sign') {
      g.angle = turnAngle(g.original.face, dx);
      rotate({ a: g.animal, v: g.angle });
      return;
    }
    if (g.kind === 'tip') {
      const q = {
        x: g.original.tip.x + dx * (g.original.face === 'front' ? 1 : -1),
        y: g.original.tip.y + dy,
      };
      g.live =
        phase(g.original) === 'pull'
          ? pull(g.original, q, false)
          : carryTip(g.original, q);
      write(g.animal, g.live);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>, cancel = false) {
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    if (!cancel) move(e);
    grip.current = null;
    holding(false);
    rotate(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
    if (cancel) {
      write(g.animal, g.original);
      say(g.oldHint);
      return;
    }
    if (g.kind === 'rim' || g.kind === 'sign') {
      if (
        !g.moved ||
        Math.abs(g.angle - angleFor(g.original.face)) >= Math.PI * 0.35
      )
        flip(g.animal);
      return;
    }
    if (g.kind === 'port') {
      if (!g.moved) enter(g.original, g.port);
      return;
    }
    if (phase(g.original) === 'pull') {
      if (!g.moved) {
        const v = snug(g.original);
        write(g.animal, v);
        aimNext(v);
        return;
      }
      const v = pull(g.original, g.live.tip);
      write(g.animal, v);
      if (!v.pending) aimNext(v);
      return;
    }
    if (!g.moved) {
      chooseHole(nextHole(g.original, choice));
      say(null);
      return;
    }
    enter(g.live, nearHole(g.live, g.live.tip, g.reach));
  }
  const button = (
    id: string,
    label: string,
    icon: string,
    disabled = false,
    pressed?: boolean,
  ) => {
    const ani =
        id === 'butterfly' || id === 'turtle'
          ? id
          : id.startsWith('watch-')
            ? (id.slice(6) as Animal)
            : null,
      isInk = inks.includes(id as Ink);
    return (
      <StoryButton
        key={id}
        data-lace-action={id}
        press={() => act(id)}
        aria-label={
          id === 'through' && targetName ? label + ', ' + targetName : label
        }
        disabled={disabled}
        aria-pressed={pressed}
        title={label}
      >
        {ani ? (
          <CardIcon animal={ani} />
        ) : isInk ? (
          <i className={'lace-sample ' + id} aria-hidden="true" />
        ) : (
          <i aria-hidden="true">{icon}</i>
        )}
        <span>{label}</span>
      </StoryButton>
    );
  };
  function panel(a: Animal, x: number, y: number, scale: number) {
    const v = cards[a],
      theta = partial?.a === a ? partial.v : angleFor(v.face);
    return (
      <g
        transform={
          'translate(' +
          x +
          ' ' +
          y +
          ') scale(' +
          scale +
          ') translate(' +
          -CX +
          ' ' +
          -CY +
          ')'
        }
      >
        <LaceCard card={v} angle={theta} finished />
        <rect
          data-lace-view={a}
          x={CX - 170}
          y={CY - 115}
          width="340"
          height="230"
          rx="14"
          fill="transparent"
        />
      </g>
    );
  }
  return (
    <section
      ref={host}
      className="lace-cards"
      data-lace-root=""
      data-phase={stage}
      data-animal={animal}
      data-selected={choice}
      data-face={card.face}
      data-kept={kept.join(',')}
      data-motion={motion ? 'on' : 'off'}
      data-hint={note}
      data-pull={card.pending?.pull ?? 0}
      data-selected-sign={selected ?? ''}
    >
      <header>
        <h2 tabIndex={-1}>{gate ? c.ending : c.title}</h2>
        <StoryButton data-lace-action="home" press={onHome} aria-label={c.home}>
          ⌂
        </StoryButton>
      </header>
      <p role="status">
        {c[note]}
        <span className="lace-a11y">
          {' '}
          {gate
            ? selected
              ? c[selected] + ', ' + c[cards[selected].face]
              : ''
            : stage === 'ready'
              ? ''
              : c[card.face] + (targetName ? ', ' + targetName : '')}
        </span>
      </p>
      <svg
        className="lace-field"
        data-lace-field=""
        role="group"
        aria-label={c.scene}
        tabIndex={0}
        viewBox="0 0 600 400"
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={(e) => up(e)}
        onPointerCancel={(e) => up(e, true)}
        onLostPointerCapture={(e) => up(e, true)}
      >
        {gate ? (
          <>
            <image
              data-lace-art="gate"
              href={gateArt}
              width="600"
              height="400"
            />
            {kept.map((a, i) => {
              const xx = i === 0 ? 215 : 452;
              return (
                <g key={a} data-lace-picture={a}>
                  <path
                    d={'M' + xx + ' 94v51'}
                    stroke="#604628"
                    strokeWidth="4"
                  />
                  <circle
                    cx={xx}
                    cy="144"
                    r="6"
                    fill="none"
                    stroke="#ad8639"
                    strokeWidth="3"
                  />
                  {panel(a, xx, 222, 0.66)}
                </g>
              );
            })}
            {zoom && selected && (
              <g data-lace-zoom={selected}>
                <rect
                  x="14"
                  y="12"
                  width="572"
                  height="375"
                  rx="17"
                  fill="#72855f"
                  stroke="#d6b87b"
                  strokeWidth="5"
                />
                {panel(selected, 300, 200, 1.36)}
              </g>
            )}
          </>
        ) : (
          <>
            <image
              data-lace-art="work"
              href={workArt}
              width="600"
              height="400"
            />
            <g data-lace-work="">
              <LaceCard
                card={card}
                angle={partial?.a === animal ? partial.v : angleFor(card.face)}
                work={stage !== 'ready'}
                chosen={choice}
                held={held}
                cue
              />
            </g>
            {card.pending && stage === 'pull' && (
              <g
                data-lace-inset=""
                transform="translate(347 353) scale(.36) translate(-340 -199)"
              >
                <rect
                  x="161"
                  y="75"
                  width="358"
                  height="248"
                  rx="18"
                  fill="#f3deb1"
                  stroke="#715641"
                  strokeWidth="5"
                />
                <LaceCard card={card} angle={angleFor(card.pending.face)} />
              </g>
            )}
          </>
        )}
      </svg>
      <div className="lace-tools">
        {gate ? (
          <>
            <div>
              {kept.map((a) =>
                button('watch-' + a, c[a], '', false, selected === a),
              )}
            </div>
            <div>
              {zoom ? button('both', c.both, '▤') : button('zoom', c.zoom, '⌕')}
              {button('replay', c.replay, '↻')}
            </div>
          </>
        ) : stage === 'ready' ? (
          <div>{button('gate', c.gate, '✿')}</div>
        ) : (
          <>
            <div>
              {animals.map((a) =>
                button(a, c[a], '', kept.includes(a), a === animal),
              )}
            </div>
            <div>
              {inks.map((k) =>
                button(k, c[k], '', !!card.pending || n > 0, card.ink === k),
              )}
            </div>
            <div>
              {button('prev', c.prev, '‹', stage !== 'thread' || choice < 0)}
              {button(
                'through',
                c.through,
                '⇣',
                stage !== 'thread' || choice < 0,
              )}
              {button('next', c.next, '›', stage !== 'thread' || choice < 0)}
            </div>
            <div>
              {button('flip', c.flip, '⤾')}
              {button('pull', c.snug, '↗', stage !== 'pull')}
              {button('undo', c.undo, '↶', n === 0 && !card.pending)}
              {button('keep', c.keep, '✓', !canKeep)}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
