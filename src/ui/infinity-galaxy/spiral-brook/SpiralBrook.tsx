import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  fresh,
  turn,
  incline,
  ready,
  tilts,
  valley,
  reaches,
  inlet,
  standAt,
  pitch,
  type Bath,
  type Brook,
} from './water';
import { SpiralScene } from './SpiralScene';
import { brookCopy } from './copy';
import './brook.css';
const icons = {
  home: 'M2 9l8-5 11 5 9-5v21l-9 5-11-5-8 5Zm8-5v20m11-15v20',
  forward: 'M5 19a11 11 0 1 1 20 1m-4-7 5 8 5-8',
  reverse: 'M27 19a11 11 0 1 0-20 1m-5-7 5 8 5-8',
  steeper: 'M3 26l21-18 4 4L6 29ZM22 4h7v7',
  lower: 'm3 25 24-10 2 5L5 29Zm16-12 8 2 1-8',
  deep: 'M3 23q5-4 10 0t10 0t8 0M16 3v15m-5-5 5 5 5-5',
  shallow: 'M3 23q5-4 10 0t10 0t8 0M16 18V4m-5 5 5-5 5 5',
  keep: 'M5 28V4h21l-6 6 6 6H5',
  first: 'M6 5v22m19-20-15 9 15 9Z',
  last: 'M26 5v22M7 7l15 9-15 9Z',
  previous: 'M22 6 8 16l14 10Z',
  next: 'M10 6l14 10-14 10Z',
  again: 'M5 18a11 11 0 1 1 5 8M4 8l1 10 9-3',
  wren: 'M1 22q6 0 12-9 5-8 11-5l1 3 6 2-6 3q-4 11-14 9l-8 2Z',
  hedgehog: 'M2 24l4-8 2 2 3-10 3 4 4-6 2 5 4-3q4 5 6 13-7 6-16 4Z',
};
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={icons[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
type Saved = { bath: Bath; frames: Brook[] };
type Hand = {
  id: number;
  kind: 'crank' | 'tilt';
  inverse: DOMMatrix;
  start: Brook;
  live: Brook;
  angle: number;
  travel: number;
  startY: number;
  tipY: number;
  changed: boolean;
};
export function SpiralBrook({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = brookCopy(locale),
    root = useRef<HTMLElement>(null),
    hand = useRef<Hand | null>(null);
  const [s, set] = useState(fresh),
    [history, record] = useState<Brook[]>(() => [fresh()]),
    [kept, store] = useState<Saved[]>([]),
    [index, pick] = useState(0),
    [moment, seek] = useState(0);
  const done = kept.length === 2,
    book = kept[index],
    bath: Bath = done && book ? book.bath : kept.length ? 'hedgehog' : 'wren',
    view = done && book ? (book.frames[moment] ?? s) : s;
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-brook-picture]' : '[data-brook-action="forward"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, kept.length]);
  function append(frame: Brook) {
    record((log) => [log[0] ?? fresh(), ...log.slice(1).slice(-94), frame]);
  }
  function edit(next: Brook) {
    set(next);
    append(next);
  }
  function dip() {
    if (!done) edit({ ...s, deep: !s.deep, last: 0, spilled: 0 });
  }
  function save() {
    if (!ready(s) || done) return;
    store([...kept, { bath, frames: history }]);
    if (!kept.length) {
      const reset = fresh();
      set(reset);
      record([reset]);
    } else {
      pick(1);
      seek(history.length - 1);
    }
  }
  function rewind() {
    const reset = fresh();
    set(reset);
    record([reset]);
    store([]);
    pick(0);
    seek(0);
  }
  function coords(e: PointerEvent<SVGGElement>, inverse: DOMMatrix) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
  }
  function direction(x: number, y: number) {
    return Math.atan2(y - 220, x - 60);
  }
  function nearest(a: number) {
    return tilts.reduce<number>(
      (best, t) => (Math.abs(t - a) < Math.abs(best - a) ? t : best),
      tilts[0],
    );
  }
  function down(e: PointerEvent<SVGGElement>) {
    if (done || !e.isPrimary || e.button !== 0 || hand.current) return;
    const m = e.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!m) return;
    const inverse = m.inverse(),
      p = coords(e, inverse);
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current = {
      id: e.pointerId,
      kind: e.currentTarget.hasAttribute('data-brook-crank') ? 'crank' : 'tilt',
      inverse,
      start: s,
      live: s,
      angle: direction(p.x, p.y),
      travel: 0,
      startY: p.y,
      tipY: inlet.y - standAt * pitch * Math.sin((s.angle * Math.PI) / 180),
      changed: false,
    };
  }
  function move(e: PointerEvent<SVGGElement>) {
    const h = hand.current;
    if (!h || h.id !== e.pointerId) return;
    const p = coords(e, h.inverse);
    if (h.kind === 'crank') {
      if (Math.hypot(p.x - 60, p.y - 220) < 12) return;
      const a = direction(p.x, p.y);
      const delta =
        Math.atan2(Math.sin(a - h.angle), Math.cos(a - h.angle)) /
        (2 * Math.PI);
      h.angle = a;
      if (Math.abs(delta) < 0.00001) return;
      h.travel += Math.abs(delta);
      h.changed = h.travel > 0.025;
      h.live = turn(h.live, delta, bath);
    } else {
      const dy = p.y - h.startY;
      h.changed = h.changed || Math.abs(dy) > 4;
      const a = nearest(
        (Math.asin(
          Math.max(
            0,
            Math.min(0.999, (inlet.y - h.tipY - dy) / (standAt * pitch)),
          ),
        ) *
          180) /
          Math.PI,
      );
      if (a === h.live.angle) return;
      h.live = incline(h.live, a, bath);
    }
    set(h.live);
  }
  function cancel(id: number) {
    const h = hand.current;
    if (h?.id === id) {
      hand.current = null;
      set(h.start);
    }
  }
  const controls = {
    onPointerDown: down,
    onPointerMove: move,
    onPointerCancel: (e: PointerEvent<SVGGElement>) => cancel(e.pointerId),
    onLostPointerCapture: (e: PointerEvent<SVGGElement>) => cancel(e.pointerId),
    onPointerUp: (e: PointerEvent<SVGGElement>) => {
      const h = hand.current;
      if (h?.id !== e.pointerId) return;
      move(e);
      hand.current = null;
      const final = h.changed
        ? h.live
        : h.kind === 'crank'
          ? turn(h.start, 0.5, bath)
          : incline(
              h.start,
              tilts[
                (tilts.findIndex((v) => v === h.start.angle) + 1) % tilts.length
              ] ?? 18,
              bath,
            );
      edit(final);
    },
  };
  const button = (
    key: keyof typeof icons,
    label: string,
    press: () => void,
    disabled = false,
  ) => (
    <StoryButton
      data-brook-action={key}
      aria-label={label}
      title={label}
      press={press}
      disabled={disabled}
    >
      <Icon name={key} />
    </StoryButton>
  );
  const k = tilts.findIndex((t) => t === s.angle),
    last = (book?.frames.length ?? 1) - 1;
  const hint = done
    ? c.end
    : valley(s.angle) === null
      ? c.drain
      : ready(s)
        ? c.ready
        : !reaches(s.angle, bath)
          ? c.low
          : s.pockets.length
            ? c.climb
            : c.start;
  return (
    <section
      ref={root}
      className="frits"
      data-brook-story=""
      data-brook-stage={kept.length}
      data-brook-bath={bath}
      data-brook-phase={view.phase}
      data-brook-angle={view.angle}
      data-brook-dip={view.deep ? 'deep' : 'shallow'}
      data-brook-stream={view.stream}
      data-brook-fill={view.bowl}
      data-brook-moment={moment}
      lang={locale}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home', c.home, onHome)}
      </header>
      <SpiralScene
        s={view}
        bath={bath}
        scene={c.scene}
        dip={dip}
        control={controls}
        tilt={controls}
      />
      <div className="frits-controls">
        {done && book ? (
          <>
            {kept.map((b, i) => (
              <StoryButton
                key={b.bath}
                data-brook-picture={i}
                aria-label={c[b.bath]}
                aria-pressed={i === index}
                press={() => {
                  pick(i);
                  seek(b.frames.length - 1);
                }}
              >
                <Icon name={b.bath} />
              </StoryButton>
            ))}
            {button('first', c.first, () => seek(0), moment === 0)}
            {button(
              'previous',
              c.previous,
              () => seek(moment - 1),
              moment === 0,
            )}
            {button('next', c.next, () => seek(moment + 1), moment === last)}
            {button('last', c.last, () => seek(last), moment === last)}
            {button('again', c.again, rewind)}
          </>
        ) : (
          <>
            {button('forward', c.forward, () => edit(turn(s, 0.5, bath)))}
            {button('reverse', c.reverse, () => edit(turn(s, -0.5, bath)))}
            {button(
              'steeper',
              c.steeper,
              () => edit(incline(s, tilts[k + 1] ?? s.angle, bath)),
              k === tilts.length - 1,
            )}
            {button(
              'lower',
              c.lower,
              () => edit(incline(s, tilts[k - 1] ?? s.angle, bath)),
              k === 0,
            )}
            {button(
              s.deep ? 'shallow' : 'deep',
              s.deep ? c.shallow : c.deep,
              dip,
            )}
            {button('keep', c.keep, save, !ready(s))}
          </>
        )}
      </div>
      <p role="status">{hint}</p>
    </section>
  );
}
