import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  adjust,
  crankCentre,
  turn,
  turnStep,
  relativeAngle,
  newToy,
  isReady,
  type Cam,
  type Toy,
  type Wheel,
} from './cams';
import { birdsCopy } from './copy';
import { ToyBench } from './ToyBench';
import henPortrait from './hen-head.webp';
import peckerPortrait from './pecker-head.webp';
import './birds.css';
const paths = {
  home: 'M3 8l8-4 10 5 8-4v19l-8 4-10-5-8 4zm8-4v19m10-14v19',
  spin: 'M6 22a11 11 0 1 1 17 2m-1-8 2 9 7-5',
  back: 'M26 22a11 11 0 1 0-17 2m1-8-2 9-7-5',
  hole: 'M3 16a13 10 0 1 0 26 0 13 10 0 1 0-26 0zm5 0h1m6 0h1m6 0h1',
  phase:
    'M4 13a12 12 0 0 1 23-1m-2-8 3 8-8-1M28 20a12 12 0 0 1-23 0m3 8-4-9 9 2',
  round: 'M4 16a12 12 0 1 0 24 0 12 12 0 1 0-24 0zm10 0h3',
  oval: 'M2 16a14 8 0 1 0 28 0 14 8 0 1 0-28 0zm12 0h3',
  head: 'M2 18l7-3q-1-11 10-10 11 2 5 13l-2 9H11l1-8Zm14-6h1',
  tail: 'M5 28q-4-15 2-17l5 8Q9 4 16 4l2 13q5-17 11-13-1 16-15 24Z',
  keep: 'm4 17 8 9L29 6',
  again: 'M4 17a12 12 0 1 1 5 11M3 7l1 11 10-3',
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
interface Hand {
  id: number;
  inverse: DOMMatrix;
  last: number;
  travel: number;
  start: Toy;
  current: Toy;
}
export function BobbingBirds({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = birdsCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [toy, setToy] = useState(() => newToy('hen')),
    [kept, setKept] = useState<Toy[]>([]),
    [selected, select] = useState<Wheel>('head');
  const [visited, visit] = useState(false),
    [picture, choose] = useState(0);
  const done = kept.length === 2,
    ready = isReady(toy);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-moa-picture]' : '[data-moa-action="spin"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, kept.length]);
  function moveBy(n: number) {
    setToy((t) => turn(t, n));
    visit(true);
  }
  function configure(w: Wheel, patch: Partial<Cam>) {
    if (!done) {
      setToy((t) => adjust(t, w, patch));
      visit(true);
    }
  }
  function changeHole(w: Wheel) {
    configure(w, { hole: (toy[w].hole + 1) % 3 });
  }
  function point(e: PointerEvent<SVGGElement>, inverse: DOMMatrix) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    return (
      (Math.atan2(p.y - crankCentre.y, p.x - crankCentre.x) * 180) / Math.PI
    );
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (e.button !== 0 || hand.current) return;
    const matrix = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!matrix) return;
    const inverse = matrix.inverse();
    hand.current = {
      id: e.pointerId,
      inverse,
      last: point(e, inverse),
      travel: 0,
      start: toy,
      current: toy,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = point(e, h.inverse),
      delta = relativeAngle(h.last, p);
    h.last = p;
    h.travel += Math.abs(delta);
    h.current = turn(h.current, delta);
    setToy(h.current);
  }
  function up(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    move(e);
    hand.current = null;
    visit(true);
    if (h.travel < 3) setToy(turn(h.start, turnStep));
    if (e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function cancel(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (h?.id === e.pointerId) {
      hand.current = null;
      setToy(h.start);
    }
  }
  function keep() {
    if (!ready || done) return;
    setKept([...kept, toy]);
    select('head');
    visit(false);
    if (!kept.length) setToy(newToy('woodpecker'));
    else {
      choose(0);
      setToy(kept[0] ?? toy);
    }
  }
  function reset() {
    setKept([]);
    setToy(newToy('hen'));
    select('head');
    visit(false);
    choose(0);
  }
  function btn(
    id: keyof typeof paths,
    title: string,
    run: () => void,
    pressed?: boolean,
    disabled = false,
  ) {
    return (
      <StoryButton
        data-moa-action={id}
        aria-label={title}
        title={title}
        aria-pressed={pressed}
        disabled={disabled}
        press={run}
      >
        <Icon name={id} />
      </StoryButton>
    );
  }
  const note = done
    ? c.choose
    : ready
      ? c.ready
      : toy.dipped && !toy.rose
        ? c.rise
        : toy.bird === 'woodpecker'
          ? c.tryTail
          : visited
            ? c.tryHole
            : c.start;
  return (
    <section
      className="moa-birds"
      ref={root}
      data-moa-story=""
      data-moa-stage={kept.length}
      data-moa-angle={toy.angle}
      data-moa-bird={toy.bird}
      data-moa-dip={toy.dipped}
      data-moa-rise={toy.rose}
      data-moa-flourish={toy.flourish}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        <StoryButton
          data-moa-action="home"
          press={onHome}
          aria-label={c.home}
          title={c.home}
        >
          <Icon name="home" />
        </StoryButton>
      </header>
      {done && (
        <div className="moa-gallery">
          {kept.map((bird, i) => (
            <StoryButton
              key={bird.bird}
              data-moa-picture={i}
              aria-pressed={i === picture}
              aria-label={c[bird.bird]}
              press={() => {
                choose(i);
                setToy(bird);
              }}
            >
              <img
                src={bird.bird === 'hen' ? henPortrait : peckerPortrait}
                alt=""
              />
              <span>{c[bird.bird]}</span>
            </StoryButton>
          ))}
        </div>
      )}
      <ToyBench
        toy={toy}
        sceneLabel={c.show}
        labels={{
          head: c.head + ' · ' + c.hole,
          tail: c.tail + ' · ' + (toy.bird === 'woodpecker' ? c.phase : c.hole),
          spin: c.spin,
        }}
        selected={selected}
        cue={
          done || ready
            ? null
            : toy.bird === 'woodpecker' && toy.tail.phase === 0
              ? 'tail'
              : visited &&
                  toy.bird === 'hen' &&
                  toy.head.hole < 2 &&
                  toy.head.shape === 'round'
                ? 'head'
                : 'crank'
        }
        onAxle={(w) => {
          select(w);
          if (w === 'tail' && toy.bird === 'woodpecker')
            configure(w, { phase: toy.tail.phase + 180 });
          else changeHole(w);
        }}
        onNudge={() => moveBy(turnStep)}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
        locked={done}
      />
      <div className="moa-tools">
        {btn('back', c.back, () => moveBy(-turnStep))}
        {btn('spin', c.spin, () => moveBy(turnStep))}
        {!done && (
          <>
            {btn('head', c.head, () => select('head'), selected === 'head')}
            {btn('tail', c.tail, () => select('tail'), selected === 'tail')}
            {btn('hole', c.hole, () => changeHole(selected))}
            {btn(
              'round',
              c.round,
              () => configure(selected, { shape: 'round' }),
              toy[selected].shape === 'round',
            )}
            {btn(
              'oval',
              c.oval,
              () => configure(selected, { shape: 'oval' }),
              toy[selected].shape === 'oval',
            )}
            {btn('phase', c.phase, () => {
              select('tail');
              configure('tail', { phase: toy.tail.phase + 180 });
            })}
            {btn('keep', c.keep, keep, undefined, !ready)}
          </>
        )}
        {done && btn('again', c.again, reset)}
      </div>
      <p aria-live="polite">{note}</p>
    </section>
  );
}
