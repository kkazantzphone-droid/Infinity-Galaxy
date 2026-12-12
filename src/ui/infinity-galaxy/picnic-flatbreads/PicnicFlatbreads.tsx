import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { StoryButton } from '../StoryButton';
import type { PrototypeLocale } from '../../../presentation/localisation/locales';
import {
  firstCut,
  firstPin,
  fits,
  lift,
  lump,
  point,
  roll,
  type Cutter,
  type PicnicBread,
  type Point,
  type Shape,
  type Sheet,
  type Pin,
} from './dough';
import { BreadScene } from './BreadScene';
import { origin, scale } from './surface';
import { flatbreadCopy } from './copy';
import './picnic.css';
const shapes = {
  home: 'M2 9l8-5 11 5 9-5v21l-9 5-11-5-8 5Zm8-5v20m11-15v20',
  left: 'M27 16H5m9-9-9 9 9 9',
  right: 'M5 16h22m-9-9 9 9-9 9',
  up: 'M16 28V4m-9 9 9-9 9 9',
  down: 'M16 4v24m-9-9 9 9 9-9',
  turn: 'M5 17a11 11 0 1 1 6 9M4 8l1 10 9-3',
  undo: 'M4 11h13q11 0 11 14M4 11l7-7m-7 7 7 7',
  pin: 'm5 21 4 5 17-17-4-4Zm-1 6-2 2m25-25 3-3',
  cutter: 'M4 22Q7 6 25 4Q29 19 8 25Zm4 1 12-13',
  bird: 'M2 19q8-1 11-7 5-9 11-5l2 3 4 1-4 3q-3 13-15 11l-9 2Z',
  lift: 'M3 25h26M16 23V5m-8 8 8-8 8 8',
  nest: 'M2 25h28M16 3v17m-7-7 7 7 7-7',
  cloth: 'm3 9 18-5 7 18-18 6Z',
  again: 'M5 18a11 11 0 1 1 5 8M4 8l1 10 9-3',
};
function Icon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <path
        d={shapes[name]}
        stroke="currentColor"
        fill="none"
        strokeWidth="2.3"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
