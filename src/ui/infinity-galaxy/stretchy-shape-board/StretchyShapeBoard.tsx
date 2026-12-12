import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import { StoryButton } from '../StoryButton';
import { peg, hook, tail } from './art';
import { Pegboard } from './Pegboard';
import {
  catchBand,
  corners,
  dye,
  edges,
  fresh,
  isTop,
  isBottom,
  latch,
  nearestFibre,
  perimeter,
  pins,
  ready,
  sites,
  suggest,
  targets,
  type Band,
  type Stage,
  type Pin,
  type P,
  type Edge,
  type Colour,
} from './bands';
import { bandCopy } from './copy';
import './bands.css';
type Msg = 'start' | 'next' | 'caught' | 'turn' | 'loose' | 'done' | 'look';
type Hand = {
  id: number;
  piece: string;
  matrix: DOMMatrix;
  start: P;
  offset: P;
  point: P;
  edge: Edge;
  distance: number;
};
export function StretchyShapeBoard({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = bandCopy(locale),
    root = useRef<HTMLElement>(null),
    finger = useRef<Hand | null>(null);
  const [history, remember] = useState<Band[]>([fresh(0)]),
    [album, file] = useState<Band[]>([]),
    [index, select] = useState<Stage>(0),
    [high, raise] = useState(false),
    [held, show] = useState<Hand | null>(null),
    [message, say] = useState<Msg>('start');
  const done = album.length === 2,
    work = (done ? album[index] : history.at(-1)) ?? fresh(0),
    hasTop = work.corners.some(isTop),
    hasBottom = work.corners.some(isBottom);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-band-picture]' : '[data-band-colour]',
      )
      ?.focus({ preventScroll: true });
  }, [done, album.length]);
  function keep(next: Band, msg: Msg) {
    if (next !== work) remember((h) => [...h, next]);
    say(msg);
  }
  function capture(pin: Pin, edge = suggest(work, pin)) {
    const next = catchBand(work, edge, pin);
    keep(
      next,
      ready(next)
        ? 'done'
        : next === work
          ? 'loose'
          : work.stage &&
              next.corners.some(isTop) &&
              next.corners.some(isBottom)
            ? 'turn'
            : 'caught',
    );
  }
  function hookIt() {
    keep(latch(work), 'turn');
  }
  function finish() {
    if (!ready(work)) return;
    file((b) => [...b, work]);
    if (work.stage) {
      select(1);
      raise(false);
      say('look');
    } else {
      remember([fresh(1)]);
      say('next');
    }
  }
  function replay() {
    file([]);
    select(0);
    raise(false);
    remember([fresh(0)]);
    say('start');
  }
  function undo() {
    if (history.length > 1) {
      remember((h) => h.slice(0, -1));
      say(work.stage ? 'next' : 'start');
    }
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (!e.isPrimary || e.button !== 0 || finger.current) return;
    const piece = (e.target as Element).closest<SVGElement>('[data-band-grip]')
        ?.dataset.bandGrip,
      matrix = e.currentTarget.getScreenCTM()?.inverse();
    if (!matrix || !piece || (done && piece !== 'fly')) return;
    const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix),
      parts = piece.split('-'),
      edge = piece.startsWith('edge-')
        ? ([parts[1], parts[2]] as Edge)
        : (edges(work)[0] ?? ['a', 'b']);
    const contact = piece.startsWith('edge-')
      ? nearestFibre(work, edge, start)
      : start;
    const hand: Hand = {
      id: e.pointerId,
      piece,
      matrix,
      start,
      edge,
      point: contact,
      offset: { x: contact.x - start.x, y: contact.y - start.y },
      distance: 0,
    };
    finger.current = hand;
    show({ ...hand });
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function project(e: PointerEvent<SVGSVGElement>, h: Hand) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(h.matrix);
    h.point = { x: p.x + h.offset.x, y: p.y + h.offset.y };
    h.distance = Math.max(
      h.distance,
      Math.hypot(p.x - h.start.x, p.y - h.start.y),
    );
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    show({ ...h });
  }
  function cancel(e: PointerEvent<SVGSVGElement>) {
    if (finger.current?.id === e.pointerId) {
      finger.current = null;
      show(null);
    }
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const h = finger.current;
    if (h?.id !== e.pointerId) return;
    project(e, h);
    finger.current = null;
    show(null);
    const tap = h.distance < 6;
    if (h.piece === 'fly') {
      if (tap) raise(!high);
      return;
    }
    if (h.piece.startsWith('pin-')) {
      const k = h.piece.slice(4) as Pin;
      if (tap) {
        if (k === 'hook' && work.stage) hookIt();
        else capture(k);
      }
      return;
    }
    if (tap) {
      const target: Pin = !hasTop ? 'sun' : !hasBottom ? 'leaf' : 'hook';
      capture(target);
      return;
    }
    const pts = sites(work.stage),
      nearest = pins
        .filter((k) => k !== 'a' && k !== 'b')
        .sort(
          (a, b) =>
            Math.hypot(pts[a].x - h.point.x, pts[a].y - h.point.y) -
            Math.hypot(pts[b].x - h.point.x, pts[b].y - h.point.y),
        )[0];
    if (
      !nearest ||
      Math.hypot(pts[nearest].x - h.point.x, pts[nearest].y - h.point.y) > 32
    ) {
      say('loose');
      return;
    }
    capture(
      nearest,
      work.corners.length === 2 && nearest !== 'hook'
        ? suggest(work, nearest)
        : h.edge,
    );
  }
  const btn = (
    k: 'home' | 'keep' | 'undo' | 'hook' | 'notch' | 'again' | 'lift' | 'rest',
    action: () => void,
    img?: string,
    disabled = false,
  ) => (
    <StoryButton
      key={k}
      data-band-action={k}
      press={action}
      disabled={disabled}
    >
      {img && <img src={img} alt="" />}
      {c[k]}
    </StoryButton>
  );
  return (
    <section
      ref={root}
      className="oda-band"
      data-band-story=""
      data-band-stage={done ? 2 : work.stage}
      data-band-board={work.stage}
      data-band-shape={corners(work).join(',')}
      data-band-colour-kept={work.colour}
      data-band-length={perimeter(work)}
      data-band-armed={work.armed}
      data-band-latched={work.latched}
      data-band-ready={ready(work)}
      data-band-high={high}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {btn('home', onHome)}
      </header>
      {done && (
        <div className="band-tools">
          {album.map((w, i) => (
            <StoryButton
              key={i}
              data-band-picture={i}
              aria-pressed={i === index}
              press={() => {
                select(w.stage);
                raise(false);
              }}
            >
              <i style={{ background: dye[w.colour] }} />
              {w.stage ? c.flag : c.kite}
            </StoryButton>
          ))}
        </div>
      )}
      <Pegboard
        work={work}
        held={
          held?.piece.startsWith('edge-')
            ? {
                edge: held.edge,
                point: held.point,
              }
            : undefined
        }
        done={done}
        raised={high}
        label={c.scene}
        onDown={down}
        onMove={move}
        onUp={up}
        onCancel={cancel}
      />
      {!done && (
        <>
          <div className="band-tools">
            {(['berry', 'sky', 'honey'] as Colour[]).map((k) => (
              <StoryButton
                key={k}
                data-band-colour={k}
                aria-pressed={work.colour === k}
                press={() => keep({ ...work, colour: k }, message)}
              >
                <i style={{ background: dye[k] }} />
                {c[k]}
              </StoryButton>
            ))}
          </div>
          <div className="band-tools">
            {targets.map((k) => (
              <StoryButton
                key={k}
                data-band-target={k}
                press={() => capture(k)}
              >
                <img src={peg} alt="" />
                {c[k]}
              </StoryButton>
            ))}
          </div>
        </>
      )}
      <div className="band-tools">
        {done ? (
          <>
            {btn(high ? 'rest' : 'lift', () => raise(!high), tail)}
            {btn('again', replay)}
          </>
        ) : (
          <>
            {work.stage === 1 && btn('hook', hookIt, hook)}
            {work.stage === 1 &&
              hasTop &&
              hasBottom &&
              !work.latched &&
              btn('notch', () => capture('hook'), hook)}
            {ready(work) && btn('keep', finish, tail)}
            {btn('undo', undo, undefined, history.length < 2)}
          </>
        )}
      </div>
      <p aria-live="polite">{c[message]}</p>
    </section>
  );
}