interface Setup {
  sheet: Sheet;
  pin: Pin;
}
const setup = (shape: Shape): Setup => ({
  sheet: lump(shape),
  pin: firstPin(),
});
export function PicnicFlatbreads({
  locale,
  onHome,
}: {
  locale: PrototypeLocale;
  onHome: () => void;
}) {
  const c = flatbreadCopy(locale),
    root = useRef<HTMLElement>(null);
  const [s, set] = useState<Setup>(() => setup('leaf')),
    [mode, tool] = useState<'roll' | 'cut'>('roll'),
    [cut, place] = useState<Cutter>(firstCut);
  const [history, past] = useState<Setup[]>([]),
    [kept, keep] = useState<PicnicBread[]>([]),
    [index, select] = useState(0),
    [nest, putBack] = useState(false),
    [attempt, trying] = useState(false);
  const done = kept.length === 2,
    bread = done ? kept[index] : undefined,
    shape: Shape = bread?.shape ?? (kept.length ? 'bird' : 'leaf');
  const check = fits(shape, s.sheet, cut),
    status =
      mode === 'roll'
        ? c.roll
        : check === 'ready'
          ? c.ready
          : attempt
            ? c[check]
            : c.stamp;
  const drag = useRef<{
    id: number;
    inverse: DOMMatrix;
    start: Setup;
    live: Setup;
    cut: Cutter;
    from: Point;
    tool: 'roll' | 'cut';
  } | null>(null);
  useLayoutEffect(() => {
    root.current
      ?.querySelector<HTMLButtonElement>(
        done ? '[data-bread-picture]' : '[data-bread-action="right"]',
      )
      ?.focus({ preventScroll: true });
  }, [done, kept.length]);
  function remember(before: Setup) {
    past((list) => [...list.slice(-8), before]);
  }
  function undo() {
    const before = history.at(-1);
    if (before) {
      set(before);
      past(history.slice(0, -1));
      trying(false);
    }
  }
  function shift(dx: number, dy: number) {
    if (mode === 'cut') {
      place({ ...cut, ...point({ x: cut.x + dx, y: cut.y + dy }) });
    } else {
      remember(s);
      set(roll(s.sheet, s.pin, { x: s.pin.x + dx * 6, y: s.pin.y + dy * 6 }));
    }
    trying(false);
  }
  function resetPiece(value: Shape) {
    set(setup(value));
    place(firstCut());
    tool('roll');
    past([]);
    trying(false);
    putBack(false);
  }
  function stamp() {
    const next = lift(shape, s.sheet, cut);
    if (!next) {
      trying(true);
      return;
    }
    keep([...kept, next]);
    if (!kept.length) resetPiece('bird');
    else {
      select(1);
      putBack(false);
    }
  }
  function at(e: PointerEvent<SVGSVGElement>, inverse: DOMMatrix) {
    const v = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse);
    return {
      x: (v.x - origin.x) / scale - 0.5,
      y: (v.y - origin.y) / scale - 0.5,
    };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (done || !e.isPrimary || e.button !== 0 || drag.current) return;
    const mat = e.currentTarget.getScreenCTM();
    if (!mat) return;
    const inverse = mat.inverse(),
      pos = at(e, inverse);
    if (
      mode === 'roll' &&
      !(e.target as Element).closest('[data-bread-roller]')
    )
      return;
    if (pos.x < -1 || pos.y < -1 || pos.x > 31 || pos.y > 18) return;
    const onCut = !!(e.target as Element).closest('[data-bread-cutter]'),
      from = mode === 'cut' && !onCut ? cut : pos;
    drag.current = {
      id: e.pointerId,
      inverse,
      from,
      start: s,
      live: s,
      cut,
      tool: mode,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (mode === 'cut' && !onCut) place({ ...cut, ...point(pos) });
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const p = at(e, g.inverse);
    if (g.tool === 'cut') {
      place({
        ...g.cut,
        ...point({ x: g.cut.x + p.x - g.from.x, y: g.cut.y + p.y - g.from.y }),
      });
      return;
    }
    const dest = point({
      x: g.start.pin.x + p.x - g.from.x,
      y: g.start.pin.y + p.y - g.from.y,
    });
    if (dest.x === g.live.pin.x && dest.y === g.live.pin.y) return;
    g.live = roll(g.live.sheet, g.live.pin, dest);
    set(g.live);
    trying(false);
  }
  function cancel(id: number) {
    const g = drag.current;
    if (g?.id === id) {
      drag.current = null;
      set(g.start);
      place(g.cut);
    }
  }
  const gesture = {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: (e: PointerEvent<SVGSVGElement>) => {
      const g = drag.current;
      if (g?.id === e.pointerId) {
        move(e);
        drag.current = null;
        if (g.tool === 'roll' && g.live !== g.start) remember(g.start);
      }
    },
    onPointerCancel: (e: PointerEvent<SVGSVGElement>) => cancel(e.pointerId),
    onLostPointerCapture: (e: PointerEvent<SVGSVGElement>) =>
      cancel(e.pointerId),
  };
  const button = (
    key: keyof typeof shapes,
    label: string,
    press: () => void,
    disabled = false,
  ) => (
    <StoryButton
      data-bread-action={key}
      aria-label={label}
      title={label}
      press={press}
      disabled={disabled}
    >
      <Icon name={key === 'cutter' && shape === 'bird' ? 'bird' : key} />
    </StoryButton>
  );
  return (
    <section
      className="magda"
      ref={root}
      lang={locale}
      data-bread-story=""
      data-bread-stage={kept.length}
      data-bread-mode={mode}
      data-bread-fit={check}
      data-bread-axis={s.pin.axis}
      data-bread-turns={s.pin.turns}
      data-bread-position={[s.pin.x, s.pin.y].join(',')}
      data-bread-cut={[cut.x, cut.y, cut.quarter].join(',')}
      data-bread-attempt={attempt}
    >
      <header>
        <h2>{done ? c.ending : c.title}</h2>
        {button('home', c.home, onHome)}
      </header>
      <BreadScene
        shape={shape}
        sheet={s.sheet}
        pin={s.pin}
        cut={bread?.cut ?? cut}
        mode={mode}
        bread={bread}
        nest={nest}
        good={check === 'ready'}
        gesture={gesture}
        label={c.scene}
      />
      <div className="magda-tools">
        {done ? (
          <>
            {kept.map((b, i) => (
              <StoryButton
                key={b.shape}
                data-bread-picture={i}
                aria-label={b.shape === 'leaf' ? c.leaf : c.bird}
                aria-pressed={i === index}
                press={() => {
                  select(i);
                  putBack(false);
                }}
              >
                <Icon name={b.shape === 'leaf' ? 'cutter' : 'bird'} />
              </StoryButton>
            ))}
            {button(nest ? 'cloth' : 'nest', nest ? c.cloth : c.nest, () =>
              putBack(!nest),
            )}
            {button('again', c.again, () => {
              keep([]);
              select(0);
              resetPiece('leaf');
            })}
          </>
        ) : (
          <>
            {button('left', c.left, () => shift(-1, 0))}
            {button('right', c.right, () => shift(1, 0))}
            {button('up', c.up, () => shift(0, -1))}
            {button('down', c.down, () => shift(0, 1))}
            {button('turn', c.turn, () => {
              if (mode === 'cut')
                place({ ...cut, quarter: (cut.quarter + 1) % 4 });
              else
                set({
                  ...s,
                  pin: { ...s.pin, axis: s.pin.axis === 'x' ? 'y' : 'x' },
                });
              trying(false);
            })}
            {mode === 'roll' ? (
              <>
                {button('undo', c.undo, undo, !history.length)}
                {button('cutter', c.cutter, () => {
                  tool('cut');
                  trying(false);
                })}
              </>
            ) : (
              <>
                {button('pin', c.pin, () => {
                  tool('roll');
                  trying(false);
                })}
                {button('lift', c.lift, stamp)}
              </>
            )}
          </>
        )}
      </div>
      <p role="status">{done ? c.end : status}</p>
    </section>
  );
}
